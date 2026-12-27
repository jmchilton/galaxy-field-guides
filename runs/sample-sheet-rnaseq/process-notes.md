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

## The last round

30. **The final task practises a choice, so look for what gives it away.** The reader now chooses the reference level. The help text in Galaxy's form says "such as wt or control", and "Use your own data" said "your control", while the colleague's label was `control`. The label is now `normal`, and the sentence names no group.
31. **A wish of a reviewer can rest on a half-true fact.** "Fill in every replicate, because an empty cell stops the import" is true for a `.tsv` file and not for an Excel file. The second Galaxy review had tried both. Go back to the evidence before you copy a reason.
32. **Cause the failure before you write its recovery.** We knew from the source that a failed link makes the whole sheet red. Only the try showed that the form still says "successfully created!", and that repeating "click **Upload**" closes the panel that the reader needs.
33. **Look at the page in a small window, with your eyes.** Two replays at 1280x800 had passed, because a script reads a column that is outside the window. A person has to be told to scroll in 6.2.

34. **A click without a visible effect needs a sentence.** The third literal reader did everything right, but couldn't tell whether the plus sign in 2.1 had worked, because the history of a new account is empty before and after. The notebook guide had the sentence already.
35. **A script scrolls by itself, so it can't tell you that a reader must.** Playwright brings each button into view. The fourth literal reader landed at the lower end of the table in 3.3, a place that the replays had passed without a word. We then went through the pictures of two readers and two replays with one question: is what the page speaks of visible right after the click? That found four more places where the reader has to scroll (3.1, 3.3 before **Next**, 3.6, 4.1) and two where they have to wait (2.4 and the final task).
36. **Look at a picture from after the click before you say what the click does.** The page said for two commits that the first input holds the old sheet until the import is done. We had seen the old sheet there, but only in pictures from before **Import**, and took the rest for granted. The fourth Galaxy review found it in the source. A try in the account of replay 11 then showed it: 0.3 seconds after **Import** the input held the new sheet, and the line below said "values appear once the sample sheet is populated". The values came after 27 seconds. So the reader waits for the files and not for the choice, and the line is still the right thing to wait for. Step 3.6 had the same order wrong. Not tried: a double click on **Next** in 3.3 that starts the import. That the table then disappears is from the source.
37. **Ask for what a right result doesn't show.** Two readers did the final task without a mistake, and their answers didn't show that they knew what the report would have said, which line was a guess, or what the other reference level means. The task now asks for these three, without another run.
38. **For each question, write down where the answer is.** The final task asked what the colleague's report had said, and the answer gave 15.1 reads. That number was only in the solution, and the fifth literal reader wrote about 16. The eighth teaching review had called every point answerable. We then went through all nine questions and the parts of the final task with this test. No other answer was missing. Three texts could still mislead: the solution on the higher genes gave short names only, and readers write systematic ones too. Step 3.6 called a line with "no conditions at all" a mistake, but the line looks like that while the files are on their way. A sheet with empty conditions says only "Replicate: 1, 2" (exploration 5). And "plenty of reads" for a gene of one's own had no measure.
39. **A pointer to a recovery has to fit the new place.** In replay 13 Zenodo answered 504 during the final task, where the page gave no advice. "See step 3.6" alone would have led to step 3.1 and then to 3.3, which says to paste the four links of section 3. The final task now sends the reader back to its own paragraph, and says that the corrected lines are gone with the old form. The way with the keyboard has its own sentence, because its file is still there.

Left out: "usually your control or untreated samples" for the reference level in "Use your own data" (sixth science review). It stands just above the final task, and the group with the label `normal` is the control there, so it would give the choice away. Also left out: a person as creator of the workflow, because nobody has agreed to it. With the **Tools** panel open at 1280x800, the four names in 3.3 look the same until the reader pulls the column's line, as the page says.
