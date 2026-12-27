# The sample sheet builder in the workflow run form

Galaxy `release_26.2` at `fe84c387a65`, local server, one new account, headless Chromium at 1400 × 1000 and once at 1280 × 800. The report and the rerun form were seen in the first run of `2026-12-27-explore-1`. **No workflow ran.** `state.json` holds the account at the end.

## Five routes to the same sheet

| Route | How the files get their names | Result |
|---|---|---|
| **Pasted Table**, links only, then type Condition and Replicate in the grid | Galaxy takes them from the links | The grid is right. Imported only with empty conditions |
| **Pasted Table**, whole table with a header | From the table | The grid is right. Not imported |
| "Already have a completed workbook? Upload it here." with a tab-separated file, keyboard only | From the file | Right, imported |
| "Download this as spreadsheet and fill it in outside of Galaxy.", fill in two columns, "Upload it here." | From the links | The grid is right. Not imported |
| **An Existing Collection** | From the collection | Right, imported. The last button is **Build** instead of **Import** |

After **Import** the sheet is chosen in the form, and a line below it says `Columns: Condition: wt, mut · Replicate: 1, 2`. This took 19 s by keyboard, from Enter to "Sample sheet collection successfully created!".

**Links only is the best route for the page.** A name can't stand beside the wrong file, and a link that was pasted twice shows as `SRR5085167.tabular_2`. With names from a table, a repeated link can't be seen: the grid cuts the links off long before the digit that differs.

## Mistakes that give no message

1. **Tab leads to the names.** From Replicate, Tab goes to **Element identifier** of the next row. A reader who types straight on (`wt`, Tab, `1`, Tab, `wt` …) overwrites the names of samples 2 to 4. A small message, "Invalid value for column "Replicate".", came only because a text landed in a column for numbers. Picture: `tab-overwrites-names.png`. Two ways that work: click Condition in each row, or press Tab twice.
2. **An uploaded table without a header loses its first sample.** A pasted one keeps all samples and loses the conditions and replicates (`reviews/2026-12-27-galaxy-1.md`, point 2). In an uploaded file, the first line is always read as the header. The grid then has three rows. The names in the header aren't compared: `Group` in place of `Condition` was accepted.
3. **A file with spaces instead of tabs gives an empty grid,** "No Rows To Show". The server answers with an error 400, and the page doesn't show it.
4. **Back empties the grid.** After **Back** and **Next**, typed conditions are gone.
5. **Empty conditions are accepted,** with a green tick. Only the values in the line "Columns:" are missing.

## With the keyboard only

The cards of the source page can't be reached with Tab. The link "Already have a completed workbook? Upload it here." can: from **Create**, press Enter, then Tab four times and Enter. After the file is chosen, Tab twice leads to **Import**. All inputs of the form follow with Tab, and Shift+Tab leads back up to **Run Workflow**, which was enabled. It wasn't pressed.

Enter on that link sometimes opened no file dialog (5 of 10 tries) in a browser window that had been in use for some minutes and crashed soon after. In new windows it worked in all 6 tries. We think that the old window was the reason, and didn't look further.

## The report and the rerun form

- The table of genes is wider than the page. P-adj and Gene name appear after scrolling to the right, and GeneID is then out of sight.
- "Results for all genes" opens in a new tab.
- The volcano plot and the heatmap are PDF files. The browser of our tests has no PDF viewer and leaves the frames empty. The server sends both files.
- While the server doesn't answer, the links of the report read "Path: undefined was not found!". They came right after loading the page again.
- **Rerun** opens the form with every input filled in, and they can be changed. The button is then called **Rerun Workflow**. If another history is open, Galaxy first asks to change it.

## DESeq2 `+galaxy8` on a server that has only `+galaxy7`

The variant of the workflow with `+galaxy8` was imported without a message. Its run form shows only a warning ("… may contain tools which have changed since it was last saved or some other problems have been detected") with a link to the editor, and no inputs. This is what the outline expected from the source. So the guide keeps `+galaxy7`.

We compared the two versions by reading the difference between the wrappers. It concerns a target level, which the guide doesn't set, and quotes in the names of levels. There is no doubt about a number, so nothing more was tested.

## What the numbers in the results table mean

Read in the wrapper of `+galaxy7` and recalculated from the results table of the first run, without Galaxy.

- **The P value tests for any change at all.** The wrapper calls `results()` without `lfcThreshold` or `altHypothesis`. All 5,734 P values equal a two-sided test of log2(FC) ÷ StdErr against 0.
- **P-adj covers 2,771 genes.** It is the Benjamini-Hochberg adjustment over the genes that DESeq2's filter on the average count left in. 2,963 genes with reads were too low for it and have `NA`, and 1,393 have no reads.
- **0.1 and 0.5 are filters after the test.** Neither value reaches DESeq2. The list holds rows with P-adj below 0.1 and log2(FC) above 0.5 or below −0.5.
- **ENO2 shows the second filter:** P-adj 0.0215, log2(FC) −0.26, not on the list.

## Two samples as one, in the first trial's results

With SRR5085167 used twice, the list has 13 genes, and only BNA4 is higher in `mut`. In the right analysis, BNA4 and BAT2 are. The final task uses this difference.
