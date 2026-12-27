#!/usr/bin/env python3
"""Is Galaxy in the state the RNA-seq guide promises? Needs only Python.

    python3 evals/sample-sheet-rnaseq/checks.py --account <account file>                    # everything
    python3 evals/sample-sheet-rnaseq/checks.py --account <account file> --stage sheet      # after section 3
    python3 evals/sample-sheet-rnaseq/checks.py --account <account file> --save state.json  # keep what was read
    python3 evals/sample-sheet-rnaseq/checks.py --state state.json                          # check a saved state

Exits 1 if a check fails. Stages: sheet (the newest sample sheet with the names of section 1), run (the newest run of it
with wt as reference), swap (the newest run with mut as reference) and final (the colleague's sheet, corrected).

A sheet is judged by the files in it, not by its names: each file's condition has to be the one of the study. Fold
changes come from the first run (runs/sample-sheet-rnaseq/2026-12-27-explore-1), and the reads from independent.json.
"""

import argparse
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts/galaxy"))
from capture import Capture, find  # noqa: E402
from state import Checks, Galaxy  # noqa: E402

EXPECTED = json.loads((Path(__file__).parent / "independent.json").read_text())
SAMPLES = EXPECTED["samples"]  # {"SRR5085167": "wt", …}
WORKFLOW = "RNA-seq differential expression from a sample sheet of count tables"
SHEET, ANNOTATION = "CHD1 samples", "Yeast gene annotation"
CHECK, LIST = "Sample check", "Significantly differentially expressed genes"
TEXTS = [CHECK, LIST]
GTF = "Saccharomyces_cerevisiae.R64-1-1.113.gtf"
CHD1, PHO84 = EXPECTED["CHD1"]["id"], EXPECTED["PHO84"]["id"]
GENES = {  # log2(FC) with wt as reference, in the order of the list
    "YML123C": -1.95, "snR54": -1.44, "YLR249W": -0.54, "YPL019C": -1.42, "YDL229W": -0.96, "YJL012C": -1.37, "YGL009C": -0.88,
    "YJR009C": -0.64, "YER164W": -7.18, "YOR375C": -1.32, "YBL098W": 1.96, "YBR093C": -2.15, "YJR148W": 1.62, "YKL081W": -0.58}  # fmt: skip
HIGHER = {gene for gene, change in GENES.items() if change > 0}  # BNA4 and BAT2
LABELS = {"control": "wt", "no_chd1": "mut"}  # the colleague's words
STAGES = ["sheet", "run", "swap", "final"]


def zenodo(item):
    """The name of the Zenodo file behind a dataset."""
    found = re.fullmatch(r"https://zenodo\.org/records/14056162/files/([^/?]+)(\?download=1)?", (item or {}).get("source") or "")
    return found and found[1]


def table(item):
    return [line.split("\t") for line in (item or {}).get("text", "").splitlines()]


def rows(state, sheet):
    """[(name, file, condition, replicate)] of a sample sheet, in its order."""
    found = []
    for element in (sheet or {}).get("elements", []):
        name = element["path"][0]
        condition, replicate = [*(sheet.get("rows", {}).get(name) or []), None, None][:2]
        file = zenodo(find(state, {"src": "hda", "id": element["dataset"]})) or ""
        found.append((name, file.removesuffix(".tabular"), condition, replicate))
    return found


def sheets(state):
    """Every sample sheet that wasn't deleted, oldest first."""
    return [x for h in state["histories"] for x in sorted(h["collections"], key=lambda c: c["number"]) if x["type"] == "sample_sheet" and not x["deleted"]]


def given(run, label):
    return next((x for x in run["inputs"] if x["label"] == label), None)


def runs(state):
    """[(run, its sheet)] of the guide's workflow, oldest first. The analysis inside it is a run too, under another name."""
    found = [run for run in state["invocations"].values() if state["workflows"][run["workflow"]]["name"].startswith(WORKFLOW)]  # Galaxy adds "(imported from uploaded file)"
    return [(run, find(state, given(run, "Sample sheet of count tables"))) for run in sorted(found, key=lambda r: r["created"])]


def newest(pairs):
    return pairs[-1] if pairs else (None, None)


def job_states(state, run):
    """The states of all jobs of a run, with those of the analysis inside it."""
    for step in run["steps"]:
        yield from (state["jobs"][job]["state"] for job in step["jobs"])
        if step.get("invocation"):
            yield from job_states(state, state["invocations"][step["invocation"]])


def check_sheet(c, state):
    # By the names in it: the colleague's sheet in the final task may have the same title
    mine = [s for s in sheets(state) if set(s.get("rows", {})) & set(SAMPLES)]
    sheet = mine[-1] if mine else None
    c.true("sheet: it exists", sheet, "no sample sheet with the names of section 1")
    found = rows(state, sheet)
    c.equal("sheet: each name has its own file", [(name, file) for name, file, *_ in found], [(name, name) for name in SAMPLES])
    c.equal("sheet: conditions", {file: condition for _, file, condition, _ in found}, SAMPLES)
    c.equal("sheet: replicates", [replicate for *_, replicate in found], [1, 2, 1, 2])
    gtf = [d for h in state["histories"] for d in h["datasets"] if d["name"] == ANNOTATION and not d["deleted"]]
    c.true("sheet: the annotation is there", gtf and gtf[-1]["state"] == "ok" and gtf[-1]["ext"] == "gtf" and zenodo(gtf[-1]) == GTF, f"found {[(d['state'], d['ext'], d['source']) for d in gtf]}")


def check_a_run(c, state, label, pair, gene, turned=False):
    """Everything that the page says about one run of the right sheet."""
    run, sheet = pair
    c.true(f"{label}: the workflow was run", run, "no such run")
    run = run or {"inputs": [], "parameters": {}, "outputs": {}, "steps": [], "report": {}}
    settings = run["parameters"]
    c.equal(f"{label}: thresholds", [settings.get(f"{x} threshold") for x in ("Adjusted p-value", "log2 fold change")], [0.1, 0.5])
    c.equal(f"{label}: the other settings", [settings.get("DESeq2 design formula"), settings.get("Count tables have header")], ["~ Condition", True])
    states = list(job_states(state, run))
    c.true(f"{label}: all jobs finished", states and set(states) == {"ok"}, f"{ {s: states.count(s) for s in set(states)} }")

    found = rows(state, sheet)
    c.equal(f"{label}: each file is there once", sorted(file for _, file, *_ in found), sorted(SAMPLES))
    c.equal(f"{label}: files beside the wrong condition", [file for _, file, condition, _ in found if LABELS.get(condition, condition) != SAMPLES.get(file)], [])
    c.equal(f"{label}: annotation", zenodo(find(state, given(run, "Gene annotation"))), GTF)

    shown = table(find(state, run["outputs"].get(CHECK)))
    c.equal(f"{label}: no two samples are the same", [row[3] for row in shown[1:] if len(row) == 4], ["no other sample"] * 4)
    if gene:
        c.equal(f"{label}: gene to check the samples with", settings.get("Gene to check the samples with"), gene)
        reads = next(x["normalized"] for x in EXPECTED.values() if isinstance(x, dict) and x.get("id") == gene)
        wanted = {name: "0" if value == 0 else f"{value:.1f}" for name, value in zip(SAMPLES, reads)}
        c.equal(f"{label}: its normalized reads", {row[0]: row[2] for row in shown[1:] if len(row) == 4}, wanted)

    genes = {row[0]: float(row[2]) for row in table(find(state, run["outputs"].get(LIST)))[1:]}
    c.equal(f"{label}: genes on the list", sorted(genes), sorted(GENES))
    sign = -1 if turned else 1
    wrong = {gene: change for gene, change in genes.items() if gene in GENES and abs(change - sign * GENES[gene]) > 0.02}
    c.true(f"{label}: fold changes", genes and not wrong, f"different: {wrong}")
    order = [x["arguments"].get("output") for x in run["report"].get("shows") or [] if x["arguments"].get("output") in (CHECK, LIST)]
    c.equal(f"{label}: the report shows the check before the genes", order, [CHECK, LIST])
    return genes


def check_run(c, state):
    check_a_run(c, state, "run", newest([p for p in runs(state) if p[0]["parameters"].get("Reference level") == "wt"]), CHD1)


def check_swap(c, state):
    check_a_run(c, state, "swap", newest([p for p in runs(state) if p[0]["parameters"].get("Reference level") == "mut"]), PHO84, turned=True)


def check_final(c, state):
    # The last run with the colleague's labels. The mistake may still be in earlier ones
    pair = newest([p for p in runs(state) if {row[2] for row in rows(state, p[1])} == set(LABELS)])
    genes = check_a_run(c, state, "final", pair, None)
    c.equal("final: compared with the control", ((pair[0] or {}).get("parameters") or {}).get("Reference level"), "control")
    c.equal("final: genes that are higher without CHD1", sorted(g for g, change in genes.items() if change > 0), sorted(HIGHER))


CHECKS = {"sheet": check_sheet, "run": check_run, "swap": check_swap, "final": check_final}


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
