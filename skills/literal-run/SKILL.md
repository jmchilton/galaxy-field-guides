---
name: literal-run
description: Test a guide by having a fresh agent follow only the printed page in a browser. Use before publication, after a major rewrite, and to find where a page is unclear.
---

# Literal run

This shows whether the page is enough. Two agents take part: a **coordinator**, who prepares and records, and a **reader**, who knows nothing but the page.

Agents work around bad instructions without saying so. The reader's job is to report trouble, not to succeed.

## Prepare

1. Finish everything that may change a step first: reviews, revision, replays. A changed step makes this run worthless, and a run takes about an hour.
2. Commit the page. Start Galaxy without unreleased fixes and install the guide's tools (`docs/GALAXY_SERVER.md`). Run each tool once, so that its Docker image is there.
3. Run `pnpm reader <slug>`. In about half a minute it:
   - builds the committed page in its own folder and serves that copy on its own port. Later edits and builds can't change what the reader sees. The copy has only this page with its pictures and downloads, not our records or other guides, so some links on it lead nowhere.
   - makes a fresh account, and a folder with a browser that is ready to use. The browser has no commands for scripts, storage or requests.
   - writes the reader's instructions from `reader.md` in this skill, with the addresses filled in. To change what readers are told, change that file.
   - prints the commit for `page_commit`, and the commands for afterwards.
4. Start a **new agent**, not a copy of yourself, with the text of `instructions.md`. Use a smaller or different model than the writer's. It makes a better reader: it knows less about Galaxy and fills fewer gaps without noticing. Don't tell it what the guide should show, what you doubt, or that a mistake may be planted.
5. Leave the machine alone while it reads. No builds, no replay. The first run lost 22 minutes when the memory ran out.

## Check and record

Do this before you stop the run, because the audit reads the page.

1. Save what Galaxy holds: `evals/<slug>/checks.py --account <file> --save runs/<slug>/<run-id>/state.json`. Don't take the reader's word for the result.
2. Check what the reader used: `pnpm reader audit <run> <transcript>`. It lists tool calls that may go beyond the page: Galaxy's API, `curl`, other addresses, web searches, files outside the folder, scripts in the page, and messages to other agents, and commands that ran in another folder. Read each one, and read the transcript yourself where the audit says it can't. **The audit helps a person or agent to review a transcript. It isn't proof**: the reader isn't locked in, and a clever way around the page can look harmless. Asking whether the server is up is harmless. A search for Galaxy's documentation makes the run invalid: start again. Claude Code keeps transcripts in `~/.claude/projects/` (a subagent's in `subagents/`), Codex in `~/.codex/sessions/`. They hold the password, so never copy one here.
3. The audit can't see guesses. Compare the reader's clicks with the words on the page where it needed several tries, and add what it didn't report as departures. Compare `answers.md` with the solutions too: a wrong answer can mean an unclear page.
4. Write `runs/<slug>/<date>-literal-<n>/run.yml` with `kind: literal`, the `page_commit` that `pnpm reader` printed, and the reader's model. Then run `pnpm fingerprint <slug> --run <run-id>`, which records which steps were followed, and `pnpm grade <slug> <run-id>`, which writes `checks` from the saved state. Never type them. Copy the reader's notes beside it. Remove account names and passwords.
5. Class each departure: **guide**, **galaxy**, **agent** or **environment**. When in doubt, choose guide.
6. Fix the page for each guide departure, then set `resolved: true` with what changed. A Galaxy bug is resolved when the page warns about it before the step, or when a release has the fix. Explain agent and environment departures too.
7. Add the run to `provenance.yml`, also if it failed, and run `pnpm validate <slug>`.
8. Run `pnpm reader stop <run>`. It stops the page and closes the browser. The notes stay.

The result is `pass` only with no departures, `pass-with-departures` if the final state is right, `fail` if it is wrong, and `blocked` if the reader had to stop.

## Then

If a step changed, or the run had a guide or Galaxy departure, run again with a new reader and a new account. A run that found mistakes in the page never counts, because nobody has followed the corrected page. Stop when a run passes with none.

Test the reader too. Now and then give it a page with a planted mistake: `pnpm plant <slug> <id>`, then `pnpm reader <slug> --content .cache/planted/<slug>` (`docs/EVALS.md`). If it doesn't report the mistake, its clean runs mean little.
