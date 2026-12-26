#!/usr/bin/env python3
"""Save what an account did in Galaxy, with the links between its parts. Needs only Python.

    python3 scripts/galaxy/capture.py --account <account file> --save state.json
    python3 scripts/galaxy/capture.py --account <account file> --save state.json --history "My history" --text "DESeq2*"

It needs no knowledge of the guide, so run it before you write a checker. docs/EVALS.md explains what it saves:

    histories    datasets, and collections with their columns, rows and elements
    jobs         by ID: tool, state, parameters, and which datasets went in and came out
    invocations  by ID: the workflow, its inputs, and the jobs and outputs of each step
    workflows    by ID: steps, connections, settings and report template of each version that ran
    saved_workflows  the same for the workflows in the account, as they are now
    pages        notebooks and pages, with every dataset and invocation that they show

IDs are Galaxy's own. They link the parts of one file. Galaxy counts each kind of thing separately, so a dataset and a
collection can have the same ID: look at "src" too (hda is a dataset, hdca a collection).
"""

import argparse
import fnmatch
import json
import re
import urllib.error
from pathlib import Path

from state import Galaxy

FORMAT = 1
MAX_TEXT = 2_000_000
# Added by Galaxy to every job. They say nothing about what a reader chose, and one holds a path on this machine
NOISE = {"chromInfo", "dbkey", "__input_ext", "__workflow_invocation_uuid__", "__workflow_resource_params__", "__job_resource"}
# A directive in a notebook, page or report: name(argument="value", …). On its own line, or as ${galaxy name(…)}
DIRECTIVE = re.compile(r"""(\w+)\(((?:\s*[\w|]+\s*=\s*(?:"[^"]*"|'[^']*'|[\w-]+)\s*,?)*)\s*\)""")
ARGUMENT = re.compile(r"""([\w|]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([\w-]+))""")


def value(text):
    """Galaxy saves parameters as JSON, sometimes as JSON within JSON."""
    if isinstance(text, str):
        try:
            return value(json.loads(text)) if text[:1] in '"{[' else text
        except ValueError:
            return text
    if isinstance(text, dict) and set(text) == {"id", "src"}:
        return {"src": text["src"]}  # the ID is a database number, which matches nothing else here. See "inputs" and "collections"
    if isinstance(text, dict):
        return {k: value(v) for k, v in text.items() if k != "__current_case__"}
    return [value(v) for v in text] if isinstance(text, list) else text


def directives(markdown):
    """[{directive, arguments}] for the parts of a notebook or report that show something from Galaxy."""
    blocks = re.findall(r"^```\s*galaxy\s*\n(.*?)^```", markdown or "", re.M | re.S) + re.findall(r"\$\{galaxy\s+(.*?)\}", markdown or "")
    return [{"directive": name, "arguments": {key: a or b or c for key, a, b, c in ARGUMENT.findall(arguments)}}
            for block in blocks for name, arguments in DIRECTIVE.findall(block)]


class Capture:
    def __init__(self, galaxy, texts=()):
        self.galaxy, self.texts = galaxy, texts
        version = galaxy.get("version")
        self.state = {"format": FORMAT, "galaxy_version": f"{version['version_major']}.{version.get('version_minor') or ''}".rstrip("."),
                      "histories": [], "jobs": {}, "invocations": {}, "workflows": {}, "saved_workflows": [], "pages": []}

    def everything(self, names=()):
        histories = [h for h in self.every("histories") if not h["deleted"]]
        for name in names:
            if name not in {h["name"] for h in histories}:
                raise SystemExit(f"error: this account has no history named {name!r}")
        for history in reversed(histories):  # oldest first
            if not names or history["name"] in names:
                self.history(history)
        for page in self.every("pages"):
            self.page(page["id"])
        for workflow in self.every("workflows"):
            self.state["saved_workflows"].append(self.workflow(workflow["id"]))
        return self.state

    def every(self, path, **query):
        """All items of a list that Galaxy hands out in parts."""
        items = []
        while True:
            part = self.galaxy.get(path, limit=100, offset=len(items), **query)
            items += part
            if len(part) < 100:
                return items

    # Histories

    def history(self, summary):
        known = {}
        record = {"id": summary["id"], "name": summary["name"], "datasets": [], "collections": []}
        # Deleted and hidden items too: a checker has to see a result that failed and was tidied away
        for item in self.every(f"histories/{summary['id']}/contents", v="dev"):
            if item["history_content_type"] == "dataset_collection":
                record["collections"].append(self.collection(item, known))
            else:
                known[item["id"]] = self.dataset(item["id"], item)
        record["datasets"] = sorted(known.values(), key=lambda d: d["number"] or 0)
        self.state["histories"].append(record)
        for job in self.every("jobs", history_id=summary["id"]):
            self.job(job["id"])
        for invocation in self.every("invocations", history_id=summary["id"]):
            self.invocation(invocation["id"])

    def dataset(self, dataset_id, item):
        d = self.galaxy.get(f"datasets/{dataset_id}")
        record = {"id": dataset_id, "number": d["hid"], "name": d["name"], "state": d["state"], "ext": d["extension"],
                  "bytes": d["file_size"], "visible": d["visible"], "deleted": d["deleted"],
                  "source": next((s["source_uri"] for s in d.get("sources") or []), None), "job": d.get("creating_job")}
        if d.get("copied_from_history_dataset_association_id"):
            record["copied_from"] = d["copied_from_history_dataset_association_id"]
        if d["state"] == "ok" and not d["deleted"] and any(fnmatch.fnmatchcase(d["name"], pattern) for pattern in self.texts):
            if d["file_size"] > MAX_TEXT:
                raise SystemExit(f"error: {d['name']!r} has {d['file_size']} bytes, too many to save as text")
            record["text"] = self.galaxy.text(dataset_id)
        return record

    def collection(self, item, known):
        detail = self.galaxy.get(f"dataset_collections/{item['id']}")
        rows, elements = {}, []

        def walk(collection, path=()):
            for element in collection["elements"]:
                here = [*path, element["element_identifier"]]
                if element.get("columns") is not None:
                    rows["/".join(here)] = element["columns"]
                if element["element_type"] == "dataset_collection":
                    walk(element["object"], here)
                else:
                    dataset = element["object"]
                    # The file may live in another history, or not appear in this one's list
                    if dataset and dataset["id"] not in known:
                        known[dataset["id"]] = self.dataset(dataset["id"], dataset)
                    elements.append({"path": here, "dataset": dataset and dataset["id"]})

        walk(detail)
        record = {"id": item["id"], "number": item["hid"], "name": item["name"], "type": detail["collection_type"],
                  "state": detail["populated_state"], "message": detail["populated_state_message"],
                  "visible": item["visible"], "deleted": item["deleted"], "elements": elements}
        if detail.get("column_definitions"):
            # Sample sheets: what each column means, and one row of values for each sample
            record["columns"], record["rows"] = detail["column_definitions"], rows
        return record

    # Jobs and workflows

    def job(self, job_id):
        if job_id in self.state["jobs"]:
            return
        job = self.galaxy.get(f"jobs/{job_id}", full="true")
        link = lambda found: {name: {"src": x["src"], "id": x["id"]} for name, x in (found or {}).items()}  # noqa: E731
        importing = job["tool_id"].startswith("__DATA_FETCH__")  # its settings are paths on this machine
        parameters = {} if importing else {k: value(v) for k, v in job["params"].items() if k not in NOISE}
        self.state["jobs"][job_id] = {
            "tool": job["tool_id"], "state": job["state"], "exit_code": job["exit_code"],
            "history": job.get("history_id"), "created": job["create_time"],
            "parameters": parameters,
            "inputs": link(job["inputs"]), "outputs": link(job["outputs"]), "output_collections": link(job.get("output_collections")),
        }
        if '"src": "hdca"' in json.dumps(parameters):
            # "inputs" lists the files of a collection one by one. This names the collection that was chosen
            shown = self.galaxy.get(f"jobs/{job_id}/parameters_display")["parameters"]
            self.state["jobs"][job_id]["collections"] = [
                {"label": p["text"], "src": x["src"], "id": x["id"]} for p in shown if isinstance(p["value"], list)
                for x in p["value"] if isinstance(x, dict) and x.get("src") == "hdca"]

    def invocation(self, invocation_id):
        if invocation_id in self.state["invocations"]:
            return
        found = self.galaxy.get(f"invocations/{invocation_id}", step_details="true")
        record = self.state["invocations"][invocation_id] = {
            "workflow": found["workflow_id"], "history": found["history_id"], "state": found["state"], "created": found["create_time"],
            "messages": found.get("messages") or [],
            "inputs": [{"label": x.get("label"), "src": x["src"], "id": x["id"]} for x in found["inputs"].values()],
            "parameters": {x.get("label"): x["parameter_value"] for x in found["input_step_parameters"].values()},
            "outputs": {name: {"src": x["src"], "id": x["id"]} for part in ("outputs", "output_collections") for name, x in found[part].items()},
            "steps": [{
                "index": step["order_index"], "label": step["workflow_step_label"], "state": step["state"],
                "jobs": [job["id"] for job in step.get("jobs") or []],
                "outputs": {name: {"src": x["src"], "id": x["id"]} for part in ("outputs", "output_collections") for name, x in (step.get(part) or {}).items()},
                **({"invocation": step["subworkflow_invocation_id"]} if step.get("subworkflow_invocation_id") else {}),
            } for step in sorted(found["steps"], key=lambda s: s["order_index"])],
        }
        if found["workflow_id"] not in self.state["workflows"]:
            self.state["workflows"][found["workflow_id"]] = self.workflow(found["workflow_id"], instance="true")
        for step in record["steps"]:
            for job in step["jobs"]:
                self.job(job)
            if step.get("invocation"):
                self.invocation(step["invocation"])
        try:
            report = self.galaxy.get(f"invocations/{invocation_id}/report")
            record["report"] = {"title": report.get("title"), "markdown": report.get("markdown"), "shows": directives(report.get("markdown"))}
        except urllib.error.HTTPError as problem:
            record["report"] = {"error": f"Galaxy answered {problem.code}"}

    def workflow(self, workflow_id, **query):
        found = self.galaxy.get(f"workflows/{workflow_id}/download", **query)
        report = (found.get("report") or {}).get("markdown")
        return {
            "name": found["name"], "version": found.get("version"), "uuid": found.get("uuid"), "steps": self.steps(found),
            "report": {"markdown": report, "shows": directives(report)},
        }

    def steps(self, workflow):
        return [{
            "index": int(index), "type": step["type"], "label": step.get("label"), "tool": step.get("tool_id"), "version": step.get("tool_version"),
            "settings": {k: v for k, v in (value(step.get("tool_state") or "{}") or {}).items() if k not in NOISE and not k.startswith("__")},
            "connections": step.get("input_connections") or {},
            "outputs": [{"name": x["output_name"], "label": x.get("label")} for x in step.get("workflow_outputs") or []],
            **({"steps": self.steps(step["subworkflow"])} if step.get("subworkflow") else {}),
        } for index, step in sorted(workflow["steps"].items(), key=lambda pair: int(pair[0]))]

    # Notebooks

    def page(self, page_id):
        page = self.galaxy.get(f"pages/{page_id}")
        text = page.get("content_editor") or page.get("content")
        self.state["pages"].append({"id": page_id, "title": page["title"], "history": page.get("history_id"), "invocation": page.get("source_invocation_id"),
                                    "revisions": len(page["revision_ids"]), "markdown": text, "shows": directives(text)})


# For checkers

def find(state, link):
    """The dataset or collection that {"src": …, "id": …} points to, or None."""
    kind = {"hda": "datasets", "hdca": "collections"}.get((link or {}).get("src"))
    return next((x for h in state["histories"] for x in h[kind] if x["id"] == link["id"]), None) if kind else None


def shown(state, reference):
    """What one entry of a page's or report's "shows" leads to: a dataset, a collection, or None."""
    found = reference["arguments"]
    for key, src in (("history_dataset_id", "hda"), ("history_dataset_collection_id", "hdca")):
        if key in found:
            return find(state, {"src": src, "id": found[key]})
    invocation = state["invocations"].get(found.get("invocation_id")) or {}
    if "output" in found:
        return find(state, invocation.get("outputs", {}).get(found["output"]))
    return next((find(state, x) for x in invocation.get("inputs", []) if "input" in found and x["label"] == found["input"]), None)


def made_by(state, link):
    """The ID of the workflow invocation that made this dataset or collection, or None."""
    return next((key for key, run in state["invocations"].items() for step in run["steps"]
                 if link in step["outputs"].values() and step["jobs"]), None)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--account", required=True, help="account file made by server.py new-account")
    parser.add_argument("--save", type=Path, required=True)
    parser.add_argument("--history", action="append", default=[], help="only this history. Repeat for more. Default: all of them")
    parser.add_argument("--text", action="append", default=[], metavar="NAME", help="also save the text of datasets with this name. * matches anything")
    args = parser.parse_args()
    state = Capture(Galaxy.from_account(args.account), args.text).everything(args.history)
    text = json.dumps(state, indent=1, ensure_ascii=False).replace(str(Path.home()), "~")
    args.save.write_text(text + "\n")
    items = [x for h in state["histories"] for x in h["datasets"]]
    print(f"Saved {len(state['histories'])} histories, {len(items)} datasets, {len(state['jobs'])} jobs, {len(state['invocations'])} invocations, "
          f"{len(state['workflows'])} workflows and {len(state['pages'])} pages in {args.save} ({len(text) // 1000} KB)")


if __name__ == "__main__":
    main()
