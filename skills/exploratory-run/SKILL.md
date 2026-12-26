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

- Work in a browser at 1280 by 800 or larger, the way a reader would. You may look things up in the API or Galaxy's source, and must record that in `access`.
- At each step write down the exact label you clicked, what appeared, how long it took, and anything that surprised you.
- Try the likely mistakes on purpose. Copy the real message or describe the wrong result. Check that the recovery works.
- Look for results that are wrong with no message. These matter most.
- Compare the results with the values you calculated outside Galaxy. If they differ, find out why before going on.
- Read the plots yourself. If the guide will say "a second peak", you must be able to see it.

## Save the evidence

In `runs/<slug>/<date>-explore-<n>/`:

- `run.yml`, with `kind: exploratory` and `page_commit: null`. If you ran a workflow, record its version and invocation under `workflows`
- `state.json`: the history's datasets, collections, tool versions and settings, read through the API
- `findings.md`: what differs from the outline, the messages you saw, the timings, ideas for the text
- small screenshots of anything a writer needs to see. Keep files over 1 MB out of Git and say where they are.

Save no passwords, API keys or account files.

## Afterwards

- Correct the outline and mark its expected results as seen in this run.
- Fill in `depends.yml`: tools, versions, datasets, servers, and each Galaxy bug you met with the step it affects.
- Report a suspected security problem privately to the person you work for, never in a file here.

## Done when

You reached the end, every expected result links to this run, and nothing in the outline is still unverified without a reason. Next: `skills/draft-guide`.
