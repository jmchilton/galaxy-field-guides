---
name: replay-and-screenshots
description: Write or run the script that repeats a guide's steps in Galaxy and takes its screenshots. Use after the first draft, after a revision, when a new Galaxy version comes out, or when screenshots are out of date.
---

# Replay and screenshots

A replay repeats the steps you worked out in the exploratory run. It shows that Galaxy still behaves the same, and makes the screenshots. It can't show that the text is clear, so it never replaces a literal run.

## Write it

- One script per guide: `replays/<slug>/replay.py`. `docs/GALAXY_SERVER.md` says how to run it. Read the workbook guide's script first and reuse its helpers.
- Take the steps from the page. Take labels and screenshot names from `steps.yml`, so that a changed label breaks the replay.
- Click what the reader clicks. Don't open an address directly or call the API where the page has a click. If you must, say so in a comment that names the step.
- Wait for what the reader waits for, such as a green dataset, not for a number of seconds.
- End with the state checks in `evals/<slug>/`, and save the state with the run. If the replay leaves out a part, such as the final task, put the checker's arguments in `graded_with`.
- Subclass `Replay` from `scripts/galaxy/browser.py`. Each step is `with self.step("s2.1")`, and `self.label("Next")` checks the label against `steps.yml`. A step fails if the page names a label that you never used.
- Find history items with `item()` and wait with `wait_until_done()`, which stops when an item turns red. Galaxy puts hidden text in front of the number of an item that isn't finished, so a search for the whole line only finds green items.
- The name of a Galaxy button often holds its tooltip too, such as "Run Tool Run tool: Cut (1.0.2)", and some buttons are links. Look for the label at the start of the name. In the tool search, match the whole title, because "filter" finds twelve tools.
- Before the first replay, walk through the sections by hand in one browser that stays open. A mistake then costs seconds and not a whole replay.
- Read what is on the screen, not what the script put there: count the rows, read the numbers in the table, count the lines in the plot.
- Add a few `--break` options that make a real mistake. At least one should get past every step and fail only in the state checks, and at least one should turn an item red.

## Screenshots

- Same browser size, light theme, a fresh account, no personal details and no unrelated history.
- Crop to what the step is about, plus enough around it to find the place. The picture must be readable at 650 pixels wide.
- Save as `content/guides/<slug>/images/<step>-<name>.png`. Don't draw arrows on it. If it needs an arrow, crop closer or say it in the text.
- Run once with `--keep <folder>`, which also saves the whole window after each step. Compare each with the words on the page. This finds text that is wrong although every label is right.
- Run once with `--window 1280x800`. Some menus disappear in a small window. Add `--keep` and look at the pictures: Playwright scrolls sideways to a button that a reader can't see, so the run can pass.
- **Open every picture and look at it.** Is it the right moment, with nothing loading, cut off or covered?
- Write alt text that gives the information, not the look: "The plot has two peaks, at 38% and 45% GC".

## Record it

Commit the page, then run the replay with `--record <date>-replay-<n>`. It writes `run.yml` with the commit and the fingerprint, and a picture of the screen if it fails, without Galaxy's top bar. That bar shows the name of the account, so cut it off before you save a picture from `--keep` in the repository. Add the run to `runs` in `provenance.yml`, also when it failed. For a failed run, find the cause and put it in `summary`: the guide, Galaxy, the script or a server elsewhere. Break one step on purpose once, to see that the replay notices.

## Done when

The replay passes twice in a row from a fresh account, and `pnpm validate <slug>` reports no missing pictures. For a first draft one pass is enough. Next: the four reviews, or `skills/literal-run` if the page was already revised.
