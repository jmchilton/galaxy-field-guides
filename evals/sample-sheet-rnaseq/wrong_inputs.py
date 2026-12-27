#!/usr/bin/env python3
"""Run the guide's workflow with mistakes a reader can make, and check that it stops with a message that helps.

    python3 evals/sample-sheet-rnaseq/wrong_inputs.py --account <account file> --save <file>.json

Planemo can't do this: a workflow test with a failed job is an error, whatever the message. This script also sends the
sample sheet as the run form does, with its column names, which Planemo leaves out. It needs a running Galaxy with the
guide's tools, and takes one history for each mistake. Needs only Python. --plan prints the cases and stops.
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/galaxy"))
from state import Checks, Galaxy  # noqa: E402

WORKFLOW = ROOT / "content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga"
ZENODO = "https://zenodo.org/records/14056162/files"
RIGHT = {"SRR5085167": ["wt", 1], "SRR5085168": ["wt", 2], "SRR5085169": ["mut", 1], "SRR5085170": ["mut", 2]}
AWK, DESEQ2 = "tp_awk_tool", "deseq2"
# name: (rows that differ, reference level, the tool that should stop or None if Galaxy should refuse, part of the message)
CASES = {
    "one condition misspelled": ({"SRR5085168": ["WT", 2]}, "wt", DESEQ2, "Factor 'Condition' has 3 levels: "),
    "reference level misspelled": ({}, "WT", DESEQ2, "Reference level 'WT' not found in factor 'Condition'. Available levels: "),
    "one condition empty": ({"SRR5085169": ["", 1]}, "wt", AWK, "Sample SRR5085169 has no Condition."),
    "space after one condition": ({"SRR5085168": ["wt ", 2]}, "wt", AWK, "The Condition of sample SRR5085168 starts or ends with a space."),
    "reference level empty": ({}, "", None, "Enter one of the conditions in your sample sheet"),
}
DONE = {"ok", "error", "deleted", "failed", "skipped", "stopped"}


class Account(Galaxy):
    def post(self, path, payload):
        """(status, answer). A refusal is an answer here, not a crash."""
        headers = {"x-api-key": self._key, "Content-Type": "application/json"}
        request = urllib.request.Request(f"{self.url}/api/{path}", json.dumps(payload).encode(), headers)
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, error.read().decode()

    def make(self, path, payload):
        status, answer = self.post(path, payload)
        if status >= 300:
            sys.exit(f"error: {path} answered {status}: {answer}")
        return answer

    def fetch(self, history, target):
        """Import from Zenodo, wait for it, and return what was made."""
        made = self.make("tools/fetch", {"history_id": history, "targets": [target]})
        job = made["jobs"][0]["id"]
        while (state := self.get(f"jobs/{job}")["state"]) not in DONE:
            time.sleep(3)
        if state != "ok":
            sys.exit(f"error: the import from Zenodo ended with {state}")
        return made

    def first_failure(self, history, limit):
        """The first job in the history that failed, or None if everything finished or the time is up."""
        end, quiet = time.time() + limit, 0
        while time.time() < end and quiet < 6:
            jobs = self.get("jobs", history_id=history, limit=500)
            if failed := [job for job in jobs if job["state"] in ("error", "failed")]:
                return self.get(f"jobs/{failed[-1]['id']}", full="true")
            quiet = quiet + 1 if all(job["state"] in DONE for job in jobs) else 0
            time.sleep(5)
        return None


    def import_annotation(self):
        history = self.make("histories", {"name": "Gene annotation for the checks"})["id"]
        annotation = element("Saccharomyces_cerevisiae.R64-1-1.113.gtf", "gtf")
        return self.fetch(history, {"destination": {"type": "hdas"}, "elements": [annotation]})["outputs"][0]["id"]

    def run(self, workflow_id, name, gtf, rows, reference):
        """Run a version of the guide's workflow in a new history: (history, status, answer)."""
        history = self.make("histories", {"name": name})["id"]
        workflow = json.loads(WORKFLOW.read_text())
        sheet = self.fetch(history, {
            "destination": {"type": "hdca"}, "collection_type": "sample_sheet", "name": "Sample sheet", "rows": rows,
            "column_definitions": json.loads(workflow["steps"]["0"]["tool_state"])["column_definitions"],
            "elements": [element(f"{sample}.tabular", "tabular") for sample in RIGHT],
        })["output_collections"][0]["id"]  # fmt: skip
        return history, *self.post(f"workflows/{workflow_id}/invocations", {
            "history_id": history, "inputs_by": "name",
            "inputs": {
                "Sample sheet of count tables": {"src": "hdca", "id": sheet},
                "Gene annotation": {"src": "hda", "id": gtf},
                "DESeq2 design formula": "~ Condition", "Reference level": reference, "Gene to check the samples with": "YER164W",
                "Adjusted p-value threshold": 0.1, "log2 fold change threshold": 0.5, "Count tables have header": True,
            },
        })  # fmt: skip


def element(name, extension):
    return {"src": "url", "url": f"{ZENODO}/{name}", "name": name.removesuffix(".tabular"), "ext": extension}


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--account", type=Path)
    parser.add_argument("--save", type=Path, help="write what Galaxy answered to this file")
    parser.add_argument("--plan", action="store_true", help="print the cases without using a server")
    parser.add_argument("--limit", type=int, default=1200, help="seconds to wait for each case")
    args = parser.parse_args()
    if args.plan:
        print(json.dumps({name: {"rows": {**RIGHT, **rows}, "reference": reference, "stops at": tool or "the run form", "message": message}
                          for name, (rows, reference, tool, message) in CASES.items()}, indent=1))
        return
    if not args.account:
        parser.error("--account is needed")
    galaxy, checks, seen = Account.from_account(args.account), Checks(), {}
    workflow_id = galaxy.make("workflows", {"workflow": json.loads(WORKFLOW.read_text())})["id"]
    gtf = galaxy.import_annotation()
    for name, (rows, reference, tool, message) in CASES.items():
        history, status, answer = galaxy.run(workflow_id, f"Wrong inputs: {name}", gtf, {**RIGHT, **rows}, reference)
        if status >= 300:
            seen[name] = {"stopped_at": None, "status": status, "text": answer}
        else:
            job = galaxy.first_failure(history, args.limit) or {}
            text = "\n".join(job.get(stream) or "" for stream in ("tool_stdout", "tool_stderr"))
            seen[name] = {"stopped_at": job.get("tool_id"), "status": status, "exit_code": job.get("exit_code"), "text": text}
        found = seen[name]
        if tool:
            checks.true(f"{name}: {tool} stops", tool in (found["stopped_at"] or ""), f"stopped at {found['stopped_at']}, status {status}")
        else:
            checks.true(f"{name}: Galaxy refuses the run", 400 <= status < 500, f"status {status}")
        checks.true(f"{name}: the message says what is wrong", message in found["text"], found["text"][-600:])
    if args.save:
        args.save.write_text(json.dumps({"galaxy_version": galaxy.get("version"), "cases": seen}, indent=1) + "\n")
    checks.report()
    sys.exit(bool(checks.failed))


if __name__ == "__main__":
    main()
