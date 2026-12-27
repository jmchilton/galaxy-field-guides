# Notes on the process and its documentation

Kept by the first agent that made a guide from this repository's documentation alone. Each entry says where, what I expected, and what I did instead. **Fixed** means the documentation or the script was changed.

## Setting up

1. **Tools from GitHub, `docs/GALAXY_SERVER.md`.** The Tool Shed didn't answer (`install-tools` ended in a 500 after a minute), and the page says to use `--from-github` then. It also said that a tool can't be loaded if its folder has another name than its Tool Shed repository. Two of this guide's three Tool Shed tools are like that: `heatmap2` for `ggplot2_heatmap2`, and `datamash` for `datamash_ops`. **Fixed:** the script now accepts a folder whose name is part of the repository's name, and still checks `.shed.yml`.
2. **Which commit to give `--from-github`.** The page says "the commit that released the version", and not how to find one. The commit in its example, `ea60000308`, has all three tools in the versions that usegalaxy.org and usegalaxy.eu run. The script refuses a wrong version, so trying is safe.

## Working on this machine

3. **Where temporary files go.** `docs/LAYOUT.md` names `.cache/` for downloads and says nothing about an agent's scratch files. I first used the scratch folder that my own session gave me, and didn't know that other agents share it. I overwrote four of their files. I now use `.cache/<guide>/`. **Fixed** in `docs/LAYOUT.md`.
4. **`scripts/galaxy/browser.py` on notebook pages.** Its `center` finds two elements there, because Galaxy gives two the ID `center`. I used the first one in my own script. **Fixed** in the shared script, with a test.

## Steps 1 to 3

5. **Does a workflow that the reader makes need a Planemo test?** `AGENTS.md` says to build and test a companion workflow first, and nothing said whether that covers a workflow which only exists once the reader has extracted it. **Fixed** in `docs/CONTENT.md`: it doesn't, unless the page offers a file.
6. **Server settings.** The outline trusted the History Graph from Galaxy's source and tests. It is empty on servers with `enable_tool_requests: false`, which is all three public ones. **Fixed** in `skills/research-and-outline`: look at `/api/configuration` too.
7. **What the run on our server can't show.** `docs/GALAXY_SERVER.md` didn't say that Celery is off there, or what differs because of that. **Fixed.**
8. **`servers.status` in `depends.yml`.** I guessed `not-working`. The validator's message named the right words, and `docs/CONTENT.md` has them. Nothing to fix.
9. **`checks: []` in `run.yml`.** Before the first `pnpm grade`, validation asks for an array called `checks`. An empty one is enough, and `grade` fills it in. **Fixed** in `skills/exploratory-run`.

## Step 4, writing

10. **"Take labels from the run."** The labels were in my scripts and pictures, not in the run's folder, because `findings.md` lists only what differs from the outline. An agent who starts at step 4 couldn't have written the page from the repository. **Fixed:** the labels are in the run's `labels.md`, and `skills/exploratory-run` asks for this file.
11. **The outline taught the lesson before the reader could meet it.** It corrected the report first and ran the workflow after. The skill says not to give findings away, but not to look for this in the order of the sections. Changing the order also changed three state checks.
12. **How long may a page be?** Neither the skill nor `docs/CONTENT.md` says how long a page may be. I used the workbook guide as the limit and ended close to it.
13. **Bold in steps.** My first draft began each step with a bold sentence. `pnpm steps --write` would have recorded those as labels on the screen. `docs/CONTENT.md` forbids it, but `pnpm validate` can't notice.
14. **"Anything the reader must do goes in a step."** I moved "click Run Tool" into the text between the steps to save words. The validator can't notice this either, and the fingerprint wouldn't have covered it.
15. **`pnpm sync:gtn`** is needed as soon as a page names a new GTN tutorial. The error message says so, which was enough.
16. **A check for the final task.** I wrote none in step 3, although `docs/EVALS.md` says to check it. Then the outline had no final task to check. It was tested on a changed copy of the good state until the first replay gave a real one.

## The replay, written without Galaxy

17. **Yes and No in `steps.yml`.** Our JavaScript tools follow YAML 1.2, where they are words. Python's reader turns them into true and false, so a replay would have crashed on the first label called Yes. **Fixed** in `scripts/galaxy/browser.py`. I found it by walking through the replay with a stand-in for the browser, which also compares all its labels with the page in a second. That could become a command for every replay.
18. **A final task and a recovery have labels that `steps.yml` doesn't hold.** The workbook replay goes around the check of labels for its recovery and leaves out the final task. **Fixed:** `Replay` has `aside()` and `task()`.
19. **Tools and workflow runs in a replay's record.** `write_run` could read tools only from the older kind of saved state, and didn't write down workflow runs, although `docs/CONTENT.md` has a field for them. **Fixed.**
20. **My own steps, read again as a bench scientist.** Three things I had missed: two hard ideas about P values in two sentences, a step that said to get a field back without saying where the button is, and a trip to a second tab for numbers that were already on the screen. None of our checks looks for these, so a second reading by somebody else is worth its time.

## By hand, then the replay

21. **Labels read in the source, and what they were worth.** The page was written from labels and code. By hand, all labels were right. What was wrong was the order of things: two inputs in the other order, a cog that was already open, a link list that was empty, a question from Galaxy when you leave the editor too quickly. A label can be checked against a list, and an order only on the screen.
22. **The first exploratory run stopped its keyboard trial early** and said so. The advice on the page came from that half trial and was not enough to finish section 3. **Fixed** on the page. The skill already asks for each step with the keyboard, so this was my shortcut and not a gap in it.
23. **What a replay has to know about Galaxy's buttons.** Their names contain the tooltip, which cost me most of the first hour. **Fixed** in `skills/replay-and-screenshots`, together with the advice to walk through the sections in one open browser first.
24. **Is the server free?** `docs/GALAXY_SERVER.md` says to look at `status`, which doesn't show whether another agent's replay runs. **Fixed** there: how to look for one.
25. **The validator asked for an entry that the documentation forbids.** `docs/CONTENT.md` says that a workflow which only the reader makes isn't listed in `depends.yml`. The first recorded replay failed validation for just that. **Fixed** in `src/lib/check-guide.mjs`, with a test. Galaxy's API also counts versions of a workflow from 0, and the screen from 1. The run record now uses the number on the screen.
26. **Pictures after every step, from a fresh account.** `--keep` paid off at once. The ninth column of a table was off the screen, and the settings behind the cog were hidden, although a trial in a used account had shown them open. A trial by hand in a used account misses such things.

## The first reviews

27. **The same statistic had two meanings on one page.** The limits said what the P values test, and the table in section 1 gave the textbook meaning. I had checked the test against the tables and corrected only the sentence I was writing. Whoever finds out what a number means should search the page for every place that explains it.
28. **A caution that I gave for one gene held for its neighbors.** I warned about luminal material for Csn1s2b and used another milk gene, Wap, as an example of basal cells changing. The comparison of seven milk genes takes one short function and is now in `independent_check.py`.
29. **A check that a wrong answer passes.** "Two different datasets" is also true with the old luminal table, and that report looks perfect. For every expected result, ask which wrong result would also fit it. Another one was the heatmap: 20 rows and 12 columns are also there without the z-scores, so the page now names the numbers of the color key.
30. **Room for corrections.** Two reviews with 30 points asked for more words than they cut. The question about sorting, one picture and many half sentences paid for them.
31. **Planting mistakes needs an answer to "can they notice it?"** `docs/EVALS.md` says that `find` must appear once, but not that two planted mistakes may not overlap in the text: then the second one isn't found, and the message says that the text appears 0 times. **Fixed** in `docs/EVALS.md`.
32. **Nowhere to record deliberate mistakes.** The replay can make a mistake on purpose, but a run record knows only passed and failed, so these runs aren't recorded. `docs/` says nothing about it. Results of 2026-12-27 on the text of replay 5, one run each:

    | Mistake (`--break`) | Noticed |
    |---|---|
    | `no-header`: the header switch in Compute stays off | Step 2.2, Compute turns red |
    | `sort-defaults`: no header line and no general numeric sort | Step 2.4, the first three genes are Ccdc74a, Syt9 and Gprc5b |
    | `inputs-as-filled`: both inputs keep what Galaxy filled in | Step 5.5, the names below the heatmap are logFC, AveExpr, t |
    | `luminal-again`: the old luminal table in the second run | Step 5.5, False has 669 and True has 941 |
    | `old-sentences`: the luminal sentences stay in the basal report | Not by a step. Two of the 79 checks of the final state fail |

    Galaxy itself gives a message for the first one only. The other four runs end green.

33. **A small window passes even when the reader can't see the button.** Replay 6 ran at 1280x800 and passed every check, but its pictures show that the panel Tools pushes **Save** out of sight in step 3.4. Playwright scrolls sideways by itself. **Fixed** in `skills/replay-and-screenshots/SKILL.md`, which now says to look at the pictures of that run. Step 3.4 has a hint, and the replay compares the button with the edge of its panel (`cut_off`).

34. **A fix in a review can be wrong too.** Three proposals of the reviews of 2026-12-27 were tried in Galaxy before they went into the page. One would have broken the reader's workflow: Enter on **Connect output** removes a connection (finding 13 in `docs/galaxy-findings.md`). Another names **Close panel**, a button that has no width until the pointer is near it. The button **History** does the same and can be seen. The skills for reviews could ask reviewers to compare the state before and after a new route, not only whether it gets there.
35. **`<a id>` is only for steps.** The validator refuses another anchor, so a link to one sentence has to go to the heading above it. The message is clear. `docs/CONTENT.md` wasn't needed.
36. **A check on the page that the replay didn't make.** Step 6.3 told readers where 941 may stand, but the replay never looked. So no step seemed to notice old sentences that were left in on purpose. The check now stands in 6.4, on the saved copy, and the replay makes it in every run.

37. **The mistakes again, on the text of replay 10.** One run each on 2026-12-27, not recorded for the reason in note 32. `no-header` and `sort-defaults` weren't repeated, because the settings and expected results of their steps are the same.

    | Mistake (`--break`) | Noticed |
    |---|---|
    | `old-sentences` | Step 6.4, on the saved copy: "Of the 1,610 genes that pass, 941 are higher in lactation." doesn't name the luminal cells |
    | `luminal-again` | Step 5.5, False has 669 and True has 941. The tab **Inputs** shows Differential expression table, without the word Basal |
    | `inputs-as-filled` | Step 5.5, the names below the heatmap are logFC, AveExpr, t. The tab **Inputs** shows the basal table twice |

38. **A browser that crashes on a busy machine.** The first try of `old-sentences` ended in step 5.4 with "Page crashed", before the mistake could show. The load had risen from 8 to 17, and the kernel's log has an abort of Chromium's compositor at that second. Nothing on the page or in Galaxy was wrong. The cause isn't proven, but `/tmp` was in memory, 79% full and used by others, and Playwright's Chromium keeps shared memory there. With `TMPDIR` set to a folder under `.cache/`, the same run got through at a load of 10. A crash like this ends the replay with a Python error in place of a FAIL line.

39. **Step numbers in older notes.** Since the fourth teaching review, looking at the saved copy is step 6.5. In notes 36 and 37, it is 6.4. The old 6.5 and 6.6 are now 6.6 and 6.7.

40. **Another button that a small window hides.** Replay 12 passed at 1280x800, but its picture after step 6.6 shows only the disk icon of **Save** in the left bar of the workflow editor. The word is below the edge, and Playwright scrolls to it by itself. Step 6.7 named only the word. **Fixed** after that replay: the step names the disk icon and says that the bar scrolls, and the replay checks that the icon is in sight. In the replay's other pictures, each control that the next step names shows its word, or the page already describes its icon or its cut-off case. They are taken at the end of a step, so they don't show the forms of the tools.

41. **A step that needs what the last one hid.** The third literal reader got everything right, but step 6.2 asked for what "the tables of this report show", and step 6.1 had just replaced the tables with plain text. No earlier reader or review had reported it. The replays couldn't notice, because they type a prepared text and never look. **Fixed:** readers write the three things down before **Edit**, and the replay reads them from the tables at that moment and compares them with what it types. Reading the page once more for the same trouble found another: the question after 6.3 asks for a comparison with the luminal numbers, and 6.3 has just deleted them. The question prints them now. A review could ask of every step: is what it needs still on the screen?

42. **The network is a part of the guide.** The fourth literal reader had to stop at step 5.1, because Zenodo answered 504 twice, and the page had no advice. No replay had met it. **Fixed:** a box in step 1.3, a pointer to it in 5.1, and `--failed-download`, with which the replay first gives an address that answers 504. A replay that is stopped by two failed downloads is recorded as blocked. Before writing, the reason for deleting the red item was checked in Galaxy's source: tool and workflow forms don't offer red items (`valid_input_states`), so it can't be chosen by mistake, and the page doesn't say so.

43. **A header that survives by luck.** Join two Datasets has **Keep the header lines** on **No**, and the result has a header all the same. The tool's script, run on small files, shows why: the header lines are joined like other rows if column 1 has the same name in both files. If the names differ, the header is lost with no message, and heatmap2 would read the first gene as column names. The page now says this in step 2.6 and in the table for the reader's own data.

44. **A recovery that was reasoned and not tried.** The box from note 42 was written from Galaxy's source and tried without Galaxy. Replay 15 was the first to follow it, and stopped at step 4.1 with 11 boxes. Extract Workflow lists the deleted item too, without a tick. It also gives every input a name of its own and counts the boxes without a tick (`uniqueInputLabel` in `WorkflowExtractionForm.vue`). So the deleted item keeps the name Differential expression table, and the good file becomes Differential expression table (2), a name that steps 5.2, 5.3 and 5.5 don't have. By the source, renaming it with the pencil gives (2) again. A run that wasn't recorded tried another way in step 1.3, a new history and both files again: ten boxes with ticks, and 79 of 79 checks. The same run had a failed download in step 5.1, and there deleting is enough, because the workflow has been made by then. **Fixed:** step 1.3 starts again in a new history, and step 5.1 has a box of its own. It is finding 25 in `docs/galaxy-findings.md`. A new recovery needs a replay that goes on to the end, not only to the next green item.

45. **A table that is drawn again while the replay reads it.** The first try of replay 16 ended in step 2.3 with a Python error, because the first row of a table had no cells. It left no record. Galaxy had sent the whole table, and the history was refreshed in the same second. The likely cause is that Galaxy drew the table again between two reads. This isn't proven, because there is no picture of that moment. **Fixed** in `replay.py`: it reads the table in one go, and again if a row is empty. The second try passed.

46. **A workaround in the replay hid a trap.** After a failed download, the panel with **Paste Links/URLs** is still open, and a click on **Upload** closes it. Replays 15 and 17 went through this, but the script clicked **Upload** a second time and didn't say so. The agent of `sample-sheet-rnaseq` noticed it in its own guide. **Fixed:** both boxes say where to start, and the replay does the same. In a first upload, an open panel now stops the replay. A script that gets past something the page doesn't mention should stop, or at least write a note.

47. **From the preview straight to step 6.5.** The fifth teaching review wished that a replay would try this, for readers with nothing to change in 6.4. Every replay since `a757d78` does it (`from_the_preview`), but opens the panel **Tools** first, to see the narrow card. After replay 20, a script tried the whole step in the same account at 1280x800, with that panel open and closed. It isn't recorded as a run. Both times the first card in the list was the new copy, with the sentence typed a moment before. The tab **Report** had the old sentences, and **View Existing Reports** led to the same copy. With the panel closed, the button shows the word View.

48. **Settings that fit only the guide's own files.** The table in "Use your own data" didn't say that Datamash counts column 9 only because the table of changes has eight columns. Seven teaching reviews and five Galaxy reviews missed it, and a teaching reviewer who had never seen the guide found it. All of us had looked at what the table says, and nobody had gone through the workflow and asked which settings depend on the files. This is that list, from the settings that Galaxy saved in replay 20:

    | Tool | Setting | Depends on |
    |---|---|---|
    | Filter | `c8`, 1 header line | Column of the adjusted P value, header |
    | Compute | `c4<0`, header Yes | Column and sign of the change, header |
    | Datamash | `9` under **Group by fields** and **On column** | Number of columns in the table of changes, plus 1 |
    | Sort | `7`, 1 header line | Column of the P value, header |
    | Select first | **Dataset has a header** | Header |
    | Join two Datasets | `1` and `1`, **Keep the header lines** on No | Columns of the gene IDs, and whether they have the same name |
    | Cut | `c2` | Column of the gene name |
    | Cut | `c12-c23` | Number of columns in the table of changes, columns before the samples, number of samples |
    | heatmap2 | **Data transformation** | Scale of the expression values |
    | Report | Typed text | Question, data, names of the samples |

    **Tested** without a server, with the tools' own scripts up to Cut, on 500 of the luminal genes. The right answer is 42 False and 158 True.

    | Files | Settings | Result |
    |---|---|---|
    | 10 columns | The guide's | No message. Datamash counts chromosomes, 19 rows. Cut gives the gene name twice and loses LE and LF |
    | 10 columns | As the table says | The same as with 8 columns |
    | 7 columns, 6 samples | Datamash and Cut as in the guide | Datamash stops with an error. Cut gives columns of dots |
    | 7 columns, 6 samples | As the table says | The same, for these 6 samples |
    | Gene IDs in columns 2 and 3, names in column 1 | As the table says | The same |
    | Header lines with ENTREZID and GeneID | **Keep the header lines** on Yes | Both header lines are joined, and nothing is lost |

    **Then in Galaxy**, with heatmap2 (`2026-12-27-explore-3`): the same results. With 10 columns and nothing changed, all 8 jobs are green. The page was right, but it didn't say that the settings in the workflow editor can cover the next box. It does now. Not tried: **Data transformation** and a file without a header line.

    **Two reviews then found more** that a list of settings doesn't show, because it depends on what the numbers and names mean: second group minus first, a ratio, NA, and gene IDs without a column name. Each was tried in Galaxy before and after the change (`2026-12-27-explore-4`). The list is now two tables, one for columns and one for meanings.

## Wishes for the next edit

Collected on 2026-12-27 from the last reviews and a check of every question. None is a must. Numbers 1 to 13 and 16 change a step or the final task, so they wait until something else there has to change. **Start with number 13 then,** because an answer stands openly there. Numbers 14, 15, 17 and 18 change no step, and wait for the next edit of the page's text.

1. Final solution: add "The first gene is now the one that rises most, not the one that changes most clearly."
2. Final solution: instead of the exact phrase, "The new text has to make clear that only genes that pass the cutoff are ranked."
3. 1.3: add "Wait until both items are green." Name the pencil icon with its label: "the pencil icon (**Edit**)".
4. 2.4: say in the step too why it sorts by the P value that isn't adjusted. The introduction to section 2 says it since then.
5. 3.1: "The arrow in its place" is a button called **History**. Give that name.
6. 3.4: the example stands open below "two or three sentences of your own". Put it into a closed solution.
7. 5.3: name the checkbox in the list.
8. 5.4: "After a few minutes, or longer on a busy server, the page says "8 of 8 jobs complete."" Also, from the eighth Galaxy review: "Galaxy counts failed jobs as complete too. If one failed, there is a tab called **Debug**, and the item is red in the history." The tab comes only if nothing waits any more. If an earlier step fails, the number stays below 8 and there is no such tab (finding 35).
9. 6.1: add "The heatmap's line starts with `history_dataset_as_image`."
10. 6.2 asks for a comparison before the question after 6.3 does. Decide which of the two should ask first.
11. 6.4: a model sentence. "What you can and can't conclude" has one since then. 6.5, from the eighth teaching review: "Below 'What I found' you see your new sentences and none of the old ones. Where you give a number for luminal cells, the sentence says so."
12. 6.7: "scroll the upper part of the bar down".
13. 6.1: "What you typed is copied word for word" stands openly, soon after the last question of section 5, and gives its answer away. Move it into that question's solution, or put the paragraph after step 6.3.
14. The introduction to section 3: the paragraph for the keyboard is dense. It is outside the steps, but a clearer version needs a list, and somebody has to try it with the keyboard again.
15. Outside the steps, from the eighth teaching review: say that MCL1 is part of every sample's name, because Mcl1 is also a gene. Shorten the point about milk proteins. Take the reason for sorting by the P value out of the introduction to section 2 when step 2.4 gives it.
16. 1.3, 2.2 and 6.1 have sentences that a teaching reviewer found hard to read. The next teaching report should quote them.
17. "Use your own data", the row on kinds of files: "enough decimals" doesn't say how many. A small P value that a sheet shows with two decimals is saved as 0.00. From the eleventh teaching review: "so first show enough decimals that no P value reads 0.00". Or, from the tenth science review: "For P values, choose the scientific format."
18. **Open, and it needs a person with Excel in German or French:** does Excel put quotation marks around numbers with a decimal comma when it saves a sheet as text with tabs? Microsoft's page says that it does this for a cell with a comma. If it does it for numbers too, find out what the workflow makes of them after the commas are changed to points. The tenth science review proposes "Delete quotation marks around numbers too." Nobody here has Excel, so this wasn't tried.
