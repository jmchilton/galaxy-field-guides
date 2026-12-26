---
name: literal-run
description: Test a guide by having a fresh agent follow only the printed page in a browser. Use before publication, after a major rewrite, and to find where a page is unclear.
---

# Literal run

This shows whether the page is enough. Two agents take part: a **coordinator**, who prepares and records, and a **reader**, who knows nothing but the page.

Agents work around bad instructions without saying so. The reader's job is to report trouble, not to succeed.

## Coordinator: prepare

1. Commit the page. Note the commit: it goes in `page_commit`.
2. Build and serve it: `pnpm build && pnpm preview`. Until the run ends, nobody may build into `dist/`. Other builds can go elsewhere, for example with `OUT_DIR=.cache/site`.
3. Start Galaxy without unreleased fixes and make a fresh account (`docs/GALAXY_SERVER.md`).
4. Make an empty folder outside this repository for the reader's notes and downloads.
5. Start a new agent there, not a copy of yourself, with the instructions below. Use another model family than the writer's if you can. Give it a browser with its own profile and nothing else. Don't tell it what the guide should show, what you doubt, or that a mistake may be planted.

## Reader: instructions to paste

> Follow the guide at `<page address>` in Galaxy at `<server address>`. Your account is `<name>` and `<password>`.
>
> You may use the browser, that page, the files and links on it, and nothing else. Don't open other pages of the guide's site. Don't use Galaxy's API or source code, other documentation, a web search, or files outside this folder. Don't rely on what you know about Galaxy: if the page doesn't say it, it is missing.
>
> For each step:
>
> 1. Do what the words say. Look at a screenshot when a step names an icon, a color or a place. A name that only the accessibility tree shows is one a reader can't see.
> 2. Compare what you see with the expected result.
> 3. If a label is missing, a result differs, or you had to guess, **write it in `departures.md` before you do anything else**: the step ID, the exact words on the page, what happened, and what you were unsure of.
> 4. Then try the page's own advice, or one reasonable attempt. Say which. If that fails, stop. Being stopped is a useful result.
>
> Answer each question on the page before you open its solution. Do the final task. Save a screenshot of each expected result.
>
> At the end write `report.md`: the last step you reached, how long each section took, the steps you had to read twice, what you now believe the result shows, and what you would tell the author. A list of problems is worth more to us than a finished analysis.

## Coordinator: check and record

1. Check Galaxy's state with the guide's own script in `evals/<slug>/`. Don't take the reader's word for the result.
2. Read the reader's transcript for guesses it didn't report. Add them as departures.
3. Write `runs/<slug>/<date>-literal-<n>/run.yml` with `kind: literal` and the `page_commit` from step 1 above. Then run `pnpm fingerprint <slug> --run <run-id>`, which records which steps were followed. Copy the reader's notes beside it. Remove account names and passwords.
4. Class each departure: **guide**, **galaxy**, **agent** or **environment**. When in doubt, choose guide.
5. Fix the page for each guide departure, then set `resolved: true` with what changed. A Galaxy bug is resolved when the page warns about it before the step, or when a release has the fix. Explain agent and environment departures too.
6. Add the run to `provenance.yml`, also if it failed, and run `pnpm validate <slug>`.

The result is `pass` only with no departures, `pass-with-departures` if the final state is right, `fail` if it is wrong, and `blocked` if the reader had to stop.

## Then

If a step changed, or the run had a guide or Galaxy departure, run again with a new reader and a new account. A run that found mistakes in the page never counts, because nobody has followed the corrected page. Stop when a run passes with none.

Test the reader too. Now and then give it a page with a planted mistake (`docs/EVALS.md`). If it doesn't report the mistake, its clean runs mean little.
