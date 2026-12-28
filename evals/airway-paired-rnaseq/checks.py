#!/usr/bin/env python3
"""Check both airway fits. Use --account FILE --save state.json or --state state.json."""

import argparse
import csv
import hashlib
import json
import math
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "evals"))
from pe_capture import Capture, DESIGN, NORMALIZED, RESULTS, find, selected, usable  # noqa: E402
from state import Checks, Galaxy  # noqa: E402

WORKFLOW = "RNA-seq differential expression from a sample sheet of count tables"
SHEET = "Sample sheet of count tables"
ANNOTATION = "Gene annotation"
GTF = "84a3e413718ccfb793943a5c62b794042b51fc617808665518486b6a944156a4"
CHECK = "Sample check"
LIST = "Significantly differentially expressed genes"
GENE = "ENSG00000103196"
FORMULA = "DESeq2 design formula"
with (ROOT / "planning/guides/airway-paired-rnaseq/counts.tsv").open() as source:
    FILES = {Path(row["file"]).stem: row for row in csv.DictReader(source, delimiter="\t")}
LINES = ["N61311", "N052611", "N080611", "N061011"]
ROWS = {name: [row["Condition"], LINES.index(row["cell_line"]) + 1] for name, row in FILES.items()}
# independent_check.py, in counts.tsv order. The tests compare by accession.
COUNTS = dict(zip(FILES, [761.9809, 6431.8389, 989.4139, 6284.5697, 753.1813, 2689.7083, 781.9469, 5963.9132], strict=True))
# fit.R gives the effect, standard error, adjusted P and number of genes passing both cutoffs.
MODELS = {
    "Matched": ("~ Replicate + Condition", 2.631267151, 0.1796502337, 4.724851519e-46, 1011),
    "Unmatched": ("~ Condition", 2.700546447, 0.2610655435, 2.230406177e-22, 877),
}


def runs(state):
    pairs = [(key, r) for key, r in state["invocations"].items()
             if state["workflows"][r["workflow"]]["name"].startswith(WORKFLOW)]
    return sorted(pairs, key=lambda pair: pair[1]["created"])


def given(run, name):
    return next((link for link in run["inputs"] if link["label"] == name), {})


def accession(name):
    """Browser uploads retain .tabular. Planemo uses bare run accessions."""
    return name.removesuffix(".tabular")


def files(state, sheet):
    return {accession(element["path"][0]): find(state, {"src": "hda", "id": element["dataset"]})
            for element in sheet.get("elements", [])}


def inner_run(state, run):
    nested = [s["invocation"] for s in run["steps"] if s.get("invocation")]
    return state["invocations"].get(nested[0], {}) if len(nested) == 1 else {}


def enrich(state, galaxy):
    """Hash each underlying input once and keep only CRISPLD2 from the long tables."""
    digests = {}
    for _, run in runs(state)[-2:]:
        inner = inner_run(state, run)
        source = find(state, given(run, SHEET)) or {}
        converted = find(state, given(inner, "Count tables")) if inner else {}
        inputs = [find(state, given(run, ANNOTATION)), *files(state, source).values(), *files(state, converted or {}).values()]
        for item in inputs:
            if not usable(item) or "sha256" in item:
                continue
            path = f"datasets/{item['id']}"
            identity = galaxy.get(path)["dataset_id"]
            if identity not in digests:
                # The uncompressed GTF is 848 MB. Keep the response as a stream.
                request = urllib.request.Request(f"{galaxy.url}/api/{path}/display", headers={"x-api-key": galaxy._key})
                with urllib.request.urlopen(request, timeout=120) as stream:
                    digests[identity] = hashlib.file_digest(stream, "sha256").hexdigest()
            item["sha256"] = digests[identity]
        for label in (DESIGN, CHECK, NORMALIZED, RESULTS, LIST):
            item = find(state, run["outputs"].get(label))
            if usable(item):
                text = galaxy.text(item["id"])
                if label in (DESIGN, CHECK):
                    item["text"] = text
                else:
                    item["table"] = selected(text, [GENE])


def close(value, expected):
    try:
        return math.isclose(float(value), expected, rel_tol=1e-5)
    except (ValueError, TypeError):
        return False


def check_files(c, state, sheet, label, kind):
    items = files(state, sheet)
    c.true(label + " has eight accessions", sheet.get("type") == kind and sheet.get("state") == "ok"
           and not sheet["deleted"] and len(sheet["elements"]) == 8 and items.keys() == FILES.keys())
    bad = [name for name, spec in FILES.items()
           if not (usable(items.get(name)) and items[name]["ext"] == "tabular"
                   and items[name]["bytes"] == int(spec["bytes"]) and items[name].get("sha256") == spec["sha256"])]
    c.equal(label + " has the correct files by SHA-256", bad, [])
    return {item["id"] for item in items.values() if item}


def check_inputs(c, state, run):
    sheet = find(state, given(run, SHEET)) or {}
    check_files(c, state, sheet, "Sample sheet", "sample_sheet")
    c.equal("Sheet columns", [col["name"] for col in sheet.get("columns", [])], ["Condition", "Replicate"])
    rows = {accession(k): list(map(str, v)) for k, v in sheet.get("rows", {}).items()}
    c.equal("Conditions and line codes by accession", rows, {k: list(map(str, v)) for k, v in ROWS.items()})
    gtf = find(state, given(run, ANNOTATION))
    c.true("GRCh37 release 75 GTF by SHA-256", usable(gtf) and gtf["ext"] == "gtf" and gtf.get("sha256") == GTF)


def check_fit(c, state, label, key, run):
    formula, effect, se, padj, size = MODELS[label]
    settings = run["parameters"]
    outputs = run["outputs"]
    inner = inner_run(state, run)
    jobs = [state["jobs"].get(job, {}) for r in (run, inner) for step in r.get("steps", []) for job in step["jobs"]]
    deseq = next((j for j in jobs if "/deseq2/deseq2/" in j.get("tool", "")), {})
    mode = deseq.get("parameters", {}).get("select_data", {}).get("design_formula_mode", {})
    c.true(label + " finished", run["state"] == inner.get("state") == "completed" and jobs
           and all(job.get("state") == "ok" and job.get("history") == run["history"] for job in jobs))
    c.equal(label + " formula and reference", [settings.get(FORMULA), settings.get("Reference level")], [formula, "untreated"])
    c.true(label + " DESeq2 fitted the intended contrast",
           mode.get("design_formula") == formula and mode.get("reference_level") == "untreated"
           and not mode.get("coefficient") and mode.get("target_level") in ("", None, "dex"))
    c.true(label + " headers and check gene", settings.get("Count tables have header") is True
           and settings.get("Gene to check the samples with") == GENE)
    c.true(label + " cutoffs", close(settings.get("Adjusted p-value threshold"), 0.05)
           and close(settings.get("log2 fold change threshold"), 1))
    convert = [j for j in jobs if j.get("tool") in ("__CONVERT_SAMPLE_SHEET__", "__SAMPLE_SHEET_TO_TABULAR__")]
    c.true(label + " conversions used the chosen sheet", len(convert) == 2 and
           all([x["id"] for x in j.get("collections", [])] == [given(run, SHEET).get("id")] for j in convert))
    counts = find(state, given(inner, "Count tables")) if inner else {}
    c.true(label + " DESeq2 received the converted collection", counts and
           any(j.get("output_collections", {}).get("output", {}).get("id") == counts["id"] for j in convert))
    file_ids = check_files(c, state, counts or {}, label + " DESeq2 collection", "list")
    actual = {v["id"] for k, v in deseq.get("inputs", {}).items() if k.startswith("select_data|countsFile")}
    c.true(label + " DESeq2 used those files and descriptions", actual == file_ids and len(actual) == 8
           and deseq["inputs"].get("select_data|sample_sheet") == outputs.get(DESIGN))
    ann = next((j for j in jobs if "/deg_annotate/" in j.get("tool", "")), {})
    c.true(label + " annotation belongs to this fit",
           ann.get("inputs", {}).get("annotation", {}).get("id") == given(run, ANNOTATION).get("id")
           and ann.get("inputs", {}).get("input_table") == deseq.get("outputs", {}).get("deseq_out") and ann)

    def dataset(name):
        return find(state, outputs.get(name)) or {}

    for name in (DESIGN, CHECK, NORMALIZED, RESULTS, LIST):
        link = outputs.get(name)
        producer = run if name in (DESIGN, CHECK) else inner
        c.true(label + " produced " + name, usable(dataset(name))
               and any(s["jobs"] and link in s["outputs"].values() for s in producer.get("steps", [])))
    descriptions = ["sample\tCondition\tReplicate", *(f"{n}\t{condition}\t{code}" for n, (condition, code) in ROWS.items())]
    samples = [f"sample\tCondition\tnormalized reads of {GENE}\tsame numbers as",
               *(f"{n}\t{ROWS[n][0]}\t{v:.1f}\tno other sample" for n, v in COUNTS.items())]
    for name, expected in ((DESIGN, descriptions), (CHECK, samples)):
        lines = dataset(name).get("text", "").splitlines()
        observed = [accession(run) + tab + rest for run, tab, rest in (line.partition("\t") for line in lines[1:])]
        c.true(label + " rows in " + name, lines[:1] == expected[:1] and sorted(observed) == sorted(expected[1:]))

    norm = dataset(NORMALIZED).get("table", {})
    rows = norm.get("rows", [])
    header = norm.get("header", [])
    values = dict(zip(map(accession, header[1:]), rows[0][1:])) if rows else {}
    c.true(label + " normalized CRISPLD2 counts", norm.get("lines") == 63678 and len(rows) == 1
           and len(header) == len(rows[0]) == 9 and rows[0][0] == GENE
           and all(close(values.get(name), count) for name, count in COUNTS.items()))
    result = dataset(RESULTS).get("table", {})
    rows = result.get("rows", [])
    row = rows[0] if len(rows) == 1 else []
    c.true(label + " full annotated CRISPLD2 result", result.get("lines") == 63678 and len(row) == 13
           and row[0] == GENE and row[-1] == "CRISPLD2" and close(row[2], effect) and close(row[3], se) and close(row[6], padj))
    selected_genes = dataset(LIST).get("table", {})
    c.true(label + " filtered list contains the same result", selected_genes.get("lines") == size + 1
           and row and selected_genes.get("rows") == [row])
    shown = [item["arguments"] for item in run.get("report", {}).get("shows", [])
             if item["arguments"].get("output") in (CHECK, LIST, RESULTS, NORMALIZED)]
    c.true(label + " report links to this analysis", [x["output"] for x in shown] == [CHECK, LIST, RESULTS, NORMALIZED]
           and all(x.get("invocation_id") == key for x in shown))


def run_checks(state, stage="both"):
    c = Checks()
    pairs = runs(state)
    if stage == "both":
        c.true("Two analyses", len(pairs) >= 2)
        if len(pairs) < 2:
            return c
        (_, first), (_, second) = pairs[-2:]
        c.true("Same history, workflow, sheet and GTF",
               first["history"] == second["history"] and first["workflow"] == second["workflow"]
               and all(given(first, name) == given(second, name) for name in (SHEET, ANNOTATION)))
        c.true("Distinct fits and results", first["created"] < second["created"]
               and all(first["outputs"].get(name) != second["outputs"].get(name) for name in (NORMALIZED, RESULTS, LIST)))
        check_inputs(c, state, first)
        for label, pair in zip(MODELS, pairs[-2:]):
            check_fit(c, state, label, *pair)
    else:
        c.true("An analysis", pairs)
        if pairs:
            check_inputs(c, state, pairs[-1][1])
            check_fit(c, state, stage.capitalize(), *pairs[-1])
    return c


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--account")
    source.add_argument("--state", type=Path)
    parser.add_argument("--save", type=Path)
    parser.add_argument("--stage", choices=["matched", "unmatched", "both"], default="both")
    args = parser.parse_args()
    if args.state:
        state = json.loads(args.state.read_text())
    else:
        galaxy = Galaxy.from_account(args.account)
        state = Capture(galaxy).everything()
        enrich(state, galaxy)
        if args.save:
            args.save.write_text(json.dumps(state, indent=1, ensure_ascii=False).replace(str(Path.home()), "~") + "\n")
    c = run_checks(state, args.stage)
    c.report()
    sys.exit(1 if c.failed else 0)


if __name__ == "__main__":
    main()
