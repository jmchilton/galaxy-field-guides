# Notes on the process and its documentation

Kept by the agent that makes this guide from the repository's documentation. Each entry says where, what was missing or unclear, and what I did. **Fixed** means the documentation was changed. The first stage had no running Galaxy.

## Before the first run

1. **Where does a workflow go before there is a guide?** `AGENTS.md` says to build a companion workflow before exploring, and `docs/CONTENT.md` says that a workflow lives in the guide's `files/`. That folder comes from `pnpm new`, which the table of steps doesn't mention. Only `skills/exploratory-run` does. I ran it first. `pnpm validate` then checks the workflow's tools against `depends.yml`, which is useful at this point. **Fixed** in the table in `AGENTS.md`.
2. **Testing a workflow that must fail.** The outline asked for a Planemo test with a misspelled condition. Planemo can't expect a failed workflow run, only a failed tool. **Fixed** in `docs/EVALS.md`. The mistakes are in a script of their own, `wrong_inputs.py`.
3. **Testing a sample sheet.** Nothing showed how to write one as a test's input, and Planemo leaves out the column names. The outline's design, with **Include column headers** on, would have failed in every test and worked in the run form. **Fixed** in `docs/EVALS.md`, and the workflow writes its own header.
4. **`planemo workflow_lint` hung.** It asks the Tool Shed about each tool, and the Tool Shed didn't answer from this machine (no reply in 20 seconds on 2026-12-27). **Fixed** in `docs/EVALS.md` as a warning. I replaced that one check in a wrapper and ran the others. Whether the Tool Shed knows these tool IDs is therefore not checked by lint. I had asked the public servers for the same IDs and revisions instead.
5. **Which commit to give `--from-github`.** Not explained, as the notes of `notebook-to-workflow` say. **Fixed** in `docs/GALAXY_SERVER.md`. All nine Tool Shed tools of this guide were found in the wanted versions. One doubt is left. `text_processing` had several commits on the day of version 9.12, and I can't see which one the Tool Shed's revision holds. DESeq2 has the same trap: two commits with version `+galaxy7` and different content. There the date helps. The IWC used the Tool Shed's revision before the second commit existed.
6. **How much disk will the tools need?** `docs/GALAXY_SERVER.md` warns below 5 GB and didn't say how to find out in advance. **Fixed.**
7. **Which Galaxy does a public server run, exactly?** `/api/version` says 26.2 rc1 for usegalaxy.org, and the commit in `/static/client_build_hash.txt` isn't in the public repository. Two things do help. The `last-modified` header of that file is the day the web pages were built. And a change to the pages can be found by its texts: `/static/dist/analysis.bundled.js` names the real file, which can be searched. A change to the server alone can't be seen without an account.
8. **"Give the test a wrong input and see it fail", without a server.** The assertions can be tried on made-up text with Planemo's own code. They accept the values of the IWC test, and refuse a wrong sign, two swapped samples and a missing header. This found nothing wrong, but it takes a second and needs no Galaxy.
9. **`servers.status`** for a server with an older version of a tool. **Fixed** in `docs/CONTENT.md`: `unknown`, until somebody has tried it.
10. **I first pinned what the IWC pins, not what readers have.** The outline named the difference between the servers as a risk, and I built the workflow with the version that no 26.2 server had. The question "what does the run form do then?" should come before a workflow is built. **Fixed** in `docs/EVALS.md`.
11. **An IWC workflow at its newest commit may need a newer Galaxy than public servers run.** #1583 dropped two empty defaults on 18 December because Galaxy had been fixed on the 15th. Its commit message says so. Reading the messages of the last few commits found it, and no check of ours would have.

## Read in Galaxy's source, to look at in the trial

- `SampleSheetCollectionCreator.vue` takes the formats that the workflow accepts and doesn't pass them on. So **Type** in the builder probably offers every format, and stays on automatic.
- The source cards in the builder react to a mouse click only, like the cards in finding 5 of `docs/galaxy-findings.md`.
- "Required" on a text column stops nothing: an empty text passes in the grid and on the server.

## The first run

12. **Lint passed a workflow that Galaxy refuses.** The step IDs were UUIDs of version 5, made that way so that building twice gives the same file. Galaxy takes only version 4. No check of ours without a server could see it. **Fixed** in the builder, and `docs/EVALS.md` says it.
13. **A test that was reasoned, not run, was wrong.** The second Planemo test said that with the other reference "nothing else changes". The p-values change in the third digit, and the columns of the counts change places. The test would have failed on a right result. The outline had marked it as unseen, which is why it was looked at.
14. **The best check of the outline has a hole.** CHD1's reads show swapped labels, but not a file used twice. Only trying the mistakes showed it. `docs/EVALS.md` asks for wrong states after the page is written. For a guide whose danger is a silent mistake, trying them before writing is better, because they decide what the page says.
15. **Measure memory from the container, not with `docker stats`.** One call takes about two seconds and misses short jobs. `memory.peak` in the container's folder under `/sys/fs/cgroup/system.slice/` is exact and needs no rights.

## The interface and the page

16. **"Type the cells" hid a trap.** The outline counted eight cells to type and nobody asked how to get from one to the next. Typing them as in a spreadsheet replaced three sample names. Try the obvious way through a grid, not only the one that a script takes with one click for each cell.
17. **A check that needs patience isn't a check.** "Do two samples have the same number in every row?" sounds fine and means comparing 7,127 rows by eye. It went into the workflow.
18. **A browser kept open for many tries isn't the reader's browser.** A key press failed half of the time in ours, and never in a new window. We nearly wrote it down as a problem of Galaxy.

## After the first reviews

19. **A check that passes invites a wrong conclusion.** The page taught readers to check the labels, and then let them believe that right labels make the deletion the cause. The list itself held the hint: four genes of one well-known group, all lower. Look at the whole list for such a group before you write what it shows.
20. **A plausible reason for a right number isn't a source.** "Nothing can be divided by zero" and "corrected for the total" both stood beside right numbers, so no comparison of numbers could find them. Each explanation of a number needs its own check, such as working the number out from the explanation.

## The first full replay

21. **`history_dataset_link` in a report template makes a download, not a view.** Our page said that the table opens in a new tab. Nobody had clicked the link, and three reviews read past the sentence. A step that hasn't been done once in Galaxy should carry a mark in the draft.
22. **A report fills its tables one after another.** The replay took the first table below a heading while the right one was loading, and got the next one. It now asks for the table that belongs to the heading.
23. **A checker built from runs through the API refused a right run from the form.** Numbers typed in the form are saved as text. Try a checker on a state made with the mouse before you trust it.

## Four reviews of one text

24. **A message from the API isn't the message on the screen.** Our page quoted "Factor 'Condition' has 3 levels" from the saved output of the job. The history shows only the first 255 characters, in a box of two or three lines, and the reason comes later. Open the red item of each mistake that the page names, and write down what stands there.
25. **Old failed runs are still there.** Opening them again answered most of the questions about failed runs in a few minutes, without a new job.
26. **A check that Galaxy offers can be worse than none.** A validator in the sample sheet looked like the right place to stop an empty condition. In the form its message never appears, and the reader loses the filled table. Try what a reader sees before you move a check into Galaxy.
27. **Read each question with its solution closed, and look at what stands around it.** Two answers stood in plain sight, one in the next paragraph and one in the next question. Earlier reviews had passed them.
28. **A lost file dialog looked like a Galaxy bug.** The first keyboard replay (`2026-12-27-replay-5`) stopped at the third upload, because no file dialog seemed to open. In ten tries without a workflow run, Chromium reported the dialog ten times and Playwright nine times. So the replay now listens to the browser itself. Before you blame the page or Galaxy, ask the layer below your tool.
29. **Wait for something that wasn't there before.** The colleague's corrected sheet has the name and the conditions of the first one, and a new form holds the older sheet already. The replay waited for the name and the conditions, so it could have run the old sheet. The numbers in the report show that it didn't in replays 3 and 4. It now waits for a sheet with a higher number in the history.

## For the next change of the final task

30. **Let the reader choose the reference level.** The task now names `control`, because the first literal reader had to infer it. The fourth teaching review suggests a better way, for when the task changes anyway: ask the reader to choose the reference level so that a positive change means higher without *CHD1*. Then the choice is practised again, and nothing has to be guessed.

## For the next change of the page

The last reviews approved the page at `36fbc95` and left these wishes. None is needed now, and any change ends the approvals. So make them together, when the page changes for another reason.

31. **Say what the first table shows without a gene for the check.** All three reviews have a wish for the sentence after "Diagnostic plots from DESeq2", because with `none` the table can't check the labels. Science suggests "If you chose none, the labels stay unchecked". Galaxy suggests "With `none`, it only shows whether a file is there twice". Teaching suggests "where you check the labels with the gene you chose", because the reader judges, not the table. One sentence can cover all three.
32. **"Use your own data", first row:** add "Fill in every replicate". A file with empty cells under Replicate stops the import, as a pasted table does (teaching). The keyboard way after step 3.1 uses such a file too.
33. **The workflow names only an organization as its creator, no person** (Galaxy). Add a person only if that person agrees. It changes the workflow file, so its hash and its checks need a new look.
34. **The reference level in the final task:** see 30. The fifth teaching review repeats the wish.
35. **Step 6.2 in a small window.** At 1280x800 the seventh column (P-adj) lies wholly outside the window, and nothing in 6.2 says to scroll. The step can be done: the column numbers move along, and the row stays in place. Wording for later: "Then look at its P-adj in column 7. If you don't see column 7, scroll to the right inside the table. The gene stays in the twelfth row."
36. **A failed download in 3.6.** The general advice stands in "Before you start". From the source of Galaxy: if one of the four links fails, the whole sheet is red and empty. Before the page says more, try it once with a wrong link, and write down what the form shows. The way back is then the one from [step 3.1](../../content/guides/sample-sheet-rnaseq/index.md#s3.1), as for a wrong spelling.
37. **At 1280x800 we looked at 3.1 to 6.2, except at a run in progress.** Nothing stops a reader. With the **Tools** panel open, the four names in the table of 3.3 look the same ("SRR508…"). Pulling the column's line, as the page says, makes them readable, and so does closing the panel.
