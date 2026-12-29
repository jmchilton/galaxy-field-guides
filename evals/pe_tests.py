"""Run the same near-miss tests against a paired-read exploratory capture."""

import copy
import json
import os
import unittest
from pathlib import Path

from pe_checks import (
    ANNOTATION, NORMALIZED, RESULTS, ROOT, SHEET, STATS, consistent, find, inputs, newest, run_checks,
)


class PairedChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        snapshots = sorted((ROOT / "runs" / cls.spec["guide"]).glob("*-explore-*/state.json"))
        source = Path(os.environ["PE_STATE"]) if os.environ.get("PE_STATE") else snapshots[-1]
        cls.state = json.loads(source.read_text())

    def setUp(self):
        self.data = copy.deepcopy(self.state)
        self.run = newest(self.data)
        self.sheet = find(self.data, inputs(self.run)[SHEET])

    def fails(self, name, *stages):
        failed = [x["check"] for x in run_checks(self.data, self.spec, stages).failed]
        self.assertIn(name, failed)

    def test_good_inputs(self):
        self.assertEqual(run_checks(self.data, self.spec, ["inputs"]).failed, [])

    def test_swap_mates(self):
        first, second = self.sheet["elements"][:2]
        first["dataset"], second["dataset"] = second["dataset"], first["dataset"]
        self.fails("Sample sheet mate order, sizes and MD5s match ENA", "inputs")

    def test_repeat_library(self):
        elements = self.sheet["elements"]
        for i in range(2):
            elements[i]["dataset"] = elements[i + 2]["dataset"]
        self.fails("Sample sheet mate order, sizes and MD5s match ENA", "inputs")

    def test_same_size_different_content(self):
        item = find(self.data, {"src": "hda", "id": self.sheet["elements"][0]["dataset"]})
        item["md5"] = "0" * 32
        self.fails("Sample sheet mate order, sizes and MD5s match ENA", "inputs")

    def test_wrong_condition(self):
        rows = list(self.sheet["rows"].values())
        rows[0][0], rows[-1][0] = rows[-1][0], rows[0][0]
        self.fails("Sample conditions, replicates and blocks", "inputs")

    def test_unwanted_or_crossed_block(self):
        rows = list(self.sheet["rows"].values())
        rows[0][2] = rows[-1][2] or "R1"
        self.fails("Sample conditions, replicates and blocks", "inputs")

    def test_wrong_formula(self):
        original = self.spec["formula"]
        self.run["parameters"]["DESeq2 design formula"] = "~ Condition" if "Batch" in original else "~ Replicate + Condition"
        self.fails("DESeq2 design formula", "inputs")

    def test_reversed_contrast(self):
        self.run["parameters"]["Reference level"] = list(self.spec["rows"].values())[-1][0]
        self.fails("Reference level", "inputs")

    def test_adapter_left_out(self):
        # A run started through the API, without the settings that stay empty
        del self.run["parameters"]["Forward adapter"], self.run["parameters"]["Target level"]
        self.assertEqual(run_checks(self.data, self.spec, ["inputs"]).failed, [])

    def test_adapter_given(self):
        self.run["parameters"]["Forward adapter"] = "AGATCGGAAGAGC"
        self.fails("Forward adapter left blank", "inputs")

    def test_adapter_unknown_to_the_workflow(self):
        steps = self.data["workflows"][self.run["workflow"]]["steps"]
        next(step for step in steps if step["label"] == "Reverse adapter")["label"] = "Adapter"
        self.fails("Reverse adapter left blank", "inputs")

    def test_wrong_genome(self):
        self.run["parameters"]["Reference genome"] = "dm6" if self.spec["genome"].startswith("GCF") else "sacCer2"
        self.fails("Reference genome", "inputs")

    def test_wrong_annotation(self):
        find(self.data, inputs(self.run)[ANNOTATION])["md5"] = "0" * 32
        self.fails("Reference annotation matches by content", "inputs")

    def test_strand_boundary(self):
        self.assertTrue(consistent([300, 199, 100], "0"))
        self.assertFalse(consistent([300, 201, 100], "0"))
        self.assertTrue(consistent([300, 100, 201], "2"))
        self.assertFalse(consistent([300, 201, 100], "2"))

    def test_full_capture(self):
        self.assertEqual(run_checks(self.data, self.spec).failed, [])

    def test_newer_failed_run(self):
        previous = copy.deepcopy(self.run)
        self.data["invocations"]["previous"] = previous
        previous["created"] = "2000-01-01"
        self.run["state"] = "failed"
        self.fails("Newest invocation finished")

    def test_missing_qc(self):
        self.run["outputs"].pop(STATS)
        self.fails("MultiQC stats are available")

    def test_crossed_trimmed_mate(self):
        aligned = [job for job in self.data["jobs"].values() if "/rna_star/" in job["tool"]]
        aligned[-1]["inputs"]["singlePaired|input2"] = aligned[0]["inputs"]["singlePaired|input2"]
        self.fails("Both trimmed mates reach STAR with the same reference")

    def test_other_result(self):
        previous = copy.deepcopy(find(self.data, self.run["outputs"][RESULTS]))
        previous["id"] = "previous"
        self.data["histories"].append({"id": "other", "datasets": [previous], "collections": []})
        self.run["outputs"][RESULTS] = {"src": "hda", "id": "previous"}
        self.fails(RESULTS + " belongs to this differential analysis")

    def test_drop_annotated_gene(self):
        table = find(self.data, self.run["outputs"][RESULTS])["table"]
        gene = table["rows"].pop()[0]
        self.fails(gene + " survives annotation unchanged")

    def test_one_missing_normalized_value(self):
        table = find(self.data, self.run["outputs"][NORMALIZED])["table"]
        row = table["rows"][0]
        row.pop()
        self.fails(row[0] + " has one normalized count per run")

    def test_copied_assignment_percentage(self):
        stats = find(self.data, self.run["outputs"][STATS])
        rows = [line.split("\t") for line in stats["text"].splitlines()]
        index = rows[0].index("featurecounts-percent_assigned")
        rows[1][index] = rows[2][index]
        stats["text"] = "\n".join("\t".join(line) for line in rows)
        self.fails("Archive, trimming, mapping and assignment agree by library")

    def test_newer_failed_job(self):
        job = next(j for j in self.data["jobs"].values() if "/deseq2/" in j["tool"])
        job["state"] = "error"
        self.fails("Newest invocation finished")

    def test_alignment_for_another_pair(self):
        tables = [d for h in self.data["histories"] for d in h["datasets"]
                  if d.get("table", {}).get("header", [])[:1] == ["Geneid"]]
        table = tables[-1]["table"]
        table["header"][1] = tables[-2]["table"]["header"][1]
        self.fails("Selected counts come from the right featureCounts job")
