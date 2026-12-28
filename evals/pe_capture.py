"""Compact evidence for the two paired-read RNA-seq guides. Uses only Galaxy's API.

Use checks.py --account FILE --save state.json in either guide. Large tables
contribute just a header, row count, and selected rows. Hash actual uploaded
bytes once per underlying dataset, even if a collection contains copies.
"""

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts/galaxy"))
from capture import Capture, find  # noqa: E402

SHEET = "Sample sheet of paired-end reads"
ANNOTATION = "GTF file of annotation"
RESULTS = "Annotated DESeq2 results table"
NORMALIZED = "DESeq2 Normalized Counts"
REPORT = "MultiQC HTML report"
STATS = "MultiQC stats"
COUNTS = "Counts Table"
DESIGN = "Sample sheet table"
GENES = {"fly-copper-rnaseq": ("MtnA",), "yeast-oxygen-rnaseq": ("YJR047C", "YDR044W")}


def selected(text, genes):
    lines = [line for line in text.splitlines() if line and not line.startswith("#")]
    return {
        "header": lines[0].split("\t") if lines else [],
        "rows": [line.split("\t") for line in lines if line.split("\t", 1)[0] in genes],
        "lines": len(lines),
    }


def star_counts(text):
    # STAR has four summary lines, then one row per gene. Columns 2–4
    # count unstranded, first-strand and second-strand alignments.
    totals = [0, 0, 0]
    for line in text.splitlines()[4:]:
        for i, count in enumerate(line.split("\t")[1:4]):
            totals[i] += int(count)
    return totals


def usable(d):
    return bool(d and not d["deleted"] and d["state"] == "ok" and d.get("bytes"))


class PairedCapture(Capture):
    def __init__(self, galaxy, guide):
        super().__init__(galaxy)
        self.genes = GENES[guide]
        self.hashes = {}

    def everything(self, names=()):
        super().everything(names)
        self.enrich()
        return self.state

    def enrich(self):
        for run in self.state["invocations"].values():
            for link in run["inputs"]:
                if link["label"] in (SHEET, ANNOTATION, "Collection paired FASTQ files"):
                    self.collect(link, "md5")
            for name, link in run["outputs"].items():
                if name in (RESULTS, NORMALIZED, COUNTS, "Significantly differentially expressed genes"):
                    self.collect(link, "table")
                elif name in (STATS, DESIGN):
                    self.collect(link, "text")
        for job in self.state["jobs"].values():
            outputs = job["outputs"]
            if "/fastp/" in job["tool"]:
                self.collect(outputs.get("report_json"), "fastp")
            elif "/rna_star/" in job["tool"]:
                self.collect(outputs.get("output_log"), "star")
                self.collect(outputs.get("reads_per_gene"), "star_totals")
            elif "/featurecounts/" in job["tool"]:
                self.collect(outputs.get("output_summary"), "text")
                self.collect(outputs.get("output_short"), "table")
            elif "/deseq2/" in job["tool"]:
                self.collect(outputs.get("deseq_out"), "table")
            elif job["tool"] == "Filter1":
                # Also catch a newer empty or incorrect one-gene extraction.
                for output in outputs.values():
                    self.collect(output, "table")

    def collect(self, link, field):
        item = find(self.state, link)
        if not item:
            return
        if link["src"] == "hdca":
            for entry in item["elements"]:
                self.collect({"src": "hda", "id": entry["dataset"]}, field)
            return
        if not usable(item) or field in item:
            return
        dataset = item["id"]
        if field == "md5":
            underlying = self.galaxy.get(f"datasets/{dataset}")["dataset_id"]
            if underlying not in self.hashes:
                content = self.galaxy.read(f"datasets/{dataset}/display")
                self.hashes[underlying] = hashlib.md5(content).hexdigest()
            item[field] = self.hashes[underlying]
        else:
            text = self.galaxy.text(dataset)
            if field == "fastp":
                summary = json.loads(text)["summary"]
                item[field] = [summary[stage]["total_reads"] for stage in ("before_filtering", "after_filtering")]
            elif field == "star":
                labels = ("Number of input reads", "Uniquely mapped reads number", "Uniquely mapped reads %")
                item[field] = {k.strip(): v.strip() for k, _, v in (line.partition("|") for line in text.splitlines())
                               if k.strip() in labels}
            elif field == "star_totals":
                item[field] = star_counts(text)
            elif field == "table":
                item[field] = selected(text, self.genes)
            else:
                item[field] = text
