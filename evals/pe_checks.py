"""Check a paired-read analysis and the paths from sample sheet to result."""

import argparse
import csv
import json
import math
import sys
from pathlib import Path

from pe_capture import (
    ANNOTATION, COUNTS, DESIGN, GENES, NORMALIZED, REPORT, RESULTS, ROOT, SHEET, STATS,
    PairedCapture, find, usable,
)
from state import Checks, Galaxy

WORKFLOW = "RNA-Seq Analysis: Paired-End Reads to Differential Expression"
MATES = ("forward", "reverse")


def inputs(run):
    return {x["label"]: x for x in run.get("inputs", [])}


def newest(state):
    runs = (r for r in state["invocations"].values()
            if state["workflows"][r["workflow"]]["name"].startswith(WORKFLOW))
    return max(runs, key=lambda r: r["created"], default={})


def jobs(state, run):
    """Job IDs in this invocation, including subworkflows that actually ran."""
    for step in run.get("steps", []):
        yield from step["jobs"]
        if step.get("invocation"):
            yield from jobs(state, state["invocations"].get(step["invocation"], {}))


def children(state, group):
    return {tuple(e["path"]): find(state, {"src": "hda", "id": e["dataset"]}) or {}
            for e in group.get("elements", [])}


def row_values(row):
    return ["" if cell is None else str(cell) for cell in row]


def check_pairs(c, state, collection, manifest, label, kind):
    files = children(state, collection)
    paths = {(name, mate) for name in manifest for mate in MATES}
    c.true(f"{label} contains each pair exactly once",
           collection.get("type") == kind and collection.get("state") == "ok" and not collection["deleted"]
           and len(collection["elements"]) == len(paths) and set(files) == paths)
    bad = []
    for name, mate in sorted(paths):
        d = files.get((name, mate))
        n = MATES.index(mate)
        if not (usable(d) and d["ext"] == "fastqsanger.gz"
                and d["bytes"] == int(manifest[name]["fastq_bytes"].split(";")[n])
                and d.get("md5") == manifest[name]["fastq_md5"].split(";")[n]):
            bad.append((name, mate))
    c.equal(f"{label} mate order, sizes and MD5s match ENA", bad, [])
    return files


def check_inputs(c, state, run, spec, manifest):
    labels = inputs(run)
    sheet = find(state, labels.get(SHEET)) or {}
    check_pairs(c, state, sheet, manifest, "Sample sheet", "sample_sheet:paired")
    c.equal("Sample sheet columns", [col["name"] for col in sheet.get("columns", [])],
            ["Condition", "Replicate", "Batch_1", "Batch_2", "Batch_3"])
    expected = {name: row_values(row) for name, row in spec["rows"].items()}
    c.equal("Sample conditions, replicates and blocks", {k: row_values(v) for k, v in sheet.get("rows", {}).items()}, expected)
    annotation = find(state, labels.get(ANNOTATION))
    c.true("Reference annotation matches by content",
           usable(annotation) and annotation["ext"] == "gtf" and annotation.get("md5") == spec["gtf"])
    settings = run.get("parameters", {})
    for key, value in {
        "Reference genome": spec["genome"], "Strandedness": spec["strand"],
        "DESeq2 design formula": spec["formula"], "Reference level": spec["reference"],
        "Use featureCounts for generating count tables": True, "Generate additional QC reports": False,
        "Compute Cufflinks FPKM": False, "Compute StringTie FPKM": False,
    }.items():
        c.equal(key, settings.get(key), value)
    # The run form sends an empty value for these. A run started through the API can leave them out, which is the same
    asked = {step["label"] for step in state["workflows"][run["workflow"]]["steps"]}
    for key in ("Target level", "Model coefficient", "Forward adapter", "Reverse adapter"):
        c.true(key + " left blank", key in asked and settings.get(key) in ("", None))
    for key, value in (("Adjusted p-value threshold", 0.05), ("log2 fold change threshold", 1.0)):
        c.true(key, number(settings.get(key)) == value)


def number(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return math.nan


def ids(job, side="inputs"):
    return {k: v["id"] for k, v in job.get(side, {}).items() if v["src"] == "hda"}


def consistent(totals, strand):
    # A twofold imbalance separates roughly balanced counts from strongly
    # directional ones. Reversing the two strand columns must fail too.
    if len(totals) != 3 or min(totals) <= 0:
        return False
    _, forward, reverse = totals
    if strand == "0":
        return 0.5 < forward / reverse < 2
    return (reverse if strand == "2" else forward) > (forward if strand == "2" else reverse) * 2


def check_processing(c, state, run, spec, manifest):
    processing = next((state["invocations"].get(st.get("invocation"), {}) for st in run["steps"]
                       if st["label"] == "RNA-seq processing of paired-end reads"), {})
    given = inputs(processing)
    pairs = find(state, given.get("Collection paired FASTQ files")) or {}
    files = check_pairs(c, state, pairs, manifest, "Processing input", "list:paired")
    gtf = inputs(run).get(ANNOTATION, {}).get("id")
    c.true("Processing uses this history and annotation",
           processing.get("history") == run["history"] and given.get(ANNOTATION, {}).get("id") == gtf)
    steps = [state["jobs"].get(k, {}) for k in jobs(state, processing)]

    def by_input(tool, field):
        return {ids(j).get(field): j for j in steps if f"/{tool}/" in j.get("tool", "")}

    fastp = by_input("fastp", "single_paired|paired_input1")
    star = by_input("rna_star", "singlePaired|input1")
    counts = by_input("featurecounts", "alignment")
    c.equal("One fastp, STAR and featureCounts job per library", [len(fastp), len(star), len(counts)], [len(manifest)] * 3)
    strand = {"stranded - reverse": "2", "stranded - forward": "1", "unstranded": "0"}[spec["strand"]]
    qc_inputs = set()
    bad_pairs, bad_counts, bad_strand = [], [], []
    evidence = {}
    selected = children(state, find(state, run["outputs"].get(COUNTS)) or {})
    bad_selected = []
    for name in manifest:
        first, second = (files.get((name, m), {}).get("id") for m in MATES)
        trim = fastp.get(first, {})
        trimmed = ids(trim, "outputs")
        aligned = star.get(trimmed.get("output_paired_coll|__part__|forward"), {})
        args = ids(aligned)
        index = aligned.get("parameters", {}).get("refGenomeSource", {}).get("GTFconditional", {}).get("genomeDir")
        if not (trim and aligned and first and second and ids(trim).get("single_paired|paired_input2") == second
                and args.get("singlePaired|input2") == trimmed.get("output_paired_coll|__part__|reverse")
                and args.get("refGenomeSource|GTFconditional|sjdbGTFfile") == gtf and index == spec["genome"]):
            bad_pairs.append(name)
        alignment = ids(aligned, "outputs")
        star_file = find(state, aligned.get("outputs", {}).get("reads_per_gene")) or {}
        if not consistent(star_file.get("star_totals", []), strand):
            bad_strand.append(name)
        count = counts.get(alignment.get("mapped_reads"), {})
        if not (count and ids(count).get("anno|reference_gene_sets") == gtf
                and str(count["parameters"].get("strand_specificity")) == strand):
            bad_counts.append(name)
        chosen = selected.get((name,), {})
        actual = find(state, count.get("outputs", {}).get("output_short")) or {}
        selector = state["jobs"].get(chosen.get("job"), {})
        if not (usable(chosen) and actual.get("id") in ids(selector).values()
                and chosen.get("table") == actual.get("table")
                and actual.get("table", {}).get("header") == ["Geneid", name]):
            bad_selected.append(name)
        report = find(state, trim.get("outputs", {}).get("report_json")) or {}
        log = find(state, aligned.get("outputs", {}).get("output_log")) or {}
        summary = find(state, count.get("outputs", {}).get("output_summary")) or {}
        by_status = dict(line.split("\t", 1) for line in summary.get("text", "").splitlines() if "\t" in line)
        evidence[name] = (report.get("fastp", []), log.get("star", {}), by_status)
        qc_inputs.update((trimmed.get("report_json"), alignment.get("output_log"), alignment.get("reads_per_gene"),
                          ids(count, "outputs").get("output_summary")))
    c.equal("Both trimmed mates reach STAR with the same reference", bad_pairs, [])
    c.equal("STAR gene counts support the strand choice", bad_strand, [])
    c.equal("Each alignment reaches featureCounts with this annotation and strand", bad_counts, [])
    c.equal("Selected counts come from the right featureCounts job", bad_selected, [])
    qc = [j for j in steps if "/multiqc/" in j.get("tool", "") and j["state"] == "ok"]
    c.true("MultiQC used all fastp, STAR and featureCounts outputs",
           len(qc) == 1 and len(qc_inputs) == 4 * len(manifest) and qc_inputs <= set(ids(qc[0]).values()))
    for label in (STATS, REPORT, COUNTS):
        c.true(f"Processing output matches {label}",
               label in run["outputs"] and run["outputs"][label] == processing.get("outputs", {}).get(label))
    for label, field in ((STATS, "stats"), (REPORT, "html_report")):
        item = find(state, run["outputs"].get(label)) or {}
        selector = state["jobs"].get(item.get("job"), {})
        c.true(f"MultiQC {field} comes from the active report job",
               qc and ids(qc[0], "outputs").get(field) in ids(selector).values())
    check_qc(c, state, run, manifest, evidence)


def check_qc(c, state, run, manifest, evidence):
    stats = find(state, run["outputs"].get(STATS))
    report = find(state, run["outputs"].get(REPORT))
    c.true("MultiQC HTML report is available", usable(report) and report["ext"] == "html")
    data = (stats or {}).get("text", "").splitlines()
    c.true("MultiQC stats are available", usable(stats) and data)
    rows = list(csv.DictReader(data, delimiter="\t"))
    qc = {r.get("Sample"): r for r in rows}
    c.true("MultiQC covers exactly the selected runs", len(rows) == len(manifest) and set(qc) == set(manifest))
    wrong = []
    for name, (fastp, star, summary) in evidence.items():
        paired = number(star.get("Number of input reads"))
        unique = number(star.get("Uniquely mapped reads number"))
        assigned = number(summary.get("Assigned"))
        # MultiQC reports these totals in millions. The assignment
        # denominator includes unassigned statuses, even multimappers.
        total = sum(number(v) for k, v in summary.items() if k != "Status")
        expected = {
            "fastp-filtering_result_passed_filter_reads": 2 * paired / 1e6,
            "star-total_reads": paired / 1e6,
            "star-uniquely_mapped": unique / 1e6,
            "star-uniquely_mapped_percent": number(star.get("Uniquely mapped reads %", "").rstrip("%")),
            "featurecounts-Assigned": assigned / 1e6,
            "featurecounts-percent_assigned": 100 * assigned / total if total else math.nan,
        }
        if not (fastp == [2 * int(manifest[name]["read_count"]), 2 * paired]
                and 0 < unique <= paired and summary.get("Status") == name and 0 < assigned <= total
                and all(math.isclose(number(qc.get(name, {}).get(k)), v) for k, v in expected.items())):
            wrong.append(name)
    c.equal("Archive, trimming, mapping and assignment agree by library", wrong, [])


def gene_row(item, gene):
    rows = [r for r in (item or {}).get("table", {}).get("rows", []) if r and r[0] == gene]
    return rows[0] if len(rows) == 1 else []


def check_results(c, state, run, spec):
    work = [state["jobs"].get(job, {}) for job in jobs(state, run)]
    c.true("Newest invocation finished", run["state"] == "completed" and work and all(
        j.get("state") in ("ok", "skipped") and j.get("history") == run["history"] for j in work))
    de = next((state["invocations"].get(step.get("invocation"), {}) for step in run["steps"]
               if step["label"] == "Differential expression analysis"), {})
    outputs = run["outputs"]
    for label, link in (("Count tables", outputs.get(COUNTS)), ("Sample sheet", outputs.get(DESIGN)),
                        ("Gene annotation", inputs(run).get(ANNOTATION))):
        found = inputs(de).get(label, {})
        c.true(label + " reached differential analysis",
               link and all(found.get(k) == link.get(k) for k in ("id", "src")))
    for label in (NORMALIZED, RESULTS):
        c.true(f"{label} belongs to this differential analysis",
               usable(find(state, outputs.get(label))) and outputs.get(label) == de.get("outputs", {}).get(label))
    design = (find(state, outputs.get(DESIGN)) or {}).get("text", "")
    rows = [line.split("\t") for line in design.splitlines()[1:]]
    expected = {k: row_values(v) for k, v in spec["rows"].items()}
    c.true("Exported design preserves every row", len(rows) == len(expected) and {r[0]: r[1:] for r in rows} == expected)
    deseq = [state["jobs"][job] for job in jobs(state, de) if "/deseq2/" in state["jobs"].get(job, {}).get("tool", "")]
    author = deseq[0] if len(deseq) == 1 else {}
    params = author.get("parameters", {}).get("select_data", {}).get("design_formula_mode", {})
    c.true("DESeq2 actually used the requested formula, reference and sample table",
           params.get("design_formula") == spec["formula"] and params.get("reference_level") == spec["reference"]
           and not params.get("coefficient") and not params.get("target_level")
           and author.get("inputs", {}).get("select_data|sample_sheet") == outputs.get(DESIGN))
    data = find(state, outputs.get(RESULTS)) or {}
    normal = find(state, outputs.get(NORMALIZED)) or {}
    source = find(state, author.get("outputs", {}).get("deseq_out"))
    c.true("Normalized counts come from this DESeq2 job",
           author and author["outputs"].get("counts_out") == outputs.get(NORMALIZED))
    tables = children(state, find(state, outputs.get(COUNTS)) or {})
    c.true("All counts reach DESeq2",
           set(tables) == {(name,) for name in expected} and all(
               usable(d) and d["id"] in ids(author).values() for d in tables.values()))
    for gene in GENES[spec["guide"]]:
        result = gene_row(data, gene)
        c.true(gene + " survives annotation unchanged", len(result) >= 7 and result[:7] == gene_row(source, gene)[:7])
        chrom, symbol = spec["loci"][gene]
        c.true(gene + " has the expected annotation", len(result) == 13 and result[7] == chrom and result[12] == symbol)
        normalized = gene_row(normal, gene)[1:]
        names = normal.get("table", {}).get("header", [])[1:]
        values = dict(zip(names, map(number, normalized)))
        complete = (len(names) == len(normalized) == len(expected) and set(values) == set(expected)
                    and all(math.isfinite(v) and v >= 0 for v in values.values()))
        c.true(gene + " has one normalized count per run", complete)
        mean = number(result[1]) if len(result) >= 7 else math.nan
        c.true(gene + " normalized counts match baseMean",
               complete and math.isclose(sum(values.values()) / len(values), mean, rel_tol=1e-5))
        c.true(gene + " has a positive estimate and adjusted P below 0.05",
               len(result) >= 7 and number(result[2]) > 0 and 0 <= number(result[6]) < 0.05)
        if gene in spec.get("normalized", {}):
            baseline = dict(zip(sorted(expected), spec["normalized"][gene]))
            c.true(gene + " normalized counts agree by accession",
                   complete and all(math.isclose(values[k], baseline[k], abs_tol=0.051) for k in expected))
        groups = {name: cells[0] for name, cells in expected.items()}
        grouped = {}
        for name, label in groups.items():
            grouped.setdefault(label, []).append(values.get(name, math.nan))
        baseline, treatment = [grouped[k] for k in sorted(grouped, key=lambda x: x != spec["reference"])]
        if "Batch_1" in spec["formula"]:
            c.true(gene + " increases in each matched strain", all(y > x for x, y in zip(baseline, treatment)))
        else:
            c.true(gene + " has a higher mean in the treatment group", sum(treatment) > sum(baseline))


def run_checks(state, spec, stages=None):
    stages = stages or ("inputs", "processing", "results")
    c = Checks()
    run = newest(state)
    c.true("Paired-end differential expression workflow was started", run)
    if not run:
        return c
    with (ROOT / "planning/guides" / spec["guide"] / "runs.tsv").open() as source:
        manifest = {row["run_accession"]: row for row in csv.DictReader(source, delimiter="\t")}
    if "inputs" in stages:
        check_inputs(c, state, run, spec, manifest)
    if "processing" in stages or "results" in stages:
        check_processing(c, state, run, spec, manifest)
    if "results" in stages:
        check_results(c, state, run, spec)
        if "check_extracts" in spec:
            spec["check_extracts"](c, state, run)
    return c


def main(spec):
    parser = argparse.ArgumentParser(description="Check Galaxy evidence for " + spec["guide"])
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--account", help="Galaxy account file")
    source.add_argument("--state", type=Path, help="check a saved state")
    parser.add_argument("--save", type=Path, help="where to save the capture")
    parser.add_argument("--stage", action="append", choices=["inputs", "processing", "results"])
    args = parser.parse_args()
    if args.state:
        state = json.loads(args.state.read_text())
    else:
        state = PairedCapture(Galaxy.from_account(args.account), spec["guide"]).everything()
        if args.save:
            args.save.write_text(json.dumps(state, indent=1, ensure_ascii=False).replace(str(Path.home()), "~") + "\n")
    checks = run_checks(state, spec, args.stage)
    checks.report()
    sys.exit(1 if checks.failed else 0)
