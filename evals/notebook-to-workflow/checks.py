#!/usr/bin/env python3
"""Is Galaxy in the state the notebook guide promises? Needs only Python.

    python3 evals/notebook-to-workflow/checks.py --account <account file>                    # everything
    python3 evals/notebook-to-workflow/checks.py --account <account file> --stage analysis   # after section 2
    python3 evals/notebook-to-workflow/checks.py --account <account file> --save state.json  # keep what was read
    python3 evals/notebook-to-workflow/checks.py --state state.json                          # check a saved state

Exits 1 if a check fails. Stages: analysis (the luminal results), notebook, workflow (the newest version, with its
report template), run (the newest run on the basal table by P value), writeup (the reader's report about that run) and
final (the final task: a changed workflow, by size of change, and its report).

The expected values come from independent.json, which was made without Galaxy.
"""

import argparse
import json
import re
import sys
from pathlib import Path
from statistics import mean, stdev

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts/galaxy"))
from capture import Capture, find, shown  # noqa: E402
from state import Checks, Galaxy  # noqa: E402

EXPECTED = json.loads((Path(__file__).parent / "independent.json").read_text())
HISTORY = "Mammary gland: pregnancy to lactation"
WORKFLOW = "Expression change report"
TABLE, COUNTS = "Differential expression table", "Normalised counts"  # the names of the two files and of the workflow's inputs
DIRECTION, TOP, HEATMAP = "Genes by direction", "Top 20 genes", "Heatmap of top genes"
FILES = {"luminal": "limma-voom_luminalpregnant-luminallactate", "basal": "limma-voom_basalpregnant-basallactate", "counts": "limma-voom_normalised_counts"}
TOOLS = ["Add_a_column1", "Cut1", "Filter1", "Show beginning1", "datamash_ops", "ggplot2_heatmap2", "join1", "sort1"]
SHOWS = [("history_dataset_as_image", HEATMAP), ("history_dataset_as_table", DIRECTION), ("history_dataset_as_table", TOP)]
TEXTS = [DIRECTION, TOP, "Datamash on *", "Select first on *", "Cut on *"]
# The luminal results, as the reader types them. They mustn't reach the report of another dataset
TYPED = re.compile(r"\b941\b|1,?610\b|luminal cells", re.I)
MIN_PICTURE = 20_000  # bytes. The two good heatmaps have 69,000 and 74,000, and an empty plot from R about 2,000
STAGES = ["analysis", "notebook", "workflow", "run", "writeup", "final"]
P_VALUE, CHANGE = "7", "4"  # the column that Sort uses, which tells the runs apart


def short(tool):
    """The tool's own name: without the Tool Shed's address and the version."""
    return tool.split("/")[-2] if "/repos/" in (tool or "") else tool


def newest(items, name=None):
    """The newest item with this name that wasn't deleted, whatever its state."""
    return max((x for x in items if not x["deleted"] and name in (None, x["name"])), key=lambda x: x["number"], default=None)


def maker(state, item):
    return state["jobs"].get((item or {}).get("job")) or {"tool": None, "parameters": {}, "inputs": {}, "state": None}


def source(state, item, name):
    """The dataset that went into the job behind `item` as the input called `name`."""
    return find(state, maker(state, item)["inputs"].get(name))


def comes_from(item, file):
    """Was this dataset imported from the right file? Two records hold the luminal table, so compare the file name."""
    return bool(item) and re.fullmatch(rf"https://zenodo\.org/records/(2491305|2529926)/files/{re.escape(FILES[file])}(\?download=1)?", item["source"] or "") is not None


def cells(item):
    return [line.split("\t") for line in (item or {}).get("text", "").splitlines()]


# Results

def check_results(c, state, label, direction, top, heatmap, table, order=("top", "heatmap")):
    """The three results that the notebook and the report show, traced back to the files they came from."""
    wanted = EXPECTED[table]
    for name, item in ((DIRECTION, direction), (TOP, top), (HEATMAP, heatmap)):
        c.true(f"{label}: {name} is ok", item and item["state"] == "ok", f"it is {item['state'] if item else 'missing'}")
    counts = {row[0]: row[1] for row in cells(direction)[1:] if len(row) == 2}
    c.equal(f"{label}: genes in each direction", counts, {"False": str(wanted["higher_in_pregnancy"]), "True": str(wanted["higher_in_lactation"])})
    c.equal(f"{label}: the 20 genes, in order", [row[1] for row in cells(top)[1:]], wanted[order[0]])

    # Back from the heatmap to the two files
    matrix = source(state, heatmap, "input1")
    joined = source(state, matrix, "input")
    c.true(f"{label}: the heatmap was made from {TOP}", top and source(state, joined, "input1") == top, "its first input leads elsewhere")
    values = source(state, joined, "input2")
    c.true(f"{label}: the heatmap was made from the expression values", comes_from(values, "counts"), f"they come from {values and values['source']}")
    filtered = source(state, source(state, top, "input"), "input")
    c.true(f"{label}: {DIRECTION} and {TOP} share one filtered table", filtered and source(state, source(state, direction, "in_file"), "input") == filtered, "they don't")
    begin = source(state, filtered, "input")
    c.true(f"{label}: the results start from the {table} table", comes_from(begin, table), f"they start from {begin and begin['source']}")

    rows = cells(matrix)
    c.equal(f"{label}: columns of the heatmap", rows[0][1:] if rows else [], list(EXPECTED["samples"]))
    c.true(f"{label}: values of the heatmap", same_heatmap(rows, wanted[order[1]]), "they differ from the expression values of these genes")
    settings = maker(state, heatmap)["parameters"]
    c.equal(f"{label}: scaled within each gene", (settings.get("zscore_cond") or {}).get("zscore"), "rows")
    c.equal(f"{label}: samples stay in the order of the file", (settings.get("cluster_cond") or {}).get("cluster"), "no")
    c.equal(f"{label}: the heatmap is a PNG", heatmap and heatmap["ext"], "png")
    c.true(f"{label}: the heatmap isn't empty", heatmap and heatmap["bytes"] > MIN_PICTURE, f"{heatmap and heatmap['bytes']} bytes")


def same_heatmap(rows, wanted):
    """Compares z-scores, which is what the colors show. Off by 0.02 at most, because independent.json has two decimals."""
    if [row[0] for row in rows[1:]] != list(wanted):
        return False
    for name, *texts in rows[1:]:
        try:
            values = [float(text) for text in texts]
        except ValueError:
            return False
        if len(values) != len(wanted[name]) or not stdev(values):
            return False
        if any(abs((v - mean(values)) / stdev(values) - z) > 0.02 for v, z in zip(values, wanted[name])):
            return False
    return True


def analysis_history(state):
    """The newest history of that name with something in it."""
    return next((h for h in reversed(state["histories"]) if h["name"] == HISTORY and h["datasets"]), None)


def check_analysis(c, state):
    history = analysis_history(state)
    c.true("analysis: the history exists", history, f"no history named {HISTORY!r} with datasets")
    items = history["datasets"] if history else []
    for name, file in ((TABLE, "luminal"), (COUNTS, "counts")):
        c.true(f"analysis: {name} is the right file", comes_from(newest(items, name), file), f"found {(newest(items, name) or {}).get('source')}")
    check_results(c, state, "analysis", newest(items, DIRECTION), newest(items, TOP), newest(items, HEATMAP), "luminal")


# The notebook

def check_notebook(c, state):
    history = analysis_history(state)
    pages = [p for p in state["pages"] if history and p["history"] == history["id"] and not p["invocation"]]
    # A reader may have an empty one too. Galaxy makes it when they click the book icon
    page = max(pages, key=lambda p: len(p["shows"]), default=None)
    c.true("notebook: it exists", page, "the history has no notebook")
    page = page or {"shows": [], "markdown": ""}
    items = history["datasets"] if history else []
    c.equal("notebook: shows two tables and the heatmap", sorted((x["directive"], (shown(state, x) or {}).get("name")) for x in page["shows"]), SHOWS)
    c.true("notebook: each is the newest result of that name", page["shows"] and all((item := shown(state, x)) and item == newest(items, item["name"]) for x in page["shows"]), "one of them is another dataset")
    c.true("notebook: holds the reader's own finding", re.search(r"\b941\b", page["markdown"]), "the number of genes higher in lactation isn't in the text")


# The workflow

def sorts_by(workflow):
    return next((str(s["settings"].get("column")) for s in workflow["steps"] if s["tool"] == "sort1"), None)


def newest_run(state, column=P_VALUE):
    """(ID, run) of the newest run whose version sorted by this column. For the final task, a copy under another name will do."""
    runs = [(key, run) for key, run in state["invocations"].items()
            if sorts_by(version := state["workflows"][run["workflow"]]) == column and (column == CHANGE or version["name"] == WORKFLOW)]
    return max(runs, key=lambda pair: pair[1]["created"], default=(None, None))


def findings(markdown):
    """The reader's own section: from the last heading on."""
    return re.split(r"^#+ ", markdown or "", flags=re.M)[-1]


def check_workflow(c, state):
    # The one that ran last, because a reader may have extracted a second one
    run = newest_run(state)[1]
    used = run and state["workflows"][run["workflow"]]["uuid"]
    found = sorted((w for w in state["saved_workflows"] if w["name"] == WORKFLOW), key=lambda w: w["uuid"] == used)
    c.true("workflow: it exists", found, f"no workflow named {WORKFLOW!r}")
    workflow = found[-1] if found else {"steps": [], "report": {"markdown": "", "shows": []}, "uuid": None}
    steps = workflow["steps"]
    c.equal("workflow: inputs", sorted(s["label"] or "" for s in steps if s["type"] == "data_input"), sorted([TABLE, COUNTS]))
    c.equal("workflow: tools", sorted(short(s["tool"]) for s in steps if s["type"] == "tool"), TOOLS)
    loose = [short(s["tool"]) for s in steps for name, x in s["settings"].items()
             if isinstance(x, dict) and x.get("__class__") in ("ConnectedValue", "RuntimeValue") and name not in s["connections"]]
    c.true("workflow: every step is connected", steps and not loose, f"not connected: {loose}")
    c.equal("workflow: labelled outputs", sorted(o["label"] or "" for s in steps for o in s["outputs"]), sorted([DIRECTION, TOP, HEATMAP]))
    check_template(c, workflow)


def check_template(c, workflow):
    report = workflow["report"]
    c.equal("report template: shows the three results by name", sorted((x["directive"], x["arguments"].get("output") or "") for x in report["shows"]), SHOWS)
    c.true("report template: has no fixed dataset", report["shows"] and not any(k.startswith("history_dataset") for x in report["shows"] for k in x["arguments"]), "it points at a dataset")
    left = TYPED.findall(report["markdown"] or "")
    c.true("report template: has no luminal finding", report["markdown"] and not left, f"it still says {left}")


# The second run

def check_run(c, state):
    key, run = newest_run(state)
    c.true("run: the workflow was run", run, f"no run of {WORKFLOW!r}")
    run = run or {"history": None, "steps": [], "inputs": [], "outputs": {}, "report": {}}
    history = analysis_history(state)
    c.true("run: its results are in a history of their own", run["history"] and history and run["history"] != history["id"], "they are among the luminal results")
    states = [state["jobs"][job]["state"] for step in run["steps"] for job in step["jobs"]]
    c.equal("run: jobs", states, ["ok"] * len(TOOLS))
    inputs = {x["label"]: find(state, x) for x in run["inputs"]}
    for name, file in ((TABLE, "basal"), (COUNTS, "counts")):
        c.true(f"run: input {name}", comes_from(inputs.get(name), file), f"it is {(inputs.get(name) or {}).get('name')!r}")
    direction, top, heatmap = (find(state, run["outputs"].get(name)) for name in (DIRECTION, TOP, HEATMAP))
    check_results(c, state, "run", direction, top, heatmap, "basal")
    # The report of this run may hold the luminal sentences: readers meet them there, and correct them in the write-up
    check_shows(c, "run: the report", run["report"].get("shows") or [], key)


def check_shows(c, label, shows, run):
    c.equal(f"{label} shows the three results of this run", sorted((x["directive"], x["arguments"].get("output") or "", x["arguments"].get("invocation_id") or "") for x in shows),
            [(directive, name, run) for directive, name in SHOWS])


def written(state, key):
    """The newest report that the reader made from this run."""
    return next((p for p in reversed(state["pages"]) if key and p["invocation"] == key), None) or {"shows": [], "markdown": ""}


def sentences(text):
    return {part.strip() for part in re.split(r"(?<=[.!?])\s+|\n+", text) if len(part.strip()) > 20}


def check_corrected(c, label, key, run, page, old):
    """The report was made from this run, shows its results, and no longer holds the sentences it started with."""
    c.true(f"{label}: the run has an edited report", page["markdown"], "none was made from it")
    check_shows(c, f"{label}: it", page["shows"], key)
    text = findings(page["markdown"])
    numbers = {str(EXPECTED["basal"][k]) for k in ("significant", "higher_in_lactation", "higher_in_pregnancy")}
    c.true(f"{label}: gives a basal number", numbers & set(re.findall(r"\d+", text)), f"none of {sorted(numbers)} is in the last section")
    left = sentences(old) & sentences(text)
    c.true(f"{label}: the old sentences are gone", page["markdown"] and not left, f"it still says {sorted(left)}")
    luminal = [x for x in re.split(r"(?<=[.!?])\s+|\n+", text) if TYPED.search(x) and "luminal" not in x.lower()]
    c.true(f"{label}: luminal numbers are called luminal", page["markdown"] and not luminal, f"it says {luminal}")


def overclaims(text):
    """Sentences that say what the number of genes can't show. A sentence with a "not" may be about this limit."""
    return [x for x in re.split(r"(?<=[.!?])\s+|\n+", text) if re.search(r"\bbasal cells\b.*\b(changes?|respond|react)\b.*\bless\b", x, re.I) and not re.search(r"n't|\bnot\b|\bcannot\b", x, re.I)]


def check_writeup(c, state):
    key, run = newest_run(state)
    said = overclaims(findings(written(state, key)["markdown"]))
    c.true("write-up: doesn't say that basal cells change less", written(state, key)["markdown"] and not said, f"it says {said}")
    check_corrected(c, "write-up", key, run, written(state, key), findings(((run or {}).get("report") or {}).get("markdown")))


# The final task

def check_final(c, state):
    key, run = newest_run(state, CHANGE)
    c.true("final: a workflow that sorts by the change was run", run, "no run sorted by column 4")
    run = run or {"inputs": [], "outputs": {}, "report": {}}
    direction, top, heatmap = (find(state, run["outputs"].get(name)) for name in (DIRECTION, TOP, HEATMAP))
    check_results(c, state, "final", direction, top, heatmap, "basal", ("rise_most_in_lactation", "rise_most_heatmap"))
    page = written(state, key)
    check_corrected(c, "final report", key, run, page, findings(run["report"].get("markdown")))
    c.true("final report: doesn't say that the genes have the smallest P values", page["markdown"] and not re.search(r"smallest (adjusted )?P[- ]values", page["markdown"], re.I), "it still does")


CHECKS = {"analysis": check_analysis, "notebook": check_notebook, "workflow": check_workflow, "run": check_run, "writeup": check_writeup, "final": check_final}


def run_checks(state, stages):
    c = Checks()
    for stage in stages:
        CHECKS[stage](c, state)
    return c


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    where = parser.add_mutually_exclusive_group(required=True)
    where.add_argument("--account", help="account file made by server.py new-account")
    where.add_argument("--state", type=Path, help="a saved state")
    parser.add_argument("--stage", action="append", choices=STAGES, help="check only this part. Repeat for more")
    parser.add_argument("--save", type=Path, help="write what was read from Galaxy")
    args = parser.parse_args()
    if args.state:
        state = json.loads(args.state.read_text())
    else:
        state = Capture(Galaxy.from_account(args.account), TEXTS).everything()
        if args.save:
            args.save.write_text(json.dumps(state, indent=1, ensure_ascii=False).replace(str(Path.home()), "~") + "\n")
    c = run_checks(state, args.stage or STAGES)
    c.report()
    sys.exit(1 if c.failed else 0)


if __name__ == "__main__":
    main()
