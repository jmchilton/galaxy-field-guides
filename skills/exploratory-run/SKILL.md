---
name: exploratory-run
description: Do a guide's analysis on a real Galaxy server before writing it, to find what really happens. Use when an outline is ready, or when a guide's steps must be worked out again.
---

# Exploratory run

The outline says what should happen. You find out what does. Everything the guide promises later comes from this run.

## Before you start

- Read `planning/guides/<slug>/OUTLINE.md`, `docs/GALAXY_SERVER.md` and the run record section of `docs/CONTENT.md`.
- Start the server and make a fresh account, as `docs/GALAXY_SERVER.md` describes. Use the released Galaxy version. Use a server with unreleased fixes only to look at a fix, and list it under `galaxy.patches`.
- Start the guide's files if they don't exist: `pnpm new <slug> <topic>`. Fill in the tools in `depends.yml` first, because the server installs from it.

## Do the analysis

- Work in your own browser at 1280 by 800 or larger, the way a reader would. `scripts/galaxy/browser.py` has helpers for scripts. You may look things up in the API or Galaxy's source, and must record that in `access`.
- At each step write down the exact label you clicked, what appeared, how long it took, and anything that surprised you.
- Try the likely mistakes on purpose. Copy the real message or describe the wrong result. Check that the recovery works.
- Look for results that are wrong with no message. These matter most. Finish the analysis with the mistake in it, because some only show at the end, and some never do.
- Compare the results with the values you calculated outside Galaxy. If they differ, find out why before going on.
- Test a button by clicking it as a person would. Galaxy's own tests sometimes go around a button that doesn't work.
- **Do the steps again with the keyboard only**: Tab, Shift+Tab, Enter, Space and the arrow keys. For each step write down whether you could reach every control, see where the focus was, and tell what was chosen. If a step needs a mouse, look for another way to the same result. Do this in the exploratory run, because the writer has to warn readers before they get stuck.
- Read the plots yourself. If the guide will say "a second peak", you must be able to see it.

## Save the evidence

In `runs/<slug>/<date>-explore-<n>/`:

- `run.yml`, with `kind: exploratory` and `page_commit: null`. If you ran a workflow, record its version and invocation under `workflows`. Start with `checks: []`, and let `pnpm grade` fill it in. If the guide depends on a workflow that doesn't exist yet, build and test it first (`docs/EVALS.md`, "Workflow tests")
- `state.json`: what the account holds in Galaxy, written by `scripts/galaxy/capture.py`. **Do this first**, before you write a checker or delete anything (`docs/EVALS.md`, "Capture first, then check")
- `findings.md`: what differs from the outline, the messages you saw, the timings, the steps that need a mouse, ideas for the text
- `labels.md`: every label you used, screen by screen and in the order on the screen, with the name an icon shows on hover, the words that found each tool, its version, and settings that start on a value the reader must change. The page and the replay may be written by an agent who has only the repository. `runs/notebook-to-workflow/2026-12-26-explore-1/labels.md` is an example
- small screenshots of anything a writer needs to see. Leave out Galaxy's dark top bar, because it shows the name of the account. Keep files over 1 MB out of Git and say where they are.

Save no passwords, API keys or account files.

## Then write the state checks

Write `evals/<slug>/checks.py` and `test_checks.py` while you remember what can go wrong. Write them against the saved `state.json`, so that you don't need Galaxy for each try. Take the shape from the workbook guide's, and read "What makes a checker worth having" in `docs/EVALS.md`.

- Capture the state of real wrong histories in `evals/<slug>/wrong_states/`, one mistake each, and test that the right check fails on each.
- Check what Galaxy holds, not how it got there. The same checker grades the guide when a reader does it in Orbit (`skills/orbit-page`), where nobody clicks. If a check only makes sense for clicks, say so in its name.
- Counting isn't enough. Two swapped files have the same number of reads, so compare the address each file came from.
- Set limits between the good value and the wrong one, and write both down.
- Work out the main result once without Galaxy, with a script that shares no code with the tools: `independent_check.py`.

## Afterwards

- Correct the outline and mark its expected results as seen in this run.
- Fill in `depends.yml`: tools, versions, datasets, servers, and each Galaxy bug you met with the step it affects.
- Describe barriers for keyboard users in `docs/galaxy-findings.md` too, like any other problem in Galaxy.
- Report a suspected security problem privately to the person you work for, never in a file here.

## Done when

You reached the end, you tried each step with the keyboard, every expected result links to this run, the labels are saved with the run, and nothing in the outline is still unverified without a reason. Next: `skills/draft-guide`.
