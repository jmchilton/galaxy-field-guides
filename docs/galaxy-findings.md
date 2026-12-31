# Problems found in Galaxy

Seen while making the guides, on `release_26.2` at `fe84c387a65` unless it says otherwise. We haven't reported any of these. Suspected security problems don't belong here.

## 1. The upload icon beside "Rule Based Data Import" does nothing

**Steps:** Open **More** > **Rule-based Data Import**. Click the arrow icon to the right of the page title.

**Expected:** A file dialog. The hover text says "just drop it here or click this icon to upload your local file and skip ahead to the end of the data import wizard."

**Seen:** Nothing happens. The icon turns blue under the pointer and the hover text appears. The browser console shows no error.

**Also on:** usegalaxy.org, which reported 26.2 rc1 on 2026-12-26, checked without signing in.

**Known, and fixed for 27.0 only:** [galaxyproject/galaxy#24113](https://github.com/galaxyproject/galaxy/pull/24113), merged to `dev` on 2026-10-14, explains it. In the Vue 2 compatibility mode, click handlers on `<FontAwesomeIcon>` never reach the `<svg>`. The pull request says only `dev` was affected at the time. `release_26.2` still has the old code: checked at `fe84c387a65` and at `6724495c325`, the branch's head on 2026-12-26. Other icons with click handlers on 26.2 probably have the same problem. We checked only this one.

**Suggested action:** backport #24113 to `release_26.2`.

**Why tests miss it:** Galaxy's browser tests put the file straight into the hidden input and never click the icon.

**Effect on guides:** `workbook-import` uses the wizard instead of the shortcut.

## 2. `GET /api/whoami` fails with the bootstrap admin key

**Steps:** Set `bootstrap_admin_api_key`, then ask for `/api/whoami` with that key.

**Expected:** A description of the admin, or a clear message that this key has no user.

**Seen:** Status 500, `'BootstrapAdminUser' object has no attribute 'to_dict'`.

**Effect on guides:** None. `scripts/galaxy/server.py` doesn't use that address with that key.

## 3. A column that only holds `Sample type` ends in a JavaScript error

**Steps:** In a workbook for paired data, add a column `Sample type` with the text `phage DNA`, and no `File type` column. Upload it, name the collection and click **Import**.

**Expected:** A message that `phage DNA` isn't a file type, before the import starts.

**Seen:** "Unknown error encountered: TypeError: Cannot read properties of undefined (reading 'jobs')". With a `File type` column as well, Galaxy uses the leftmost of the two: the import works if that is `File type`, and fails in the same way if it isn't. `Genotype` does the same, because it ends in "type".

Two other mistakes end in the same message: a `File type` that Galaxy doesn't know, such as `fq.gz` or `FASTQ.GZ`, and a text in the place of a link. See `runs/workbook-import/2026-12-27-explore-8/findings.md`.

**Effect on guides:** `workbook-import` tells readers to rename such columns, and what the message usually means.

## 4. "Data imported" is also shown after an import that failed

**Steps:** In a workbook for paired data, change one link to a file that doesn't exist, such as `https://zenodo.org/records/3263975/files/DRX036147_9.fastq.gz`. Upload it, name the collection and click **Import**. Or run `uv run replays/workbook-import/replay.py --break bad-link`.

**Expected:** A message in the middle that the import failed, with the reason.

**Seen:** The green message "Data imported and should be available in your history." The collection in the history is red and has 0 elements. Its name leads to the reason, here "404 Client Error". The text is in `client/src/components/Collections/RulesStandalone.vue`.

**Effect on guides:** `workbook-import` tells readers to trust the history, not the message, and how to import again.

## 5. The choices in the import wizard can't be made with a keyboard

**Steps:** Open **More** > **Rule-based Data Import** and press Tab until the focus leaves the page. The same goes for the later pages of the wizard.

**Expected:** The focus reaches **Datasets** and **Collections**, a screen reader says which one is chosen, and Enter or Space chooses.

**Seen:** Tab goes to the arrow link beside the title, the numbered steps and **Next**, and skips the choices. They are cards with a click handler and no `tabindex` or `role`. Only the border color shows which one is chosen. The same is true of **External Workbook** and the other sources, and of the collection types for Galaxy's own workbook. The source is in `CreatingWhat.vue`, `SourceFromWorkbook.vue` and `WhichWorkbookCollectionType.vue` under `client/src/components/Collections/wizard/`.

**Works with a keyboard:** the numbered steps, **Next**, **Back**, **Import**, **Download workbook.** and **Drop completed workbook here or click to upload.** The arrow link takes the focus, but Enter does nothing because of finding 1.

**How we know:** we went through the whole wizard on our server with Tab and Enter, and used the mouse only for the cards. On 2026-12-27 we also tried, with keys alone, what the accessibility review of that day had left out, and all of it works: a new history and its name, **Back** and **Import**, deleting a failed collection, files from the computer with sorting, and **Clear all** and **Close** in MultiQC's report. After **Clear all** the focus leaves the panel, and Shift+Tab leads back to it.

**Effect on guides:** `workbook-import` lists a mouse or a touch screen under what readers need, and says so again before section 2's steps.

## 6. The run form fills several workflow inputs with the same dataset, and marks them as good

**Steps:** Make a workflow with two required tabular inputs. In a history with several tabular datasets, click **Run workflow**.

**Expected:** An input without an obvious match stays empty, or the form points out that two inputs hold the same dataset.

**Seen:** Both inputs start on the newest dataset, each with a green tick. The run finishes, 8 of 8 jobs. In our case the heatmap then shows statistics in place of expression values.

**Effect on guides:** `notebook-to-workflow` tells readers to choose both inputs, and what a wrong heatmap looks like.

## 7. The History Graph is empty for tools run by hand on servers without the newer job submission

**Steps:** On a server with `enable_celery_tasks: false` or `enable_tool_requests: false`, run some tools from their forms. Open **History Options** > **Show History Graph**.

**Expected:** The graph, or a message that this server doesn't record what it needs.

**Seen:** "No History Graph available. Please ensure that the History contains tool executions, and note that Galaxy started capturing the required tool execution data with release 26.1." The history had eight tool runs, all made on 26.2. The history of a workflow run does have a graph.

**Why:** the graph reads the `tool_request` of each job. The tool form only makes one through `POST /api/jobs`, and `client/src/components/Tool/submit/index.ts` falls back to `/api/tools` when either setting is off.

**Also on:** on 2026-12-26 usegalaxy.org, usegalaxy.eu and usegalaxy.org.au reported `enable_tool_requests: false`. We ran no tools there, so an empty graph there is an inference.

**Effect on guides:** `notebook-to-workflow` shows the chain of steps in the extraction form instead.

## 8. The focus can't leave a cell in the notebook editor with a keyboard

**Steps:** Open a Galaxy Notebook, choose **Editor**, insert a **Heading 1** cell and press Tab until the focus is in its text. Press Tab, Shift+Tab and Escape.

**Expected:** One of these keys leaves the cell, and the page says which.

**Seen:** Tab types spaces. Shift+Tab and Escape do nothing. The cells use the Ace editor. The code of a Galaxy cell, such as an image, traps the focus too.

**Also seen:** the list of cells stays open after inserting one with Enter, so Tab goes on through the list until Escape is pressed. The code of a result stands between that result and the next cell, so a keyboard user can add one result but not a second. **Collapse Editor**, reached with Shift+Tab, closes the box of code and is a way round.

**Effect on guides:** `notebook-to-workflow` sends keyboard users to **Text** view for their text, and tells them about **Collapse Editor**.

## 9. Two files from one upload request block the extraction, with a message about labels

**Steps:** Choose two files together in **Upload** > **Upload from Computer** and click **Start**. Use both in an analysis, and click **Extract Workflow**.

**Expected:** Two input cards.

**Seen:** One input card that holds both files. **Create Workflow** is disabled, with "Step labels must be unique and distinct from input names".

**Cause:** Files chosen together go in one request to `POST /api/tools/fetch`, so one job made both. Links pasted in the upload panel are sent one request each and don't have this problem.

**Effect on guides:** `notebook-to-workflow` tells readers with their own files to upload one at a time, with **Start** after each, which works. A script that prepares a history has to do the same. See `runs/notebook-to-workflow/2026-12-27-explore-2/`.

## 10. Small ones in notebooks

- A table cell numbers its columns from 0. Tool forms count the same columns from 1.
- A notebook's page has two elements with `id="center"`, from `Analysis.vue` and `MarkdownEditor.vue`.

## 11. The message about a bad workbook stays after a good one

**Steps:** In the wizard for a workbook, upload a sheet without a link column, such as `phage_lab_sheet.xlsx` from `workbook-import`. Then upload `phage_all_libraries.xlsx` on the same page.

**Expected:** The message about the first sheet goes away.

**Seen:** The red message "There was an error processing the file. Failed to find any URI or URL like column in the supplied workbook." stays above the table of the second sheet, which is right. It also stays after **Back**. It has a cross to close it.

**Effect on guides:** step 2.6 of `workbook-import` says what the message means and that it stays.

## 12. Files from the computer are paired by their order, and the finished pairs hide a mistake

**Steps:** Open **Upload** > **Upload from Computer** and choose four files, `S1_1`, `S2_1`, `S2_2` and `S3_1`. Switch on **Create a collection from these files**, set **Collection Type** to **List of Pairs** and click **Start**.

**Expected:** A warning that the names in a pair don't match, or the file names somewhere in the result.

**Seen:** Galaxy pairs `S1_1` with `S2_1` and `S2_2` with `S3_1`, and the list of pairs turns green. The pairs are called S1 and S, and the files in them only forward and reverse, so the mistake can't be seen any more. Files chosen in a mixed order are paired wrongly in the same way. **Pairing Preview:** shows the pairs before **Start**. Galaxy only refuses an odd number of files.

**How we know:** the Galaxy review of 2026-12-27 tried the four files. We repeated the mixed order. A click on the title **Name**, or Enter on it, sorts the files and corrects the preview.

**Effect on guides:** `workbook-import` tells readers with their own files to check the preview and sort by **Name** before **Start**.

## 13. In the workflow editor, Enter on "Connect output" removes a connection

**Steps:** Open a workflow with two connected tools in the editor. Press Tab until the focus is on the button **Connect output … to input** of the first tool. Press Enter once.

**Expected:** A list of inputs opens, and nothing changes until one is chosen.

**Seen:** The list opens and the line to the next tool is gone. The undo button says "Undo disconnect steps". Escape neither closes the list nor brings the line back. Ctrl+Z does.

**Why:** Pressing Enter opens the list and moves the focus to its first entry, which is the existing connection. Letting go of the key then counts as Enter on that entry, because `ConnectionMenu.vue` listens for `keyup.enter`. The button's name asks for the space bar, which we didn't try.

**Also seen:** the box of a tool can't take the focus, so there is no direct way by keyboard to its settings. Pressing some of the buttons in the box opens them. The one with the eye (**Output will be visible in history**) is safe when it is pressed twice.

**Effect on guides:** `notebook-to-workflow` names the button with the eye. The accessibility review of 2026-12-27 had proposed **Connect output**.

## 14. In the sample sheet grid, Tab leads into the names of the samples

**Steps:** In the run form of a workflow with a sample sheet input, choose **Create**, **Pasted Table**, and paste four links. Click the first cell of **Condition**. Type `wt`, Tab, `1`, Tab, `wt`, Tab, `2`, as you would in a spreadsheet that you fill in row by row.

**Expected:** The second row gets `wt` and `2`.

**Seen:** After the last column, Tab goes to **Element identifier** of the next row, and `wt` replaces the name of the second sample. In our try, a message came only because a text later landed in the column for numbers. Pressing Tab twice, or clicking each row, avoids it.

**Also seen in this builder, each without a message:**

- The grid cuts long links off at the end, where they differ. In a 1400 pixel window it shows `https://zenodo.…`. If the names come from a pasted table, a link that is there twice can't be seen.
- A required text column can stay empty. The form shows a green tick.
- **Back** discards what was typed in the grid.
- In an uploaded table the first line is always the header. Without one, the first sample is missing. The names in it aren't compared: `Group` in place of `Condition` was accepted.
- A **pasted** table behaves differently. If its first cell isn't a link, Galaxy compares the header and names a wrong column. If its first cell is a link, all samples stay, but only the link and the name are read. The columns after them come out empty, with no message.
- An uploaded text file without tabs gives an empty grid. The server answers with an error 400.

**How we know:** `runs/sample-sheet-rnaseq/2026-12-27-explore-2/findings.md`. The Galaxy review of 2026-12-27 pasted a table without a header and one with a wrong header.

**Effect on guides:** `sample-sheet-rnaseq` lets Galaxy take the names from the links, says how to move in the grid, and has a check for a repeated file in its workflow.

## 15. The source cards of the sample sheet builder can't be used with the keyboard

**Steps:** Open the builder as in finding 14 and press Tab until you leave it.

**Expected:** Each of the cards (Remote Files, Pasted Table …) can be reached and chosen, like those of the Upload page.

**Seen:** The focus goes from the numbers of the steps to the link "Already have a completed workbook? Upload it here." and to **Next**. The cards are left out, as in finding 5. The link is a way round: a table file made in another program works with the keyboard from start to end.

**The same in the list builder:** the cards of **Advanced Build List**, such as **Flat List**, are left out too, and so are the card **Select collection** and the names behind it. With names such as wt_1 and wt_2, **List of Paired Datasets** is already chosen, and the keyboard can't change that. See `runs/sample-sheet-rnaseq/2026-12-27-explore-12/findings.md`.

**Effect on guides:** `sample-sheet-rnaseq` gives this route, and says early what needs a mouse.

## 16. A red item in the history cuts its message off, sometimes before the reason

**Steps:** Run DESeq2 with a sample sheet in which one `wt` is typed as `WT`. Click the name of a red item in the history.

**Expected:** The reason, "Factor 'Condition' has 3 levels: wt, WT, mut".

**Seen:** The first 255 characters of what the tool wrote. Here they end inside the line "4 samples with counts over 7127 genes". The reason starts after more than 600 characters. The item doesn't say that something is missing. The whole text is under **Tool Standard Output** on the page **Dataset Details** (the i in the item). The page behind the bug icon shows only the standard error, and DESeq2 writes this reason to the standard output.

**Why:** `HistoryDatasetAssociation.info` is a `TrimmedString(255)`. It takes the standard output first and then the standard error, so the end is lost, where most tools write the reason.

**How we know:** from the source, from the whole text in `runs/sample-sheet-rnaseq/2026-12-27-explore-1/mistakes.json`, and from the screen (`runs/sample-sheet-rnaseq/2026-12-27-explore-4`). The box of the text shows only two or three lines at a time.

**Effect on guides:** step 4.3 of `sample-sheet-rnaseq` tells readers to scroll down to the table of samples in the red item, and to look there for a condition spelled in two ways.

## 17. The page of a failed run gives step numbers of the inner workflow

**Steps:** Run a workflow that contains another workflow, and let a tool in the inner one fail before a step that needs its value.

**Expected:** The name of the tool that failed.

**Seen:** The record says that step 21 (counted from 0) needed step 18, in the inner workflow at step 11. The message is made from these numbers alone: "step 22 requires a dataset created by step 19", in a workflow with 14 steps. It doesn't say that the numbers belong to the inner workflow. Step 19 was itself only waiting, for DESeq2, which had failed.

**How we know:** from `InvocationMessage.vue`, and from the record of the failed run in `runs/sample-sheet-rnaseq/2026-12-27-explore-3/state.json`. The page was seen later (`runs/sample-sheet-rnaseq/2026-12-27-explore-4/failed-run.png`). A box under the message names the item, "Parse parameter value".

**Effect on guides:** step 4.3 of `sample-sheet-rnaseq` tells readers that the named step isn't the cause.

## 18. The grid of a sample sheet doesn't use the validators of a column

**Steps:** Give a text column of a sample sheet input a validator, such as a regular expression that refuses an empty cell. Fill in the sheet in the form of the workflow and leave a cell empty.

**Expected:** The grid marks the cell.

**Seen:** In the source, the grid checks only the type, the list of allowed values and the characters. The server does check validators. It refuses a sheet made from existing datasets at once, with the message of the validator. For pasted links the check comes only at the end of the import. The workflow editor has no field for validators either.

**How we know:** from `SampleSheetGrid.vue` and `sample_sheet_util.py`. The Galaxy review of 2026-12-27 tried the server with existing datasets. With pasted links (`runs/sample-sheet-rnaseq/2026-12-27-explore-5`), the form says "Unknown error encountered while running your data import job, this could be a server issue or a problem with the upload definition..". The message of the validator isn't shown, and everything typed in the grid is gone.

**Effect on guides:** the workflow of `sample-sheet-rnaseq` has no validator for this reason. It checks for empty conditions in a step of its own.

## 19. Several mistakes in a workbook end in "An internal server error occurred (500)"

**Steps:** In the wizard for a workbook (**Rule-based Data Import** > **Collections** > **External Workbook**), upload an Excel sheet with one of these mistakes. `File type` and the links are right in all of them.

| Sheet | Seen |
|---|---|
| `URI 1` and `URI 2` without a list identifier, with or without other columns such as `Phage` and `Library` | The message |
| Three list identifiers with paired links, the third one first or last | The message |
| Three list identifiers with single links (`URI`) | The message |
| Names that are only numbers. One is enough | The message. #25540 fixes it |
| Names that are dates in Excel | The message. #25540 fixes it |
| `Genome size` with numbers | The message. #25540 fixes it |
| A header that is a number, such as 2014 | The message. #25540 fixes it |
| `URI` without a list identifier | No message. Galaxy makes seven single datasets, although the reader chose **Collections** |

**Expected:** A message that says what is wrong with the sheet, as for a sheet without links.

**Seen:** "There was an error processing the file. An internal server error occurred (500)", and nothing about the sheet.

**Why:** from the source, for the first three. `parse` in `lib/galaxy/tools/fetch/workbooks.py` works out a collection type from the headers, such as `:paired` or `list:list:list:paired`. An `assert` then refuses the ones it doesn't know, which the server reports as its own error. The others put a number or a date where the code expects text. We didn't read the server's log.

**What has a fix:** #25540 covers every cause with a number or a date, in any column that Galaxy reads. The Galaxy review of 2026-12-27 ran its code on such sheets. (We didn't try a date as a header in the browser. On 2026-12-27 we gave such a sheet to `parse` in the code of 26.2.rc1, at `fe84c387a65`. It stopped with "'datetime.datetime' object has no attribute 'lower'". The header 2014 stopped it in the same way, and the header Notes didn't.) It is open. The causes with list identifiers have no fix that we know of, and the check is the same in 26.1, 26.2 and `dev`.

**How we know:** each sheet was uploaded in the browser. See `runs/workbook-import/2026-12-27-explore-3/findings.md`.

**Effect on guides:** `workbook-import` names the likely causes under "If Galaxy 26.2 stops with a message" and in the answer to the final task.

## 20. In the diagram of a finished run, a workflow inside the workflow stays gray with a clock

**Steps:** Run a workflow that contains another workflow. Wait until the page of the run says that all jobs are complete, and look at the diagram.

**Expected:** The box of the inner workflow turns green, like the others.

**Seen:** It stays gray with a clock, as if it were waiting. It was still so after three minutes, after a reload, and in runs that had ended six to ten minutes before.

**Why:** The state of such a step stays "scheduled", and the diagram draws "scheduled" as "queued". A comment in `useInvocationGraph.ts` names the limit and proposes the state of the inner workflow's output instead.

**How we know:** from the screen (`runs/sample-sheet-rnaseq/2026-12-27-explore-6`) and from the source.

**Effect on guides:** step 4.3 of `sample-sheet-rnaseq` tells readers to go by the count of the jobs.

## 21. An empty cell in an optional number column stops the import of a pasted sample sheet

**Steps:** Open a workflow whose sample sheet input has an optional column for whole numbers. Choose **Pasted Table** and paste a table with its header, with links, and with one or all cells of that column empty. Click **Next** and **Import**. Or upload the same table as a `.tsv` file.

**Expected:** The sheet is made, with no value in these cells. That is what happens if the table has only links and the cells are left empty in the grid.

**Seen:** The form says "Unknown error encountered while running your data import job, this could be a server issue or a problem with the upload definition..". A sheet with 0 datasets stays in the history. If only some of the cells are empty, the grid shows "Invalid Number" in them before the import, and **Import** can still be clicked. The table stays in the form. Numbers typed into the empty cells make the next import work.

**Other ways that work:** the same table as an Excel file, and a `.tsv` file without the column.

**Why:** the reader of text tables keeps an empty cell as an empty text. The server skips an optional column only if the value is missing (`None`), so it refuses the empty text. The record of the job says "Failed to collect job outputs:  was not an integer as expected".

**How we know:** the Galaxy review of 2026-12-27 tried each case in the browser on 26.2.rc1, and read `validate_column_value` in `sample_sheet_util.py`.

**Effect on guides:** `sample-sheet-rnaseq` asks readers who paste a table of their own to give each sample a number, and says how to go on after the error.

## 22. At a large zoom, the two side panels leave no room for the middle of Galaxy

**Steps:** Make the browser window 1280 × 800 pixels and zoom to 200%. Leave **Tools** and the history open.

**Expected:** The page in the middle stays usable, for example because a panel closes or lies on top of it.

**Seen:** The middle has no width, so nothing in it can be read. It comes back after a click on **Tools** on the left and on **History** at the top right, which close the two panels.

**Why:** from the source, at 200% such a window is 640 CSS pixels wide. In `Analysis.vue` the middle has `min-width: 0`, and in `FlexPanel.vue` the panels have `flex-shrink: 0`. So the panels keep their width, and the middle gives up all of its own.

**How we know:** the accessibility reviews of 2026-12-27 saw it on 26.2.rc1. See `runs/workbook-import/reviews/2026-12-27-accessibility-6.md` and `runs/notebook-to-workflow/reviews/2026-12-27-accessibility-5.md`.

**Effect on guides:** readers who need a large zoom have to close both panels. Both reviews wish for a sentence about it.

## 23. On a narrow card, buttons such as View have a description but no name

**Steps:** Open the list of reports of a workflow run in a window 1280 pixels wide, where the card shows only the icon of the eye. Ask for the button's name, as a screen reader does.

**Expected:** The name is "View" or "View Invocation Report".

**Seen:** The button has no name. "View Invocation Report" is only its description, which some screen readers leave out. At 1400 pixels the button shows the word View, which is then its name.

**Why:** from the source, `GCard.vue` hides the words of these buttons with `display: none` when the card is narrow. The tooltip (`vGTooltip.ts`) names a button that has no text, but it looks at `textContent`, which still holds the hidden word. So it sets the description and not the name. Other cards with such buttons probably have the same problem. We checked only this one.

**How we know:** `runs/notebook-to-workflow/reviews/2026-12-27-accessibility-5.md`, on 26.2.rc1. No real screen reader was used.

**Effect on guides:** step 6.5 of `notebook-to-workflow` calls it "the button with the eye (**View**)", which fits both forms.

## 24. The form for a sample sheet says "successfully created" after a failed download

**Steps:** Open the form of a workflow with a sample sheet as input. Click **Create**, choose **Pasted Table**, and paste a few links, one of them `https://httpbin.org/status/504`. Fill in the table and click **Import**.

**Expected:** A message in the form that the import failed, with the reason, and an input that stays empty.

**Seen:** The form says "Sample sheet collection successfully created!", and the input holds the new sheet with a green tick. In the history the sheet is red and has 0 datasets. Its name leads to the reason, "Failed to fetch url: 504 Server Error". A form that is opened anew leaves the red sheet out.

**Why:** from the source. The job of the import ends with the state "ok", also if a file couldn't be fetched, and only the collection is marked as failed. `client/src/composables/fetch.ts` looks at the state of the job. Finding 4 is the same problem in another form.

**How we know:** `runs/sample-sheet-rnaseq/2026-12-27-explore-7/findings.md`, on 26.2.rc1.

**Effect on guides:** step 3.6 of `sample-sheet-rnaseq` tells readers to trust the history, and how to make the sheet again.

## 25. A failed download that was deleted takes the name of a workflow input

**Steps:** Upload a file from `https://httpbin.org/status/504` and name it "Table". It turns red. Delete it, upload the right file and name it "Table" too. Run a tool on it, show the result in a notebook and click **Extract Workflow**.

**Expected:** One input, called Table.

**Seen:** The list has two boxes for inputs. The deleted item's box has no tick, but is called Table. The good file is called Table (2), and so is the input of the workflow.

**Why:** from the source. Two parts of this are intended. The list holds deleted items on purpose, without a tick (`all_contents` in `lib/galaxy/model/__init__.py`), and two inputs with one name get a number, because the server refuses equal names. But `uniqueInputLabel` in `WorkflowExtractionForm.vue` also counts boxes without a tick, which aren't sent to the server. Neither the commit (`063fb67738b`) nor its test speaks of such boxes, so this looks like an oversight. Renaming the good input gives (2) again, because it uses the same function. A workflow made from the history itself, without a notebook, goes through the same code. We tried neither of these two.

**Suggested action:** give the plain name to a box with a tick first, or count only those boxes and check again when one is ticked.

**How we know:** `runs/notebook-to-workflow/2026-12-27-replay-15/failure.png`, on 26.2.rc1. The run stopped at the list, so the name in the finished workflow is from the source.

**Effect on guides:** step 1.3 of `notebook-to-workflow` starts again in a new history after a failed download.

## 26. In a workbook, a column called Urine is taken for a link

**Steps:** In a workbook with `List Identifier`, `URI` and `File type`, add a column `Urine` with the word yes in each row. Upload it through **Rule-based Data Import** > **Collections** > **External Workbook**.

**Expected:** Galaxy ignores the column, as it does with other headers it doesn't know.

**Seen:** No message. Each sample has two rows in the table, one with its link and one with the word yes as its link. A new column, Paired Indicator, makes them a pair. If the Urine column stands before the links, the word becomes the forward file. An empty Urine column to the right of the links does the same with an empty link. To the left of them, the code gives no rows and no message. We ran that case only in the code, not in the browser. With numbers in a column called `Uric acid`, the upload stops with "An internal server error occurred (500)".

With `URI 1` and `URI 2`, the upload stops with "Too many URI/URL columns in the supplied workbook", and the message names Urine. That is clear enough.

**Why:** from the source. `column_title_to_target_type` in `lib/galaxy/model/dataset_collections/rule_target_columns.py` compares the beginning and the end of a header with a list of words, letter by letter, and "uri" is one of them. Uridine is taken for a link too. Finding 3 has the same cause.

**Suggested action:** after "uri" and "url", accept only a number or the end of a word.

**How we know:** the Galaxy review of 2026-12-27 found it in the code. We then uploaded six sheets in the browser on 26.2.rc1, as far as the table. We imported none, so we don't know how an import would end. See `runs/workbook-import/2026-12-27-explore-7/findings.md`.

**Effect on guides:** `workbook-import` names Urine under "Check your sheet before the upload".

## 27. DESeq2 joins count tables without comparing their genes

**Steps:** Take four count tables with column names. In the fourth, put the genes in another order. Run **DESeq2** (`2.11.40.8+galaxy7`) with **Files have header?** on.

The smallest example has two genes. In files 1 to 3:

```text
Geneid	s
geneA	100
geneB	5
```

In file 4:

```text
Geneid	s
geneB	5
geneA	100
```

**Expected:** The tool finds each gene by its name, or it stops with a message.

**Seen:** No message. The names come from the first file and the counts from the lines, so geneA has 100, 100, 100 and 5 reads. With the four yeast tables of `sample-sheet-rnaseq`, two of them sorted differently, the list has 3,616 genes instead of 14.

**Other ways that work:** The same tables without the line of column names, and with the setting off. DESeq2 then stops with "Gene IDs (first column) differ between files."

**Why:** with column names, `get_deseq_dataset.R` joins the tables with `cbind`. Without them it calls `DESeqDataSetFromHTSeqCount`, which compares the first columns. The version on the main branch of tools-iuc on 2026-12-27 has the same lines.

**Suggested action:** in `get_deseq_dataset.R`, compare the row names of all files before `cbind`, and stop if they differ.

**How we know:** the workflow of the guide ran in 26.2.rc1 with the four yeast tables. All 24 jobs ended well, with 3,616 genes (`runs/sample-sheet-rnaseq/2026-12-27-explore-9/findings.md`). The smallest example ran with the script of the tool alone (`smallest.R` in `2026-12-27-explore-8`).

**Effect on guides:** `sample-sheet-rnaseq` says in "Use your own data" that the order must be the same, and how to let DESeq2 compare the genes.

## 28. DESeq2 reads the last column of a table without column names

**Steps:** Take tables with more than two columns and no column names, such as `ReadsPerGene.out.tab` of STAR. Run **DESeq2** (`2.11.40.8+galaxy7`) with **Files have header?** off. The smallest example has two genes:

```text
geneA	100	2	98
geneB	5	5	0
```

**Expected:** The tool stops with a message, or its help says which column it reads.

**Seen:** No message. DESeq2 takes 98 and 0, the last column. In a table of STAR this is the count for one kind of stranded library. We made such tables from the yeast data, with few reads in that column, and the list was empty instead of 14 genes. The four lines at the top, such as `N_unmapped`, were taken for genes.

**Why:** `DESeqDataSetFromHTSeqCount` reads the last column on purpose, for tables of HTSeq with extra columns. It leaves out lines that begin with `_`, and those of STAR begin with `N_`. With the setting on, the tool stops at more than two columns.

**Suggested action:** say in the help that tables must have two columns, or stop at more than two. Leave out the four lines of STAR.

**How we know:** as for finding 27, both in Galaxy and with the script alone. The tables were made from ours and not by STAR. Its manual and source gave the format.

**Effect on guides:** `sample-sheet-rnaseq` shows how to remove the four lines and the other columns first.

## 29. Samples without a group end up together in a group called None

**Steps:** In a workbook with `Outer List Identifier`, `Inner List Identifier`, `URI` and `File type`, merge the group cells of two samples in one group, and of two samples in another. Upload it through **Rule-based Data Import** > **Collections** > **External Workbook**, name the collection and click **Import**.

**Expected:** Each sample in its own group, or a message that some rows have no group.

**Seen:** No message. In the table, the second sample of each group has an empty cell in the group column. The finished collection is green. It has a third group called None, which holds the second samples of both groups.

**Why:** In a merged cell, only the first row has a value. A sheet with the group only in the first row of its samples gives the same table. We didn't look for the place in the code where the empty name becomes None.

**Suggested action:** stop before the import if a list identifier is empty, as Galaxy already does for a missing collection name.

**How we know:** one import on 26.2.rc1. See `runs/workbook-import/2026-12-27-explore-8/findings.md`.

**Effect on guides:** `workbook-import` warns of it under "Check your sheet before the upload".

## 30. A checksum column called SHA1 or SHA256 stops a workbook import

**Steps:** In a workbook with `List Identifier`, `URI` and `File type`, add a column `SHA256` with a checksum in each row. Upload it through **Rule-based Data Import** > **Collections** > **External Workbook**, name the collection and click **Import**.

**Expected:** Galaxy compares each download with its checksum.

**Seen:** The table says "Set column D as Hash (SHA256)". After **Import**: "Unknown error encountered: TypeError: Cannot read properties of undefined (reading 'jobs')". The server had answered with status 400 and "Input should be 'MD5', 'SHA-1', 'SHA-256' or 'SHA-512'".

**Why:** from the source. `_datasetFor` in `client/src/components/RuleCollectionBuilder.vue` sends the names SHA1 and SHA256, and `HashFunctionNames` in `lib/galaxy/util/hash_util.py` has a hyphen in them. MD5 has none, so its name is accepted. For SHA512, the same place looks for `hash_sha515`, so that column is dropped without a message and nothing is compared.

**Suggested action:** send the names with a hyphen, and correct `hash_sha515`.

**How we know:** the Galaxy review of 2026-12-27 uploaded one sheet with SHA256 in the browser on 26.2.rc1. SHA1 was refused by the server's code for such requests, outside the server. SHA512 is only from reading the source. See `runs/workbook-import/reviews/2026-12-27-galaxy-9.md`.

**Effect on guides:** `workbook-import` tells readers to rename such columns, and MD5 as well.

## 31. Compute stops at NA in a column that it doesn't need

**Steps:** Take a table with gene names, numbers and a column of Entrez IDs in which some rows say NA. Run **Compute** on rows (`2.1+galaxy0`) with `c4<0`, where column 4 has only numbers.

**Expected:** The tool compares column 4 and leaves the others alone.

**Seen:** "Failed to convert some of the columns in line #1 to their expected types. The error was: "could not convert string to float: 'NA'"".

**Why:** from the source. `set_meta` in `lib/galaxy/datatypes/tabular.py` counts NA as a number, so the column gets the type `float`. `column_maker.py` then converts all columns with Python's `float`, which doesn't know NA. **Filter** converts only the columns in its condition.

**Other ways that work:** switch off **Autodetect column types** under **Error handling**, and write `float(c4)<0`.

**Suggested action:** in `column_maker.py`, convert only the columns that an expression uses.

**How we know:** a run in Galaxy, with the message and with the other way. See `runs/notebook-to-workflow/2026-12-27-explore-4/findings.md`. The reason is from the source and from the tool's script, in `runs/notebook-to-workflow/reviews/2026-12-27-galaxy-6.md`.

**Effect on guides:** `notebook-to-workflow` says in "Use your own data" what to do about NA.

## 32. A file with the wrong checksum becomes an empty, green file in a collection

**Steps:** In a workbook with `List Identifier`, `URI 1`, `URI 2` and `File type`, add one column `MD5` with the checksum of the forward file. Upload it through **Rule-based Data Import** > **Collections** > **External Workbook**, name the collection and click **Import**.

**Expected:** The import fails and says which file has the wrong checksum. For a single dataset, Galaxy's own test `test_upload_and_validate_hash_invalid` expects the state `error`.

**Seen:** The collection turns green, with no message. The reverse file in it is green too, but has 0 bytes and the format `data`. The job is `ok`, and its logs are empty.

**Why:** from the source. `_resolve_item_with_primary` in `lib/galaxy/tools/data_fetch.py` catches the wrong checksum and keeps it as the element's `error_message`. Only errors that reach `_resolve_item_capture_error` are added to `failed_elements`, so the collection isn't marked as failed. `_populate_elements` in `lib/galaxy/model/store/discover.py` then creates the dataset from its `state`, which is still `ok`, and never reads the message. The code for single datasets does, through `discovered_state`.

A second question is what one checksum column should mean beside two links. Galaxy now uses it for both files, so one of them always fails.

**Suggested action:** add the element to `failed_elements` when its checksum is wrong, with a test for a collection. In the workbook, refuse one checksum column beside two link columns.

**Also on:** `dev` at `7a37cb6d63d`, where both places read the same. Not tried there.

**How we know:** one import in the browser on 26.2.rc1. See `runs/workbook-import/2026-12-27-explore-9/findings.md`. On 2026-12-29 we sent a paired sample sheet with one wrong `MD5` to `POST /api/tools/fetch`, and it ended the same way: a green sheet, and an empty green file in it. The same file as a single dataset turned red, with "Failed to validate upload with [MD5]".

**Effect on guides:** `workbook-import` tells readers to rename such columns, so they don't meet this.

## 33. Cut leaves out lines that begin with #, without a message

**Steps:** Run **Cut** (`Cut1`, 1.0.2) with `c1,c3` on this table, separated by tabs:

```text
#KEY	a	b
G1	1	2
G2	3	4
```

**Expected:** Three lines, or a sentence in the help that such lines are left out.

**Seen:** Two lines, `G1 2` and `G2 4`. The job is green and has no message. The help doesn't mention it.

**Why:** `tools/filters/cutWrapper.pl` skips each line that begins with `#`, as a comment. But other tools write column names in this way. **Column join** of tools-iuc begins its first line with `#KEY` unless the user gives a number of header lines. The next tool may then take the first line of data for the names.

**Suggested action:** say so in the help, and write the number of skipped lines to the output of the job. Perhaps add a setting that keeps them.

**How we know:** one job on 26.2.rc1 (`runs/sample-sheet-rnaseq/2026-12-27-explore-10/findings.md`). What **Column join** writes is from its source.

**Effect on guides:** `sample-sheet-rnaseq` says what to do after **Cut** if the first name begins with `#`.

## 34. Auto Build List makes a pair of culture_1 and culture_2

**Steps:** Put four files called culture_1, culture_2, culture_3 and culture_4 into a history. Click **Select Items**, tick all four, and choose **Auto Build List** in the menu.

**Expected:** A list of four files, or a question whether these are pairs. The numbers count samples here.

**Seen:** The builder for a list of pairs. culture_1 and culture_2 are one pair called culture, and culture_3 and culture_4 are marked as unpaired. After a name and **Build**, the list holds one pair and leaves out the other two files. In a workflow that takes a sample sheet, **An Existing Collection** doesn't offer this list and doesn't say why.

**Why:** `_1` and `_2` are the names for the two files of paired reads. `ListWizard.vue` chooses the builder for pairs if more than a fifth of all files have a partner. It doesn't look at the type of the files, which was tabular here.

**Another way that works:** **Advanced Build List**, and the card **Flat List**. The card for pairs is already chosen there.

**Suggested action:** look for pairs only among files of reads, or only if nearly all files have a partner. The page could also link to the flat list.

**How we know:** tried in the browser on 26.2.rc1 (`runs/sample-sheet-rnaseq/2026-12-27-explore-10/findings.md`). The reason is from the source.

**Effect on guides:** `sample-sheet-rnaseq` names **Advanced Build List** and warns of the other.

## 35. The page of a run counts failed jobs as complete

**Steps:** Make a workflow with one step, **heatmap2** (`3.3.0+galaxy0`), and run it on this table, separated by tabs. The tool stops, because it needs two genes or more.

```text
gene	a	b
G1	1	2
```

**Expected:** The page of the run says that a job failed, for example "1 of 1 jobs finished, 1 failed."

**Seen:** In the workflow of `notebook-to-workflow`, with one gene that passes the cutoff, heatmap2 failed. The page said "8 of 8 jobs complete.", as after a run without errors. Only the end of the green bar was red. The words in the bar never say that a job failed. Beside the tabs there was a new one, **Debug**.

**Why:** from the source. `jobStatesStr` in `client/src/components/WorkflowInvocationState/WorkflowInvocationState.vue` counts with `numTerminal`, and `TERMINAL_STATES` in `client/src/api/jobs.ts` includes `error`, `deleted` and `failed`. The number of failed jobs is known in the same file, but it only sets the width of the red part. The label "Failed" for screen readers is on all bars, also when no job failed.

This happens only if the failed job is one of the last steps. If other steps wait for it, they are paused. Paused jobs don't count as complete, so the first number stays lower. If a later step needs the value of a result, the page says "Invocation scheduling failed".

**Another way that works:** look for red items in the history. The tab **Debug** helps only in part. `canSubmitFeedback` in the same file shows it if a job or the run itself has failed, but only when no job is new, waiting, running or paused. So it is there if one of the last steps failed. If an earlier step fails, the steps after it stay paused and the tab never comes, as in four runs that had stopped early (`runs/sample-sheet-rnaseq/2026-12-27-explore-11/findings.md`). In such a run, the first number stays below the second.

**Suggested action:** name the failed jobs in the words, such as "8 of 8 jobs finished, 1 failed." Show **Debug** also if the only jobs left are paused.

**Also on:** `dev` at `7a37cb6d63d`, where the words are made in the same way, now in `useInvocationProgress.ts`. Not tried there.

**How we know:** one run in the browser on 26.2.rc1, with a run without errors beside it (`runs/notebook-to-workflow/2026-12-27-explore-5/findings.md` and its pictures). The example with one step wasn't run.

**Effect on guides:** `sample-sheet-rnaseq` and `notebook-to-workflow` tell readers to wait for these words. The data of the guides don't lead to this, but a reader's own data can.

## 36. heatmap2 draws wrong colors for numbers with a decimal comma, without a message

**Steps:** Run **heatmap2** (`3.3.0+galaxy0`) on this table, separated by tabs, with z-scores by row. In some countries, Excel writes numbers this way.

```text
gene	a	b
G1	9,5	10,5
G2	10,5	9,5
```

**Expected:** The tool stops and says that columns a and b hold text, or it reads 9,5 as 9.5.

**Seen:** with 20 genes and 12 samples in `notebook-to-workflow`, the job was green. The heatmap had the right names of genes and samples and wrong colors. Slc34a2, for example, is highest in the last two samples, and there it was blue.

**Why:** from the script. `read.delim` reads `9,5` as text. `data.matrix` then replaces each text by its place in the sorted list of texts in its column, and these places are drawn. In the example, `10,5` comes before `9,5`, so G1 gets 2 and 1 in place of 9.5 and 10.5. High and low are exactly swapped. Any other text in a column of samples is drawn in the same way.

**Another way that works:** change the commas to points before the upload.

**Suggested action:** stop with a message if a column after the first isn't made of numbers. The script is in `heatmap2.xml`, in the repository `ggplot2_heatmap2` of the owner `iuc`.

**How we know:** one run in Galaxy (`runs/notebook-to-workflow/2026-12-27-explore-6/findings.md` and its picture). The example ran only outside Galaxy: these lines of the script, in R 4.3.3, with points and with commas.

**Effect on guides:** `notebook-to-workflow` says in "Use your own data" to change decimal commas to points first.

## 37. Cut with Comma splits a quoted text that has a comma of its own

**Steps:** Run **Cut** (`Cut1`, 1.0.2) with `c1,c4` and **Delimited by** at **Comma** on this CSV file:

```text
"gene","description","length","sample_1","sample_2"
"G1","actin, beta",500,12,27
"G2","actin",600,5,7
```

**Expected:** 12 for G1 and 5 for G2.

**Seen:** 500 for G1, which is the length, and 5 for G2, with no message. In our count tables with 7,127 genes, we gave every tenth gene such a description. DESeq2 then listed 709 genes instead of 14, also with no message.

**Why:** `cutWrapper.pl` splits each line at every comma and doesn't know quotation marks. The help doesn't mention this.

**Another way that works:** change the file first, with the pencil, **Datatypes** and **Convert to Datatype**. `tabular_csv.py` reads quotation marks.

**Suggested action:** let **Cut** take only tabular files, so that Galaxy changes a CSV file by itself, as it does for other tools. Or say in the help that quotation marks are ignored.

**How we know:** the scripts alone (`csv_cases.py` in `runs/sample-sheet-rnaseq/2026-12-27-explore-12/`). In Galaxy we ran **Cut** with **Comma** only on a file without such texts.

**Effect on guides:** `sample-sheet-rnaseq` tells readers to change CSV files before **Cut**.

## 38. A page made from a workflow run ignores the text that was sent with it

**Steps:** `POST /api/pages` with an `invocation_id`, a `title` and your own text as `content`.

**Expected:** A page with this text, or an error that says that the two don't go together.

**Seen:** Status 200. The page holds the report of the run, and the text is gone without a message. `create_page` in `lib/galaxy/managers/pages.py` replaces `content` with the report whenever there is an `invocation_id`. A `PUT` to the new page then takes the text.

**Effect on guides:** none in the interface, which makes the copy first and edits it afterwards. It matters to agents and scripts. The route of `notebook-to-workflow` in Orbit (`docs/ORBIT.md`) says so.

## 39. The job of an import is "ok" when a download in it failed

**Steps:** Import a nested collection of 14 links with `POST /api/tools/fetch` while the server with the files answers one of them with 504.

**Seen:** The job ends as `ok` with exit code 0 and empty error output. Only the collection says what happened: `populated_state` is `failed`, the message names the link, and it has no elements. Seen four times on 2026-12-28 with Zenodo, for a different file each time.

**Effect on guides:** people see the red collection. Agents and scripts that wait for the job take the import for a success. The routes in Orbit ask for the state of the collection.

**Also seen in a browser** on 2026-12-28 during the [fly pilot](../runs/fly-copper-rnaseq/2026-12-28-explore-1/findings.md). Pasted Table previewed eight pairs correctly. An ENA transfer ended with IncompleteRead. The fetch job succeeded but the collection showed zero pairs and “Failed to fetch collection element(s)”. Local upload of verified files worked.

**A single file fails where people see it.** On 2026-12-29, 4 of 12 separate imports from ENA failed on the first try. The jobs were `ok`, but each of those datasets was red and gave the reason, such as `IncompleteRead(57783691 bytes read, 3070851 more expected)`. So Galaxy doesn't keep a file that was cut short. In a collection, one such file loses all the others, and the import has to start again.

## 40. Editing a paired sheet with an existing collection

In the fly run, single-clicking a Condition cell before typing could lose the edit. Double-clicking, typing the condition, using Tab for Replicate and Batch_1, then Enter kept all values. Check the visible rows before Build and compare the exported table afterwards. A complete keyboard-only route still needs testing.

## 41. Reloaded STAR reference appears in the picker but outputs lose the genome

On a disposable server, start with one index in `rnastar_index2x_versioned`. Append another index and its chromosome sizes after startup. Reload that table and `__dbkeys__`. The form offers the new reference. STAR reads the correct directory, yet its outputs show `?` as the database. The genome coverage steps then fail with “Parameter 'input1': Unspecified genome build, click the pencil icon in the history item to set the genome build”.

The [yeast pilot](../runs/yeast-oxygen-rnaseq/2026-12-28-explore-1/findings.md) hit this with sacCer3. The wrapper gets the output dbkey from a data table. [FromDataTableOutputActionOption](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/lib/galaxy/tool_util/parser/output_actions.py#L290-L320) saves its options on initialization. A fresh server process starting with the same two rows applied sacCer3 correctly. A server with the index already installed may never encounter this.

## 42. A compressed Ensembl annotation triggers a type warning after a successful upload

In the [airway pilot](../runs/airway-paired-rnaseq/2026-12-28-explore-1/findings.md), upload `Homo_sapiens.GRCh37.75.gtf.gz` through the workflow's gene annotation input with type `gtf`. Expand the green history item. Galaxy warns that the file does not appear to be of that type, yet shows the GRCh37.p13 header, about 2.9 million lines and nine columns. The uploaded content matched the decompressed source byte for byte. Both analyses succeeded. The guide gives checks specific to that file before the reader continues.

## 43. The proposed layout for phones: what two guides ran into

Seen on [#25498](https://github.com/galaxyproject/galaxy/pull/25498) at `1ba3d60718f`, in Chromium with an emulated phone of 412 by 839 pixels. `docs/PHONE.md` says how. Both guides can be done from start to end. Most important first:

- **A dataset list in a notebook cell is cut off.** In a notebook, add **Embedded Dataset as Table** below a longer cell and open the list under **Select a History Dataset Id:**. It opens upward, and the cell shows only its lowest three entries. The others can't be reached by scrolling. The pull request gives `.cell-wrapper-content` in `CellWrapper.vue` `overflow-x: auto`, and CSS then makes `overflow-y` `auto` too, so the cell clips the list. **Way round it:** type a part of the name.
- **Edited reports of a workflow run look empty.** Open a run, then **Report**, **Edit** and **Create Report**, save it and click **Preview**. Below the buttons there is nothing. The list behind **View Existing Reports** is empty too, although the report is there. In `WorkflowInvocationState.vue`, the pull request gives the area of the tab `flex: none` on a phone, and the parts inside that take "the height that is left" get none (`.page-items` in `HistoryPageList.vue` has `flex: 1 1 0`). The report that Galaxy makes itself shows well. **Way round it:** turn the phone sideways, if it is then at least 768 pixels wide. Three or four lines fit.
- **The box for a pasted sample sheet is wider than the screen on both sides.** `PasteData.vue` has `min-width: 576px`. The box begins 75 pixels left of the screen, where nobody can scroll, so the start of every line is out of reach. The text before it and the button beside it are cut off too.
- **The table of a sample sheet has no room.** Four columns share 216 of 412 pixels, 54 each. No header shows a letter, "mut" shows as "m…", and names show one letter. `useAgGrid.ts` fits all columns into the width. A smallest width for each column, with scrolling, would solve it. **Way round it:** widen the column by its edge, which is 8 pixels wide.
- **One tap on a cell of that table doesn't bring up a keyboard,** only a second one does.
- **The numbered steps above the wizard run off the right edge,** and "Fill sheet" is one letter long (`GenericWizard.vue`).
- **The menu of a text cell is small.** The three dots are 22 by 20 pixels, and "Paste" 34 by 20. It comes from the Ace editor.
- **Hints stay after a tap** and can cover the next button, as after **Create new history**, or **Save** in a notebook. A real phone may behave differently.

The first two are new with the pull request. It doesn't touch the files behind the four about the sample sheet.

## 44. Text typed into a new report can disappear while Galaxy loads it again

**Steps:** Open a workflow run, then **Report**, **Edit** and **Create Report**. Type as soon as the text appears.

**Expected:** The text stays.

**Seen:** If the server answers slowly, the stored report replaces what was typed. There is no message, and **Save** is gray, because "there are no changes to save". Our script ran into it once on a busy computer, on `1ba3d60718f` of `dev` with #25498. We then held back one of the two answers for 3 seconds. The text was gone both times. Without a delay it stayed.

**Cause:** The browser asks for the new report twice, about 0.1 seconds apart. `loadPageById` in `pageEditorStore.ts` puts each answer into the editor without looking whether the text has changed. `PageEditorView.vue` calls it when it opens. The function is the same in `release_26.2` at `fe84c387a65`, but we tried it only on `dev`.

**Suggested fix:** load the report once, or leave the editor locked until the last answer is in.

## 45. BEDTools either-side overlap can include a pair that touches at one end

**Steps** — In BEDTools Intersect intervals `2.31.1+galaxy1`, use the two synthetic peak lists from the [guide proposal](https://github.com/jmchilton/galaxy-field-guides/issues/13). Select the output with the original A and B rows and the overlap length. Set the A fraction to 0.5 and enable **A OR B**. Leave the B fraction empty.

**Seen on Galaxy 26.2.rc1** — The job finished green with seven rows. One A interval ends where its B interval starts. The output contains that pair with an overlap length of zero. Setting both fractions to 0.5 returned the five predicted pairs, all with at least one base of overlap. The nine-column pair table was labeled BED. Its last column is an overlap length, so inspect it as a table.

**Cause** — The [Galaxy wrapper](https://github.com/galaxyproject/tools-iuc/blob/cac0a26705bc20c444a43710daa036594f01ccb7/tools/bedtools/intersectBed.xml#L37-L48) omits `-F` when B is blank. In BEDTools 2.31.1, the [default B fraction](https://github.com/arq5ix/bedtools2/blob/v2.31.1/src/utils/Contexts/ContextBase.cpp#L36-L39) is zero and the [either-side test](https://github.com/arq5ix/bedtools2/blob/v2.31.1/src/utils/FileRecordTools/Records/Record.cpp#L184-L228) lets a touching pair meet that default. Give both sides positive thresholds and check the pair IDs and lengths.

## Already reported

- A blank row, or a row without a link, ends a workbook import with no message: [#25538](https://github.com/galaxyproject/galaxy/pull/25538)
- Memory use grows with the width of the sheet: [#25539](https://github.com/galaxyproject/galaxy/pull/25539)
- Names, headers and other cells that are only numbers or dates fail in Excel workbooks: [#25540](https://github.com/galaxyproject/galaxy/pull/25540)

We ran the guide's broken sheets with all three merged, and they did what they say. See `runs/workbook-import/2026-12-26-explore-2/findings.md`.
