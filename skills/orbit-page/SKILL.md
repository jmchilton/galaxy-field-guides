---
name: orbit-page
description: Give a guide a second page, on which the reader does the same analysis by talking to Orbit, Galaxy's agent, and test its messages with a real run. Use for every new guide once its steps are stable, and when a guide with an Orbit page changes.
---

# Do the guide in Orbit too

You write the messages a learner sends to Orbit, run them for real, and write the page around them. The science and the objectives are the guide's. Orbit does the clicking, and the reader does the thinking.

## Before you start

- You need the guide's page, its `evals/<slug>/checks.py`, and a run that passed it. The steps should be stable, so do this after the literal run if there is one. A first draft works too, but then a change to its steps, data or objectives means a new run here.
- Read `docs/ORBIT.md`. It has the commands, the fields, and what Orbit can't do. Read `skills/shared/writing.md` for the style.
- Read `guided.yml`, `guided.md` and the newest transcript of the route in `orbit/` that is most like yours: `sample-sheet-rnaseq` starts from count tables, `yeast-oxygen-rnaseq` and `fly-copper-rnaseq` from raw reads, and `workbook-import` from a spreadsheet.
- `pnpm orbit status` has to say that all three parts are ready. If the ChatGPT login is missing or its allowance is used up, stop and tell the person you work for. Never copy a login from elsewhere.

## 1. Plan the turns

List the guide's objectives, its questions with their solutions, and its final task. For each, decide what the reader does before Orbit answers: predict, compare, choose, or explain. Then divide the analysis into 6 to 11 messages. A good order:

1. Show the samples or the sheet, and ask what there is to choose. Nothing runs yet.
2. Import, and read the result back from Galaxy as a table that the reader compares.
3. Run, with every setting that the guide sets.
4. The check of the samples or the quality, before any result.
5. The result, as a table without an explanation.
6. The explanation, after the reader has written down theirs.
7. The limits, as a section in `notebook.md`.
8. The guide's final task.

If the guide has a file with a planted mistake, use it. Finding the mistake is the reader's work. If you teach something on an example, take another one than the final task asks about.

## 2. Write `guided.yml`

- **Try the riskiest call first**, outside Orbit, with a fresh account and Galaxy's API: the import of the guide's kind of collection, or a workflow that links another one. If the workflow has never run on this server, run all of it this way and grade it with the guide's checker. That uses no allowance, and gives you the time and the number of jobs.
- Give Orbit what a person would have to look up on the page: exact names, links, tool IDs with versions, and settings. Leave out what the reader should decide, and have the reader say the decision.
- **A message mustn't give away an answer.** Read each one beside the page's questions up to that point. Write `I have compared the table`, not `The table is right: 6-LMG is too high`. This was the most common mistake in our first routes.
- **If a message has to show the answer**, such as the finished table of samples, the design formula or the learner's own sentence, put it inside the closed solution of the question that asks for it (`samples` and `matched` in `orbit/airway-paired-rnaseq/guided.md`). If the sentence is the learner's own, ours is there to be replaced (`notebook` and `correct` in `orbit/notebook-to-workflow/guided.md`).
- **If the reader of the guide discovers something, let it happen here too.** Don't tell Orbit to prevent it, and ask Orbit to keep quiet about it: `Don't tell me the results yet. I want to read the report myself first.`
- **In the message where Orbit explains, ask the page's own question**, such as `Does any library look like more than one genome?` Asked only what the curves say, Orbit listed the humps and never came to the point.
- **For an import from links, name the way and the reason:** `Use Galaxy's API (tools/fetch) from the shell, because …`. When we wrote `if none of your tools can do it`, Orbit once proposed `__DATA_FETCH__`, which Galaxy refuses, and the whole run was lost. A green import job can hide an empty file, so ask Orbit to look at the files themselves, and say what to do about a failed one.
- **For raw reads from the European Nucleotide Archive, ask for one request for each file, with its MD5 from the archive**, because its downloads often break off. Then ask for the sheet from the files that arrived (`import` and `sheet` in `orbit/yeast-oxygen-rnaseq/guided.yml`). In one request for the whole sheet, a single broken download loses every file, and a wrong checksum leaves an empty green one.
- For a compressed file whose datatype isn't a compressed one, ask for `auto_decompress`. Without it Galaxy stores the compressed bytes, and the job is green. Compare the size with the guide's file when you try the import.
- For files on the reader's computer, one `tools/fetch` request can hold the files, the columns and the rows.
- Set `minutes` when an import or a workflow can take longer than 15. It is the limit for one answer, and then for Galaxy's work after it. `approves` needs the values that would change the result if they were wrong. An objective that can't be taught here goes under `not_taught`, with the reason.
- `look` holds the numbers and names that the answer needs, and what it mustn't say yet. Compare each pattern with its message before the full run: it may only want what the message asks for, and has to accept another rounding (`611.48` for `611.5`). For a table that Orbit retypes, add a pattern that refuses an ID that isn't in the result. Take every value from the guide's run, not from memory.
- `galaxy.grade: true` runs the guide's own checker. If a check is about clicking and not about the result, name it under `skip` with the reason. **Never weaken a checker so that a run passes.** If the checker is wrong, fix it for the guide too, with a test, and say so.

## 3. Run it

```sh
pnpm orbit check <slug>                 # objectives, fields, and later the page
pnpm orbit run <slug> --until <turn>    # the first part, to find mistakes early
pnpm orbit run <slug>                   # all of it, 10 to 60 minutes
```

- Always do the first part before the full run, because the script goes on after a failed import, and the rest is wasted.
- One run at a time on the machine, in the background. Look at `free -m` first. A run uses the subscription's allowance, 4 to 17 million tokens by Orbit's count. **Plan for two or three full runs.** If the third doesn't pass, stop, save the best one, and report what is in the way.
- **Read the whole `transcript.md`.** The patterns notice a missing number, not a wrong explanation. For every turn ask: did the learner get what the page promises? Did Orbit say something false? Did it give an answer away too early? Did it claim a check it didn't do?
- Decide for each failure where it comes from: the message, the pattern, our script, Orbit, or the network. Only a wrong pattern may be changed after the run and graded again with `pnpm orbit grade <folder>`. Say in the commit that you did.
- A changed message needs a new full run. The page shows readers when its messages are newer than its run.
- What Orbit can't do, the learner does by hand in Galaxy (`by_hand`), and the page has to describe that step. Don't talk Orbit out of a check.

Copy only `result.json` and `transcript.md` to `orbit/<slug>/runs/<date>-guided/`, with a number at the end if there is one already. Keep a failed run that taught us something. Search both files for keys, emails, account names and paths of the machine before you commit.

## 4. Write `guided.md`

- The page stands alone: the question, the samples, what the reader needs, and where Orbit's part ends. It links to the guide for the click-by-click way, the sources and "Use your own data". It repeats what the reader needs for a decision, not the whole guide.
- Ask each question **before** the message that answers it, with a closed solution. Check that the next heading and the next sentence don't give it away.
- After a message that asks for a run, say which values to find in the proposal before approving it.
- After each message, say what a right answer holds, how long it took, and what to do if it differs. Numbers come from the guide or from the saved run.
- Put what went wrong in your runs in a **Likely mistake** box, if a reader can meet it. What happened only to us goes in `docs/ORBIT.md`.
- Files that the reader puts in the folder need a link and their exact names.
- If the reader looks at a result in Galaxy, open Orbit's link in a browser with the run's account (the file `account` in its folder names it) and try the steps you wrote. Galaxy opens there with another history, its tool panel hid the menu of a report, and a history looks empty until you sign in. For a step by hand, `--until <the turn before>` leaves Galaxy as the reader finds it.
- The final task shows the reader's own work first, and Orbit's answer second.

Then look at the page: `pnpm dev`, wide, on a phone, and in dark. Read it from the top with all solutions closed.

## Done when

- `pnpm orbit check <slug>` and `pnpm validate <slug>` pass.
- The accessibility test passes on the real pages, which `pnpm test` leaves out: `SHOW_DRAFTS=1 pnpm build`, then `SITE_DIR=dist pnpm test:site`.
- The newest saved run used the messages on the page. Its checks pass, or the page and `docs/ORBIT.md` say which don't.
- You read the whole transcript of that run.
- `docs/ORBIT.md` has a row in its table of results, and anything new you learned about Orbit. If a guide can't be done in Orbit, it says why.

The page stays `draft: true`. Say in your report that a script played the learner and that no person has tried the page.
