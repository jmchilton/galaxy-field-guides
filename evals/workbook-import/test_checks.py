#!/usr/bin/env python3
"""Do the state checks notice wrong histories? Needs only Python, and no Galaxy.

    python3 evals/workbook-import/test_checks.py

The files in wrong_states/ were read from real Galaxy histories, each made by importing a sheet with one
mistake (make_sheets.py --broken). The rest are small changes to the good history.
"""

import copy
import json
import unittest
from pathlib import Path

import checks

HERE = Path(__file__).parent


def saved(path):
    """A saved history. These are from the first version of the page, which gave the collection another name."""
    return json.loads(path.read_text().replace("Phage libraries by isolate", checks.GROUPED))


GOOD = saved(checks.REPO / "runs/workbook-import/2026-12-26-explore-1/state.json")


def failures(state, *stages):
    return {r["check"] for r in checks.run_checks(state, stages).failed}


def regrouped(state):
    """The answer to the final task, made from the good history."""
    state = copy.deepcopy(state)
    task = copy.deepcopy(next(c for c in state["collections"] if c["name"] == checks.GROUPED))
    task.update(name="By site", number=500)
    for element in task["elements"]:
        element["path"][0] = checks.LIBRARIES[element["path"][1]][1]
    state["collections"].append(task)
    return state


class RealHistories(unittest.TestCase):
    def wrong(self, name, stage="grouped"):
        return failures(saved(HERE / f"wrong_states/{name}.json"), stage)

    def test_good_history_passes(self):
        self.assertEqual(failures(GOOD, "grouped", "quality"), set())

    def test_swapped_pair(self):
        self.assertEqual(self.wrong("reads_swapped"), {"all libraries: every file is in its place"})

    def test_wrong_datatype(self):
        self.assertEqual(self.wrong("wrong_type"), {"all libraries: datatype"})

    def test_rows_lost_at_a_blank_row(self):
        self.assertIn("all libraries: groups", self.wrong("blank_row"))
        self.assertIn("all libraries: files", self.wrong("blank_row"))

    def test_library_outside_phage(self):
        self.assertIn("all libraries: groups", self.wrong("library_before_phage"))

    def test_reverse_reads_missing(self):
        self.assertIn("all libraries: structure", self.wrong("reverse_not_renamed"))

    def test_not_flattened(self):
        self.assertEqual(self.wrong("not_flattened", "quality"), {"FastQC: names", "MultiQC: samples"})


class ChangedHistories(unittest.TestCase):
    def raw(self, state):
        return next(c for c in state["collections"] if c["name"].endswith("RawData"))["elements"]

    def test_empty_history(self):
        empty = {"collections": [], "datasets": []}
        for stage in checks.CHECKS:
            self.assertTrue(failures(empty, stage), stage)

    def test_failed_file(self):
        state = copy.deepcopy(GOOD)
        next(c for c in state["collections"] if c["name"] == checks.GROUPED)["elements"][0]["state"] = "error"
        self.assertEqual(failures(state, "grouped"), {"all libraries: all files are ok"})

    def test_mixture_swapped_with_a_clean_library(self):
        state = copy.deepcopy(GOOD)
        by_name = {e["path"][0]: e["content"] for e in self.raw(state)}
        mixed, clean = by_name["CKB-S2_6-LMG_forward"], by_name["RYC_VC-L_forward"]
        mixed["gc_counts"], clean["gc_counts"] = clean["gc_counts"], mixed["gc_counts"]
        failed = failures(state, "quality")
        self.assertIn("GC: both 6-LMG files have a second hump", failed)
        self.assertIn("GC: no other file has one", failed)

    def test_reads_missing(self):
        state = copy.deepcopy(GOOD)
        self.raw(state)[0]["content"]["reads"] -= 1
        self.assertEqual(failures(state, "quality"), {"FastQC: reads in each file"})

    def test_other_tool_version(self):
        state = copy.deepcopy(GOOD)
        self.raw(state)[0]["tool"] = "toolshed.g2.bx.psu.edu/repos/devteam/fastqc/fastqc/0.73+galaxy0"
        self.assertEqual(failures(state, "quality"), {"FastQC: version"})

    def test_newer_result_that_failed(self):
        """An older good result doesn't make up for it."""
        state = copy.deepcopy(GOOD)
        again = copy.deepcopy(next(c for c in state["collections"] if c["name"].endswith("RawData")))
        again["number"] = 900
        again["elements"][3]["state"] = "error"
        del again["elements"][3]["content"]
        state["collections"].append(again)
        self.assertIn("FastQC: RawData is ok", failures(state, "quality"))
        again["elements"] = []
        self.assertIn("FastQC: RawData is ok", failures(state, "quality"))

    def test_newer_multiqc_that_failed(self):
        state = copy.deepcopy(GOOD)
        for d in [d for d in state["datasets"] if "/multiqc/" in d["tool"]]:
            worse = {**d, "number": d["number"] + 500, "state": "error"}
            worse.pop("content", None)
            state["datasets"].append(worse)
        self.assertEqual(failures(state, "quality"), {"MultiQC: Webpage is ok", "MultiQC: Stats is ok"})

    def test_report_missing(self):
        state = copy.deepcopy(GOOD)
        state["datasets"] = [d for d in state["datasets"] if d["ext"] != "html"]
        self.assertEqual(failures(state, "quality"), {"MultiQC: Webpage exists", "MultiQC: Webpage is ok"})

    def test_report_on_an_older_result(self):
        """FastQC ran again, and nobody ran MultiQC on the new result."""
        state = copy.deepcopy(GOOD)
        for c in [c for c in state["collections"] if c["name"].startswith("FastQC")]:
            state["collections"].append({**copy.deepcopy(c), "number": c["number"] + 500})
        self.assertEqual(failures(state, "quality"), {"MultiQC: made from the newest FastQC RawData"})

    def test_final_task(self):
        self.assertTrue(failures(GOOD, "task"))
        done = regrouped(GOOD)
        self.assertEqual(failures(done, "task"), set())
        done["collections"][-1]["elements"] = done["collections"][-1]["elements"][2:]
        self.assertIn("final task: groups", failures(done, "task"))


class Humps(unittest.TestCase):
    def second(self, shape):
        return checks.second_hump([shape(i) for i in range(101)], 58, 68)

    def assertOne(self, shape):
        found = self.second(shape)
        self.assertFalse(checks.is_clear(found), found)

    @staticmethod
    def bell(i, middle, height, width=4):
        return height * 2.718281828 ** (-((i - middle) / width) ** 2 / 2)

    def test_single_hump(self):
        """The first version of the check took this one for two: its valley came after its peak."""
        self.assertOne(lambda i: max(0, 16 - abs(i - 46)))
        self.assertOne(lambda i: self.bell(i, 46, 1000))
        self.assertOne(lambda i: self.bell(i, 46, 1000, 10))

    def test_shoulder(self):
        self.assertOne(lambda i: self.bell(i, 46, 1000) + 150 * (46 < i <= 64) + 2 * max(0, 75 - i))
        self.assertOne(lambda i: self.bell(i, 46, 1000, 5) + self.bell(i, 58, 200, 5))

    def test_long_tail(self):
        self.assertOne(lambda i: self.bell(i, 46, 1000) if i <= 46 else 1000 * 0.9 ** (i - 46))
        self.assertOne(lambda i: self.bell(i, 46, 1000) + 60 * (i > 46))

    def test_rise_that_never_falls(self):
        self.assertOne(lambda i: self.bell(i, 46, 1000) + 20 * max(0, i - 55))

    def test_two_humps(self):
        found = self.second(lambda i: self.bell(i, 46, 1000) + self.bell(i, 63, 180))
        self.assertTrue(checks.is_clear(found), found)
        self.assertAlmostEqual(found["at"], 63, delta=1)

    def test_noise_does_not_hide_a_hump(self):
        """A speck with a steep rise stands beside a real hump."""
        found = self.second(lambda i: self.bell(i, 46, 1000) + self.bell(i, 61, 180, 1.5) + 3 * (i == 68))
        self.assertTrue(checks.is_clear(found), found)


if __name__ == "__main__":
    unittest.main()
