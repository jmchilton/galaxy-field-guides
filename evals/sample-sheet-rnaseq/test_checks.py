#!/usr/bin/env python3
"""Do the state checks notice wrong histories? Needs only Python, and no Galaxy.

    python3 evals/sample-sheet-rnaseq/test_checks.py

The gene lists and reads are real: runs/sample-sheet-rnaseq/2026-12-27-explore-1/mistakes.json has one run for each
mistake. The states around them are built here, in the form that scripts/galaxy/capture.py saves. The table "Sample
check" is built too, because those runs used a version of the workflow without it. No test here shows that Galaxy
saves a state in this form. That needs the state of a replay.
"""

import copy
import json
import unittest

import checks

SEEN = json.loads((checks.REPO / "runs/sample-sheet-rnaseq/2026-12-27-explore-1/mistakes.json").read_text())["right_run_and_other_mistakes"]
NAMES = list(checks.SAMPLES)
RIGHT = [(name, name, condition, replicate) for (name, condition), replicate in zip(checks.SAMPLES.items(), (1, 2, 1, 2))]  # name, file, condition, replicate
WORDS = {"wt": "normal", "mut": "no_chd1"}
COLLEAGUE = [(f"culture_{n}", file, WORDS[checks.SAMPLES[file]], r) for n, (file, r) in enumerate(zip([NAMES[i] for i in (3, 0, 2, 1)], (1, 1, 2, 2)), 1)]


def with_files(rows, files):
    return [(name, file, *rest) for (name, _, *rest), file in zip(rows, files)]


def with_conditions(rows, conditions):
    return [(name, file, condition, r) for (name, file, _, r), condition in zip(rows, conditions)]


# The files behind the names in the runs whose names and files differ
RUNS_FILES = {name: RIGHT for name in SEEN} | {"one file twice": with_files(RIGHT, [NAMES[0], NAMES[0], *NAMES[2:]]), "two files swapped": with_files(RIGHT, [NAMES[i] for i in (0, 2, 1, 3)])}


class State:
    """An account in which every run of the workflow finished."""

    def __init__(self):
        gtf = {"id": "gtf", "number": 1, "name": checks.ANNOTATION, "state": "ok", "ext": "gtf", "deleted": False, "source": self.link(checks.GTF)}
        self.data = {"histories": [{"id": "h", "name": "CHD1 RNA-seq", "datasets": [gtf], "collections": []}], "jobs": {}, "invocations": {},
                     "workflows": {"w": {"name": f"{checks.WORKFLOW} (imported from uploaded file)"}, "inner": {"name": "The analysis inside it"}}}  # fmt: skip

    @staticmethod
    def link(file):
        return f"https://zenodo.org/records/14056162/files/{file}"

    def dataset(self, **more):
        items = self.data["histories"][0]["datasets"]
        items.append({"id": f"d{len(items)}", "number": len(items) + 1, "state": "ok", "ext": "tabular", "deleted": False, "source": None, **more})
        return {"src": "hda", "id": items[-1]["id"]}

    def run(self, rows, seen, reference="wt", skipped=0):
        """One run: a sheet, and the results that `seen` had."""
        number = len(self.data["histories"][0]["collections"])
        key = f"i{number}"
        sheet = {"id": f"s{key}", "number": 100 + number, "name": checks.SHEET, "type": "sample_sheet", "deleted": False,
                 "rows": {name: [condition, replicate] for name, _, condition, replicate in rows},
                 "elements": [{"path": [name], "dataset": self.dataset(name=name, source=self.link(f"{file}.tabular"))["id"]} for name, file, *_ in rows]}  # fmt: skip
        self.data["histories"][0]["collections"].append(sheet)
        columns = SEEN[seen]["normalized_columns"][1:]
        reads = dict(zip(columns, map(float, next(row for row in SEEN[seen]["normalized"] if row[0] == checks.CHD1)[1:])))
        by_file = {file: reads[name] for name, file, *_ in RUNS_FILES[seen]}
        table = [["sample", "Condition", f"normalized reads of {checks.CHD1}", "same numbers as"]]
        for name, file, condition, _ in rows:
            value = by_file[file]
            twins = [other for other, same, *_ in rows if same == file and other != name]
            table.append([name, condition, f"{value:.1f}" if value else "0", ", ".join(twins) or "no other sample"])
        genes = [["GeneID", "Base mean", "log2(FC)"], *([row[0], "", row[2]] for row in SEEN[seen]["significant"])]
        text = lambda lines: "\n".join("\t".join(line) for line in lines) + "\n"  # noqa: E731
        jobs = [self.job("ok")], [self.job("ok"), *(self.job("skipped") for _ in range(skipped))]
        self.data["invocations"][f"{key}-inner"] = {"workflow": "inner", "created": key, "inputs": [], "parameters": {}, "outputs": {}, "report": {}, "steps": [{"jobs": jobs[1]}]}
        self.data["invocations"][key] = run = {
            "workflow": "w", "created": key,
            "inputs": [{"label": "Sample sheet of count tables", "src": "hdca", "id": sheet["id"]}, {"label": "Gene annotation", "src": "hda", "id": "gtf"}],
            "parameters": {"DESeq2 design formula": "~ Condition", "Reference level": reference, "Gene to check the samples with": checks.CHD1,
                           "Adjusted p-value threshold": 0.1, "log2 fold change threshold": 0.5, "Count tables have header": True},
            "outputs": {checks.CHECK: self.dataset(name=checks.CHECK, text=text(table)), checks.LIST: self.dataset(name=checks.LIST, text=text(genes))},
            "steps": [{"jobs": jobs[0]}, {"jobs": [], "invocation": f"{key}-inner"}],
            "report": {"shows": [{"directive": "history_dataset_as_table", "arguments": {"output": name}} for name in (checks.CHECK, checks.LIST)]},
        }  # fmt: skip
        return run

    def job(self, state):
        key = f"j{len(self.data['jobs'])}"
        self.data["jobs"][key] = {"state": state}
        return key

    def failures(self, *stages):
        return {r["check"] for r in checks.run_checks(self.data, stages or checks.STAGES).failed}


def finished():
    state = State()
    state.run(RIGHT, "Trial run1")
    state.run(COLLEAGUE, "Trial run1", "normal")
    return state


class RealMistakes(unittest.TestCase):
    """Each mistake that Galaxy accepts, with the results it really gave."""

    def wrong(self, rows, seen, **more):
        state = State()
        state.run(rows, seen, **more)
        return state.failures("sheet", "run")

    def test_right_run(self):
        self.assertEqual(self.wrong(RIGHT, "Trial run1"), set())

    def test_one_file_twice(self):
        found = self.wrong(with_files(RIGHT, [NAMES[0], NAMES[0], *NAMES[2:]]), "one file twice")
        self.assertEqual(found, {"sheet: each name has its own file", "sheet: conditions", "run: each file is there once", "run: no two samples are the same",
                                 "run: its normalized reads", "run: genes on the list", "run: fold changes"})  # fmt: skip

    def test_two_labels_swapped(self):
        found = self.wrong(with_conditions(RIGHT, ["wt", "mut", "wt", "mut"]), "two labels swapped", skipped=2)
        self.assertLessEqual({"sheet: conditions", "run: files beside the wrong condition", "run: genes on the list"}, found)

    def test_two_files_swapped(self):
        found = self.wrong(with_files(RIGHT, [NAMES[i] for i in (0, 2, 1, 3)]), "two files swapped", skipped=2)
        self.assertLessEqual({"sheet: each name has its own file", "run: files beside the wrong condition", "run: genes on the list"}, found)

    def test_one_label_wrong(self):
        found = self.wrong(with_conditions(RIGHT, ["wt", "mut", "mut", "mut"]), "one label wrong", skipped=2)
        self.assertLessEqual({"sheet: conditions", "run: files beside the wrong condition", "run: genes on the list"}, found)

    def test_all_labels_swapped(self):
        # The nearest wrong run: the right genes and the right reads, with every sign turned
        found = self.wrong(with_conditions(RIGHT, ["mut", "mut", "wt", "wt"]), "all labels swapped")
        self.assertEqual(found, {"sheet: conditions", "run: files beside the wrong condition", "run: fold changes"})


class ChangedStates(unittest.TestCase):
    def setUp(self):
        self.state = finished()
        self.first = self.state.data["invocations"]["i0"]

    def test_everything_done(self):
        self.assertEqual(self.state.failures(), set())

    def test_empty_account(self):
        empty = State()
        empty.data["histories"] = []
        for stage in checks.STAGES:
            self.assertTrue(empty.failures(stage), stage)

    def test_task_not_done(self):
        del self.state.data["invocations"]["i1"]
        self.assertIn("final: the workflow was run", self.state.failures("final"))

    def test_wrong_reference(self):
        state = State()
        state.run(RIGHT, "reference is the mutant", "mut")
        self.assertEqual(state.failures("run"), {"run: reference", "run: fold changes"})

    def test_no_gene_for_the_check(self):
        self.first["parameters"]["Gene to check the samples with"] = "none"
        self.assertEqual(self.state.failures("run"), {"run: gene to check the samples with"})

    def test_other_thresholds(self):
        self.first["parameters"]["Adjusted p-value threshold"] = 0.05
        self.assertEqual(self.state.failures("run"), {"run: thresholds"})

    def test_thresholds_typed_in_the_form(self):
        self.first["parameters"].update({"Adjusted p-value threshold": "0.1", "log2 fold change threshold": "0.50"})
        self.assertEqual(self.state.failures("run"), set())
        self.first["parameters"]["log2 fold change threshold"] = "5"
        self.assertEqual(self.state.failures("run"), {"run: thresholds"})

    def test_a_job_failed_in_the_analysis(self):
        self.state.data["jobs"][self.state.data["invocations"]["i0-inner"]["steps"][0]["jobs"][0]]["state"] = "error"
        self.assertEqual(self.state.failures("run"), {"run: all jobs finished"})

    def test_genes_before_the_check(self):
        self.first["report"]["shows"].reverse()
        self.assertEqual(self.state.failures("run"), {"run: the report shows the check before the genes"})

    def test_corrected_after_a_mistake(self):
        # The page's recovery: a wrong run first, then the right one
        state = State()
        state.run(with_conditions(RIGHT, ["wt", "mut", "wt", "mut"]), "two labels swapped", skipped=2)
        state.run(RIGHT, "Trial run1")
        self.assertEqual(state.failures("sheet", "run"), set())


class FailedDownload(unittest.TestCase):
    """If one link fails, Galaxy keeps a red sheet without files (2026-12-27-explore-7)."""

    def setUp(self):
        self.state = finished()
        self.sheets = self.state.data["histories"][0]["collections"]

    def test_the_red_sheet_alone(self):
        self.sheets[:] = [{**self.sheets[0], "elements": [], "rows": {}}]
        self.assertIn("sheet: it exists", self.state.failures("sheet"))

    def test_made_again(self):
        self.sheets.insert(0, {**self.sheets[0], "id": "red", "number": 2, "elements": [], "rows": {}})
        self.assertEqual(self.state.failures(), set())


class FinalTask(unittest.TestCase):
    def colleague(self, rows, seen, reference="normal"):
        state = State()
        state.run(rows, seen, reference)
        return state.failures("final")

    def test_sheet_left_as_it_was(self):
        twice = with_files(COLLEAGUE, [NAMES[i] for i in (3, 0, 2, 0)])
        self.assertLessEqual({"final: each file is there once", "final: no two samples are the same", "final: genes that are higher without CHD1"},
                             self.colleague(twice, "one file twice"))

    def test_either_control_may_be_corrected(self):
        self.assertEqual(self.colleague(with_files(COLLEAGUE, [NAMES[i] for i in (3, 1, 2, 0)]), "Trial run1"), set())

    def test_compared_the_other_way_round(self):
        self.assertEqual(self.colleague(COLLEAGUE, "reference is the mutant", "no_chd1"),
                         {"final: fold changes", "final: reference", "final: genes that are higher without CHD1"})

    def test_steps_of_the_guide_repeated(self):
        # Doing section 3 again with the archive's names isn't the task
        state = State()
        state.run(RIGHT, "Trial run1")
        self.assertIn("final: the workflow was run", state.failures("final"))

    def test_reference_copied_from_section_4(self):
        self.assertIn("final: reference", self.colleague(COLLEAGUE, "Trial run1", "wt"))

    def test_checks_leave_the_state_alone(self):
        state = finished()
        before = copy.deepcopy(state.data)
        state.failures()
        self.assertEqual(state.data, before)


if __name__ == "__main__":
    unittest.main()
