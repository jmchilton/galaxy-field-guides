# One CSV file, tables of featureCounts, and the tab Debug

Galaxy `release_26.2` at `fe84c387a65`, local server, the account of explorations 9 and 10, headless Chromium. A script made the files from our four count tables, in the form that R's `write.csv` and featureCounts on the command line give them. They don't come from R or featureCounts. They came in through the API, and Galaxy found their types. **Cut**, the flat list, the sheets and the runs were made in the browser. The names of the four results of **Cut** were set through the API. The settings were those of the guide, 0.1 and 0.5, with **Count tables have header** on.

## Whole runs

| Files | What we did | Result |
|---|---|---|
| One CSV file with all samples, with quotation marks | **Cut** four times with **Comma**, `c1,c2` to `c1,c5`, four names, **Flat List** | All 24 jobs well, 14 genes. *CHD1* 15.9, 28.0, 0, 0 |
| Four tables like those of featureCounts: a line with `#`, a line with names, seven columns | **Cut** once on the collection, with `c1,c7` | All 24 jobs well, 14 genes. *CHD1* 15.9, 28.0, 0, 0 |

**Cut** left out the line with `#` and kept the names, "Geneid" and "SRR5085167.bam".

## The form of Cut

- **Delimited by** begins with **Tab** each time. With **Tab**, the result of the CSV file has the whole line in column 1 and a dot in column 2. The job was green, with no message. We didn't run the workflow on it. The teaching review of the same day did so with the script of DESeq2, which stopped.
- **From** begins with the newest table in the history. After the first **Cut**, this is the result of that **Cut** and not the large table.

## The end of a run

| Run | The page of the run | Tab **Debug** |
|---|---|---|
| Four runs without errors, one of them with a log2(FC) of 5 and one from exploration 9 | "24 of 24 jobs complete." | No |
| Both heatmaps failed | "24 of 24 jobs complete.", with a red end of the green bar. Two red items in the history (`24-of-24-with-two-failed-jobs.png`) | **Yes** |
| Four runs of exploration 9 that had stopped early | "Invocation scheduling failed", with "7 of 13" or "8 of 16 jobs complete" | No, also an hour later |

So the tab alone isn't enough. From the source, it needs a run whose jobs have all ended, and here some were paused.

The guide's workflow leaves out the heatmaps if fewer than two genes are on the list. For the run with failed heatmaps we took a copy without this rule and a log2(FC) of 5, so that only *CHD1* was left. We haven't seen a late step of the guide's own workflow fail.
