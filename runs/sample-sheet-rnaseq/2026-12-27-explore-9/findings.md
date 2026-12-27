# Count tables of other kinds, in Galaxy

Galaxy `release_26.2` at `fe84c387a65`, local server, a new account, headless Chromium. The tables came in through the API with the type found by Galaxy, as collections. The three tools, the sheets and the runs were made in the browser. The settings were those of the guide, 0.1 and 0.5. `runs.json` has each run with its settings, its sample check and its first 14 genes. The tables come from exploration 8.

## Whole runs

| Sheet made from | **Count tables have header** | Result |
|---|---|---|
| Both `mut` tables sorted by name | on | All 24 jobs well, no message, **3,616 genes**. *CHD1* 15.2, 26.5, 12.7, 15.8 |
| The same after **Remove beginning** (1) | off | Stops, see below |
| The same after **Remove beginning** and **Sort** | off | 14 genes. *CHD1* 15.9, 28.0, 0, 0 |
| Tables like those of STAR | off | No message, **an empty list**. *CHD1* 0 in all four. Two jobs for the heatmaps were skipped |
| The same after **Remove beginning** (4) and **Cut** (`c1,c2`) | off | 14 genes |
| Six made-up donors, before and after, `~ Replicate + Condition` | on | 315 genes, 296 of them really changed, as with the script |
| CSV files | on | 14 genes. The form took the sheet as it was |
| Excel files (`.xlsx`) | on | Stops. The text of the red item is "invalid multibyte string" and unreadable signs |

Three more runs stopped at Sample sheet table, because our script typed before the table was there and left conditions empty. The check of the workflow for empty conditions found them.

## When the genes differ

The page of the run says "Invocation scheduling failed because step 22 requires a dataset created by step 19, but dataset entered a failed state." Three items in the history are red: DESeq2 result file, DESeq2 Plots and DESeq2 Normalized Counts. A click on the name of any of them shows a small box. Below "primary factor: Condition" and a line it says "Gene IDs (first column) differ between files."

## The tools on a collection

- The icon with the folder (**Dataset collection**) beside the input offers all collections. The result is one new collection with the same names of samples.
- **Remove beginning** starts with 1 line, and **Cut** with `c1,c2`.
- **Sort** starts with **Numerical sort** and **Descending order**. This also gave all four tables one order here. We recommend **Alphabetical sort**, because it compares the names themselves. Both were tried on the tables, and only the second in the workflow.
- Galaxy took the tables like those of STAR for the type bed. Nothing depended on it.
- **An Existing Collection** opens a list of names without their numbers. The newest is at the top. A click on a name leads straight to the table.
- The new sheet is called like the collection, with "(as sample sheet)" behind it, and was chosen in the form.

## One table with all samples, from R

The first line has one name fewer than the others. Galaxy shows it as it is, so SRR5085167 stands above the genes and SRR5085168 above the counts of SRR5085167 (`names-one-column-too-far-left.png`). **Cut** with `c1,c3` gave a table with the name SRR5085169 and the 27 reads of *CHD1* that belong to SRR5085168. There is no message. A reader who names the results after these headers mixes up all samples.

## Not seen

Real tables of STAR, a semicolon in place of the comma in a CSV file, and a collection made by hand from the results of **Cut**.
