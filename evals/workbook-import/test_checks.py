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
        self.assertIn("GC: both 6-LMG files have a second peak", failed)
        self.assertIn("GC: no RYC file has one", failed)

    def test_reads_missing(self):
        state = copy.deepcopy(GOOD)
        self.raw(state)[0]["content"]["reads"] -= 1
        self.assertEqual(failures(state, "quality"), {"FastQC: reads in each file"})

    def test_other_tool_version(self):
        state = copy.deepcopy(GOOD)
        self.raw(state)[0]["tool"] = "toolshed.g2.bx.psu.edu/repos/devteam/fastqc/fastqc/0.73+galaxy0"
        self.assertEqual(failures(state, "quality"), {"FastQC: version"})

    def test_final_task(self):
        self.assertTrue(failures(GOOD, "task"))
        done = regrouped(GOOD)
        self.assertEqual(failures(done, "task"), set())
        done["collections"][-1]["elements"] = done["collections"][-1]["elements"][2:]
        self.assertIn("final task: groups", failures(done, "task"))


if __name__ == "__main__":
    unittest.main()
