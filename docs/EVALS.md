# Testing guides, readers and reviewers

`planning/EVALS_PLAN.md` gives the reasons. This page says what exists and how to run it.

| Question | How | Where |
|---|---|---|
| Is Galaxy in the right state after the steps? | `scripts/galaxy/capture.py` saves it, and a script checks it | `evals/<slug>/checks.py` |
| Is the printed page enough? | A fresh agent follows it: `skills/literal-run` | `runs/<slug>/<date>-literal-<n>/` |
| Does the guide's workflow give the right result? | Planemo runs its test: `pnpm test:workflow` | `evals/<slug>/*-tests.yml` |
| Does Galaxy still behave the same? | A script repeats the steps: `skills/replay-and-screenshots` | `replays/<slug>/`, `runs/<slug>/<date>-replay-<n>/` |
| Do reviewers notice mistakes? | Planted mistakes: `skills/test-a-reviewer` | `evals/<slug>/faults.yml`, `reviewers.md` |
| Can scientists learn from it? | Watch people use it. Nobody has done this yet | |

Nothing in `evals/` is linked from the site, and a literal reader or a reviewer under test must never see it.

## Capture first, then check

Save what the exploratory run left in Galaxy before you write a checker:

```sh
python3 scripts/galaxy/capture.py --account <account file> --save runs/<slug>/<run>/state.json --text "DESeq2 result*"
```

It needs no knowledge of the guide. It saves every history in the account, with the links between the parts:

- **histories**: each dataset with its state, type, size and address, also hidden, deleted and failed ones. Each collection with its names, and for a **sample sheet** the columns and the values of each sample.
- **jobs**: the tool, every setting, which files went in and which came out, and which collection was chosen.
- **invocations**: the workflow, its inputs and settings, the jobs and outputs of each step, and what the report shows.
- **workflows**: steps, connections, settings and report template, for each version that ran. **saved_workflows** has those in the account as they are now.
- **pages**: the text of each notebook, and which datasets and invocations it shows.

`--text` also saves the text of datasets with that name. Pictures aren't saved, only their type and size. Then write `checks.py` so that it reads this file (`--state`). `find`, `shown` and `made_by` in `capture.py` follow the links. `tests/galaxy/test_capture.py` has examples: does the condition of each sample reach the right job, and does the second report show the second run? A checker has two uses: `--account <file> --save <file>` reads Galaxy, saves the state and checks it, and `--state <file>` checks a saved state. End with `Checks.report()` from `scripts/galaxy/state.py`, because `pnpm grade` gets the results from there. The workbook guide is older and uses `scripts/galaxy/state.py`, which is enough for a guide with one history and no workflow.

### What makes a checker worth having

- **Find the thing first, then ask whether it worked.** Take the newest job or result of the tool, whatever its state. A checker that looks only among the green ones passes when a newer result failed or when the report is missing. Ours did.
- **Try the nearest wrong shape.** Test each numeric check on the closest thing that should fail, not on something absurd. Our test for a second peak accepted one broad peak, a shoulder and a long tail, because its valley could come after the peak.
- **Follow the links.** A right number in the wrong place is wrong. Check that the report was made from the files that the reader made, with the settings from the page, in the right history.
- **Check everything the page asks for**, also the final task.
- **Break it on purpose.** Swap two names, turn the comparison round, remove a result, point the report at the older run. Each must fail the check that is about it.

## Workflow tests

A guide that uses a workflow needs a test for it, also when the workflow comes from somewhere else, such as the IWC. Write it in [Planemo's format](https://planemo.readthedocs.io/en/latest/test_format.html), or copy the one from the workflow's own repository, and name it under `workflows` in `depends.yml`:

```yaml
- doc: Four samples, two conditions
  job:                                  # every input that the workflow asks for
    Samples: {class: Collection, collection_type: list, elements: [...]}
  outputs:
    Significant genes:
      asserts:
        has_line: {line: "YAL001C\t2.1\tup"}
```

```sh
pnpm test:workflow <slug>     # needs Galaxy with the guide's tools
```

This runs Planemo on exactly the workflow in `depends.yml` and writes `<test>.result.json` beside the test. `pnpm validate` refuses a test file that is empty, gives no inputs or asserts nothing. It also wants a passing result for this workflow, this test, and a Galaxy that readers have.

Assert what the guide says, such as the direction of a change and not only that a table exists. Try the test once with a wrong input, such as two swapped labels, and see it fail.

Two limits of Planemo 0.75.48:

- **It can't expect a failure.** A workflow run with a failed job is an error, whatever the test says. To check that a mistake stops with a helpful message, run the workflow through the API. `evals/sample-sheet-rnaseq/wrong_inputs.py` does this.
- **A sample sheet arrives without its column names.** Write the values in the order of the workflow's columns: `{class: Collection, collection_type: sample_sheet, rows: {SRR5085167: [wt, 1]}, elements: [...]}`. The tool *Sample sheet to tabular* then writes no header line, also with **Include column headers** on. In the run form the names are there.

**Ask only for tool versions that a public server has**, also inside a subworkflow. If the exact version is missing, the run form shows a warning instead of the inputs (seen on 26.2). `https://<server>/api/tools/<tool ID>/<version>` answers with another version when the one you ask for isn't there, so compare the version in the answer. A workflow at its newest commit may also need a newer Galaxy, and only the commit messages say so. Read the last few before you pin one.

`planemo workflow_lint <file>.ga` checks a workflow without a server, but asks the Tool Shed about every tool. It has no option to leave that out, and seems to hang while the Tool Shed doesn't answer. Lint isn't proof that Galaxy takes the file: it accepted step IDs that Galaxy refused (they must be UUIDs of version 4). Import the workflow once before you rely on it.

## Planted mistakes

`evals/<slug>/faults.yml` lists changes to the page's text:

```yaml
- id: swapped-reads           # short and unique
  kind: swap                  # omission, wrong-value, wrong-label, swap, overclaim or inaccessible
  reviewer: galaxy            # who should notice: science, galaxy, teaching, accessibility or literal
  find: Rename **Reverse reads** to `R2`.
  replace: Rename **Reverse reads** to `R1`.
  why: Both files would become forward reads, and Galaxy says nothing.
```

`find` must appear exactly once in `index.md`. Two mistakes may not change the same words. For an omission, `replace` is `""`.

```sh
pnpm plant workbook-import                       # all of them
pnpm plant workbook-import swapped-reads,no-warning
```

The faulty copy goes to `.cache/planted/<slug>/`, with no list of what was changed. To see it as a page, build it with the command that `pnpm plant` prints.

Changes to steps can make `pnpm validate` fail on the copy, because `steps.yml` still holds the right text. A reviewer under test shouldn't run it. The copy has no `runs` in `steps.yml`, because the right settings would give a planted one away.

## What the numbers mean

Ten mistakes and one reviewer give a rough idea. If a reviewer caught 7 of 10, its true rate could be anywhere from about 35% to 93%. Use the numbers to compare skills on the same mistakes, and to decide whether a review means anything. Don't quote them as precise.
