#!/usr/bin/env python3
"""Do the state checks notice wrong histories? Needs only Python, and no Galaxy.

    python3 evals/notebook-to-workflow/test_checks.py

The files in wrong_states/ were read from real Galaxy accounts, after following the guide in the interface with one
mistake. counts_default and luminal_again are further runs in the account of the good state. no_heatmap stops at the
report template. The rest are small changes to the good state, for mistakes that are hard to make by hand.
"""

import copy
import json
import unittest
from pathlib import Path

import checks

HERE = Path(__file__).parent
RUNS = checks.REPO / "runs/notebook-to-workflow"
GOOD = json.loads((RUNS / "2026-12-26-explore-1/state.json").read_text())
FINISHED = json.loads((RUNS / "2026-12-27-replay-10/state.json").read_text())  # with the final task


# What the exploratory run did. It has no final task
DONE = [stage for stage in checks.STAGES if stage != "final"]


def failures(state, *stages):
    return {r["check"] for r in checks.run_checks(state, stages or DONE).failed}


class RealHistories(unittest.TestCase):
    """Each must fail the check about its mistake. None has a write-up, so that stage is left out."""

    def wrong(self, name):
        return failures(json.loads((HERE / f"wrong_states/{name}.json").read_text()), "analysis", "notebook", "workflow", "run")

    def test_good_state_passes(self):
        self.assertEqual(failures(GOOD), set())

    def test_both_inputs_left_as_the_form_fills_them(self):
        self.assertEqual(self.wrong("counts_default"), {
            "run: input Normalised counts", "run: the heatmap was made from the expression values",
            "run: columns of the heatmap", "run: values of the heatmap"})

    def test_luminal_table_again(self):
        self.assertEqual(self.wrong("luminal_again"), {
            "run: input Differential expression table", "run: the results start from the basal table",
            "run: genes in each direction", "run: the 20 genes, in order", "run: values of the heatmap"})

    def test_luminal_text_left_in_the_report(self):
        # The report of the run may say it, because the guide lets readers find it there. The template may not
        self.assertEqual(self.wrong("stale_text"), {"report template: has no luminal finding"})

    def test_sorted_by_the_wrong_kind_of_number(self):
        self.assertEqual(self.wrong("numerical_sort"), {
            "analysis: the 20 genes, in order", "analysis: values of the heatmap", "run: the 20 genes, in order", "run: values of the heatmap"})

    def test_clustering_left_on(self):
        self.assertEqual(self.wrong("clustering"), {"analysis: samples stay in the order of the file", "run: samples stay in the order of the file"})

    def test_direction_turned_round(self):
        self.assertEqual(self.wrong("wrong_direction"), {"analysis: genes in each direction", "run: genes in each direction"})

    def test_heatmap_as_pdf(self):
        self.assertLessEqual({"analysis: the heatmap is a PNG", "run: the heatmap is a PNG"}, self.wrong("pdf"))

    def test_heatmap_not_in_the_notebook(self):
        self.assertLessEqual({"notebook: shows two tables and the heatmap", "workflow: tools", "workflow: inputs", "report template: shows the three results by name"},
                             self.wrong("no_heatmap"))


class ChangedStates(unittest.TestCase):
    def setUp(self):
        self.state = copy.deepcopy(GOOD)
        self.analysis = checks.analysis_history(self.state)
        self.key, self.run = checks.newest_run(self.state)
        self.notebook = next(p for p in self.state["pages"] if not p["invocation"])
        self.writeup = next(p for p in self.state["pages"] if p["invocation"])
        self.workflow = self.state["saved_workflows"][0]

    def named(self, name):
        return checks.newest(self.analysis["datasets"], name)

    def test_empty_account(self):
        empty = {"histories": [], "jobs": {}, "invocations": {}, "workflows": {}, "saved_workflows": [], "pages": []}
        for stage in checks.STAGES:
            self.assertTrue(failures(empty, stage), stage)

    def test_newer_result_failed(self):
        self.analysis["datasets"].append({**self.named(checks.HEATMAP), "id": "new", "number": 99, "state": "error"})
        self.assertIn("analysis: Heatmap of top genes is ok", failures(self.state, "analysis"))

    def test_deleted_result(self):
        self.named(checks.TOP)["deleted"] = True
        self.assertIn("analysis: Top 20 genes is ok", failures(self.state, "analysis"))

    def test_notebook_shows_an_older_heatmap(self):
        older = {**self.named(checks.HEATMAP), "id": "old", "number": 0}
        self.analysis["datasets"].append(older)
        next(x for x in self.notebook["shows"] if x["directive"].endswith("image"))["arguments"]["history_dataset_id"] = "old"
        self.assertEqual(failures(self.state, "notebook"), {"notebook: each is the newest result of that name"})

    def test_two_samples_swapped_in_the_heatmap(self):
        matrix = checks.source(self.state, self.named(checks.HEATMAP), "input1")
        rows = [line.split("\t") for line in matrix["text"].splitlines()]
        for row in rows[1:]:  # the values change places under the same headers
            row[3], row[5] = row[5], row[3]
        matrix["text"] = "\n".join(map("\t".join, rows))
        self.assertEqual(failures(self.state, "analysis"), {"analysis: values of the heatmap"})

    def test_replicates_swapped_in_the_heatmap(self):
        # The nearest wrong shape: the two mice of one group are alike
        matrix = checks.source(self.state, self.named(checks.HEATMAP), "input1")
        rows = [line.split("\t") for line in matrix["text"].splitlines()]
        for row in rows[1:]:
            row[1], row[2] = row[2], row[1]
        matrix["text"] = "\n".join(map("\t".join, rows))
        self.assertEqual(failures(self.state, "analysis"), {"analysis: values of the heatmap"})

    def test_step_without_a_connection(self):
        step = next(s for s in self.workflow["steps"] if s["tool"] == "join1")
        del step["connections"]["input2"]
        self.assertEqual(failures(self.state, "workflow"), {"workflow: every step is connected"})

    def test_template_points_at_a_dataset(self):
        self.workflow["report"]["shows"][0]["arguments"] = {"history_dataset_id": self.named(checks.DIRECTION)["id"]}
        self.assertIn("report template: has no fixed dataset", failures(self.state, "workflow"))

    def test_edited_after_the_run(self):
        # The guide's own order: run it, see the old sentences, then correct the workflow
        self.workflow["uuid"] = "another"
        self.assertEqual(failures(self.state, "workflow"), set())

    def test_second_extraction_that_never_ran(self):
        self.state["saved_workflows"].append({**copy.deepcopy(self.workflow), "uuid": "another", "steps": []})
        self.assertEqual(failures(self.state, "workflow"), set())

    def test_report_of_another_run(self):
        for x in self.run["report"]["shows"]:
            x["arguments"]["invocation_id"] = "older"
        self.assertEqual(failures(self.state, "run"), {"run: the report shows the three results of this run"})

    def test_job_failed(self):
        self.state["jobs"][self.run["steps"][-1]["jobs"][0]]["state"] = "error"
        self.assertEqual(failures(self.state, "run"), {"run: jobs"})

    def test_newer_run_is_the_one_that_counts(self):
        self.state["invocations"]["newer"] = {**copy.deepcopy(self.run), "created": "2999", "inputs": []}
        self.assertIn("run: input Normalised counts", failures(self.state, "run"))

    def test_run_in_the_same_history(self):
        self.run["history"] = self.analysis["id"]
        self.assertEqual(failures(self.state, "run"), {"run: its results are in a history of their own"})

    def test_writeup_with_the_luminal_number(self):
        head = self.writeup["markdown"].rsplit("## ", 1)[0]
        self.writeup["markdown"] = head + "## Interpretation\n\n941 genes are higher in lactation."
        self.assertEqual(failures(self.state, "writeup"), {"write-up: gives a basal number", "write-up: luminal numbers are called luminal"})

    def test_old_sentences_never_replaced(self):
        old = "In this table 941 of 1,610 genes are higher in lactation. Csn1s2b changes most clearly of them all."
        self.run["report"]["markdown"] += f"\n\n## What I found\n\n{old}"
        self.writeup["markdown"] += f"\n\n## What I found\n\n115 genes are higher. {old}"
        self.assertEqual(failures(self.state, "writeup"), {"write-up: the old sentences are gone", "write-up: luminal numbers are called luminal"})

    def test_comparison_may_name_luminal_numbers(self):
        self.writeup["markdown"] += " In luminal cells it was 941."
        self.assertEqual(failures(self.state, "writeup"), set())

    def test_says_that_basal_cells_change_less(self):
        self.writeup["markdown"] += " So basal cells change much less."
        self.assertEqual(failures(self.state, "writeup"), {"write-up: doesn't say that basal cells change less"})

    def test_says_that_the_numbers_dont_show_it(self):
        self.writeup["markdown"] += " This doesn't show that basal cells change less."
        self.assertEqual(failures(self.state, "writeup"), set())


class FinalTask(unittest.TestCase):
    def setUp(self):
        self.state = copy.deepcopy(FINISHED)
        self.key, self.run = checks.newest_run(self.state, checks.CHANGE)
        self.top = checks.find(self.state, self.run["outputs"][checks.TOP])
        self.matrix = checks.source(self.state, checks.find(self.state, self.run["outputs"][checks.HEATMAP]), "input1")
        self.page = next(p for p in self.state["pages"] if p["invocation"] == self.key)

    def fill(self, genes):
        head = self.top["text"].splitlines()[0]
        self.top["text"] = "\n".join([head, *(f"1\t{gene}" for gene in genes)])
        head = self.matrix["text"].splitlines()[0]
        self.matrix["text"] = "\n".join([head, *("\t".join([gene, *map(str, row)]) for gene, row in genes.items())])

    def test_good(self):
        self.assertEqual(failures(self.state, *checks.STAGES), set())

    def test_not_done(self):
        self.assertIn("final: a workflow that sorts by the change was run", failures(GOOD, "final"))

    def test_still_by_p_value(self):
        self.fill(checks.EXPECTED["basal"]["heatmap"])
        self.assertEqual(failures(self.state, "final"), {"final: the 20 genes, in order", "final: values of the heatmap"})

    def test_says_smallest_p_values(self):
        self.page["markdown"] = "The table shows the 20 genes with the smallest P values.\n\n" + self.page["markdown"]
        self.assertEqual(failures(self.state, "final"), {"final report: doesn't say that the genes have the smallest P values"})


class Files(unittest.TestCase):
    def test_nothing_private(self):
        for file in [*RUNS.glob("*/state.json"), *HERE.glob("wrong_states/*.json")]:
            for word in ("@", "/home/", "api_key", "username"):
                self.assertNotIn(word, file.read_text(), file.name)


if __name__ == "__main__":
    unittest.main()
