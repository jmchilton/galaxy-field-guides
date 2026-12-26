# Testing guides, readers and reviewers

`planning/EVALS_PLAN.md` gives the reasons. This page says what exists and how to run it.

| Question | How | Where |
|---|---|---|
| Is Galaxy in the right state after the steps? | A script reads it through the API | `evals/<slug>/checks.py` |
| Is the printed page enough? | A fresh agent follows it: `skills/literal-run` | `runs/<slug>/<date>-literal-<n>/` |
| Does Galaxy still behave the same? | A script repeats the steps: `skills/replay-and-screenshots` | `replays/<slug>/`, `runs/<slug>/<date>-replay-<n>/` |
| Do reviewers notice mistakes? | Planted mistakes: `skills/test-a-reviewer` | `evals/<slug>/faults.yml`, `reviewers.md` |
| Can scientists learn from it? | Watch people use it. Nobody has done this yet | |

Nothing in `evals/` is linked from the site, and a literal reader or a reviewer under test must never see it.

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

`find` must appear exactly once in `index.md`. For an omission, `replace` is `""`.

```sh
pnpm plant workbook-import                       # all of them
pnpm plant workbook-import swapped-reads,no-warning
```

The faulty copy goes to `.cache/planted/<slug>/`, with no list of what was changed. To see it as a page, build it with the command that `pnpm plant` prints.

Changes to steps can make `pnpm validate` fail on the copy, because `steps.yml` still holds the right text. A reviewer under test shouldn't run it.

## What the numbers mean

Ten mistakes and one reviewer give a rough idea. If a reviewer caught 7 of 10, its true rate could be anywhere from about 35% to 93%. Use the numbers to compare skills on the same mistakes, and to decide whether a review means anything. Don't quote them as precise.
