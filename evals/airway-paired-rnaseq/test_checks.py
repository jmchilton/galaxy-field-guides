"""Plant errors in copies of a saved browser run, then grade each copy offline."""

import copy
import json
import os
import unittest
from pathlib import Path

import checks


class AirwayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        directory = checks.ROOT / "runs/airway-paired-rnaseq"
        override = os.environ.get("AIRWAY_STATE")
        source = Path(override) if override else sorted(directory.glob("*-explore-*/state.json"))[-1]
        cls.state = json.loads(source.read_text())

    def setUp(self):
        self.data = copy.deepcopy(self.state)
        (self.first_id, self.first), (_, self.second) = checks.runs(self.data)[-2:]
        self.sheet = checks.find(self.data, checks.given(self.first, checks.SHEET))
        self.rows = {checks.accession(name): cells for name, cells in self.sheet["rows"].items()}

    def fails(self, name):
        self.assertIn(name, [result["check"] for result in checks.run_checks(self.data).failed])

    def test_both_analyses(self):
        self.assertEqual(checks.run_checks(self.data).failed, [])

    def test_crossed_pairs(self):
        first, second = (self.rows[key] for key in ("SRR1039513", "SRR1039517"))
        first[1], second[1] = second[1], first[1]
        self.fails("Conditions and line codes by accession")

    def test_conditions_reversed_in_one_pair(self):
        a, b = (self.rows[key] for key in ("SRR1039508", "SRR1039509"))
        a[0], b[0] = b[0], a[0]
        self.fails("Conditions and line codes by accession")

    def test_swapped_files(self):
        a, b = self.sheet["elements"][:2]
        a["dataset"], b["dataset"] = b["dataset"], a["dataset"]
        self.fails("Sample sheet has the correct files by SHA-256")

    def test_repeated_file(self):
        a, b = self.sheet["elements"][:2]
        a["dataset"] = b["dataset"]
        self.fails("Sample sheet has the correct files by SHA-256")

    def test_changed_content_same_size(self):
        checks.files(self.data, self.sheet)["SRR1039512"]["sha256"] = "0" * 64
        self.fails("Sample sheet has the correct files by SHA-256")

    def test_different_annotation(self):
        checks.find(self.data, checks.given(self.first, checks.ANNOTATION))["sha256"] = "1" * 64
        self.fails("GRCh37 release 75 GTF by SHA-256")

    def test_new_sheet(self):
        checks.given(self.second, checks.SHEET)["id"] = "other"
        self.fails("Same history, workflow, sheet and GTF")

    def test_wrong_file_at_deseq2(self):
        inner = checks.inner_run(self.data, self.second)
        counts = checks.find(self.data, checks.given(inner, "Count tables"))
        checks.files(self.data, counts)["SRR1039517"]["sha256"] = "2" * 64
        self.fails("Unmatched DESeq2 collection has the correct files by SHA-256")

    def test_kept_paired_formula(self):
        self.second["parameters"][checks.FORMULA] = "~ Replicate + Condition"
        self.fails("Unmatched formula and reference")

    def test_reversed_reference(self):
        self.first["parameters"]["Reference level"] = "dex"
        self.fails("Matched formula and reference")

    def test_wrong_threshold(self):
        self.first["parameters"]["Adjusted p-value threshold"] = 0.1
        self.fails("Matched cutoffs")

    def test_failed_latest_job(self):
        inner = checks.inner_run(self.data, self.second)
        job = next(k for s in inner["steps"] for k in s["jobs"])
        self.data["jobs"][job]["state"] = "error"
        self.fails("Unmatched finished")

    def test_missing_second_analysis(self):
        del self.data["invocations"][checks.runs(self.data)[-1][0]]
        self.fails("Two analyses")

    def test_check_table_missing_one_sample(self):
        item = checks.find(self.data, self.second["outputs"][checks.CHECK])
        item["text"] = "\n".join(item["text"].splitlines()[:-1])
        self.fails("Unmatched rows in Sample check")

    def test_normalized_counts_swapped(self):
        row = checks.find(self.data, self.first["outputs"][checks.NORMALIZED])["table"]["rows"][0]
        row[1], row[2] = row[2], row[1]
        self.fails("Matched normalized CRISPLD2 counts")

    def test_old_result(self):
        self.second["outputs"][checks.RESULTS] = self.first["outputs"][checks.RESULTS]
        self.fails("Distinct fits and results")
        self.fails("Unmatched produced " + checks.RESULTS)

    def test_old_report(self):
        self.second["report"] = self.first["report"]
        self.fails("Unmatched report links to this analysis")

    def test_wrong_direction_uncertainty_significance_or_name(self):
        for index, value in [(2, "-2.631267"), (3, "0.26106554"), (6, "2.23041e-22"), (12, "NA")]:
            with self.subTest(column=index):
                row = checks.find(self.data, self.first["outputs"][checks.RESULTS])["table"]["rows"][0]
                old, row[index] = row[index], value
                self.fails("Matched full annotated CRISPLD2 result")
                row[index] = old


if __name__ == "__main__":
    unittest.main()
