# Empty and misspelled conditions in the form, and a validator that didn't help

Galaxy `release_26.2` at `fe84c387a65`, local server, headless Chromium at 1400 × 1000. Each sheet was made in the run form as in section 3: four pasted links, then the cells typed by hand.

## With a validator for Condition

The first draft of version 4 had a validator that refuses an empty condition and one with a space beside it.

| Sheet | After **Import** |
|---|---|
| Right | Imported, with the line "Columns: Condition: wt, mut · Replicate: 1, 2" |
| One condition empty | "Failed to create sample sheet collection for supplied input. Unknown error encountered while running your data import job, this could be a server issue or a problem with the upload definition.." |
| `mut` with a space after it | The same words |

Our message, "Type a condition, without a space before or after it", appears nowhere. **All conditions and replicates that were typed are gone,** and a sheet with 0 datasets stays in the history (`validator-refuses.png`). A reader would look for the fault in the server. So the validator is out again.

A workflow with neither validator nor default value took a sheet with an empty condition, so the validator is the cause.

## Version 4 as it is now, without the validator

| Sheet | Line below the first input | Run |
|---|---|---|
| One condition empty | "Condition: wt, mut · Replicate: 1, 2", as if nothing were missing | Fails. Sample sheet table is red |
| `mut` with a space, once | "Condition: wt, mut , mut · Replicate: 1, 2" | Fails. Sample sheet table is red |
| `WT` once | "Condition: wt, WT, mut · Replicate: 1, 2" | Fails. Three red items. The text starts with "primary factor: Condition", and the table of samples follows |
| All conditions empty | "Columns: Replicate: 1, 2" | Not run |
| Nothing filled in | No line. The input has a green tick | Not run |

In the three runs the page of the run said "Invocation scheduling failed because step 22 requires a dataset created by step 19", named Parse parameter value below it, and had a button **Rerun**. So steps 3.6 and 4.3 are right for version 4. A single empty cell can't be seen in the line below the input. Step 3.4 asks for all four rows, and the run stops if one is missed.

The server gave no answer from about 07:26:30 to 07:27:35 and went on by itself.

## Other sentences of the page, tried with version 4

- **The Copy button.** The page was built and opened in Chromium. Its button above the colleague's table, then Ctrl+V in the box of **Pasted Table**: the same text, with all 15 tabs. The grid has four right rows.
- **"Download this as spreadsheet…"** The file, filled in by a script (openpyxl) and brought back with "Already have a completed workbook? Upload it here.", gave the right grid and was imported.
- **The gene for the check left on `none`,** with SRR5085167 used twice, started through the API: the first table says "no gene chosen" and still names the two samples as each other's double.
