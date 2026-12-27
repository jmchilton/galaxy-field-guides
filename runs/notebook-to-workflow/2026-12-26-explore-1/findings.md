# What happened, and what differs from the outline

Galaxy `release_26.2` at `fe84c387a65`, local server, fresh account, window 1400 by 1000. Everything was done in the interface by a script. Rows marked * were tried in other accounts, or later in this one.

## Extraction works

The two files were imported by pasting two links into **Upload** > **Paste Links/URLs**. Galaxy sends one request per link, so each file has its own upload job. **Extract Workflow** in the notebook then showed two input cards and eight tool cards, all ticked, with stars on the two tables and the heatmap. The workflow has 2 inputs, 8 connected tools and 3 labeled outputs. It ran on the basal table, 8 of 8 jobs. `state.json` holds the histories, jobs, workflow, run and reports, and the checker traces the heatmap from the image back to the two Zenodo links.

**When it doesn't work \*:** both files sent in one request, through the API. The form shows one input card for both files, **Create Workflow** is disabled, and the message is "Step labels must be unique and distinct from input names".

## The numbers

All of the outline's numbers are right. Galaxy and a calculation without Galaxy (`evals/notebook-to-workflow/independent.json`) agree.

| | Luminal | Basal |
|---|---|---|
| Significant genes | 1,610 | 274 |
| Higher in lactation / in pregnancy | 941 / 669 | 115 / 159 |
| First gene | Csn1s2b | Igfbp6 |
| Of the first 20, higher in lactation | 17 | 12 |

65 genes pass in both tables, 50 of them in the same direction. Csn1s2b is the only gene in both lists of 20.

## Different from the outline

| Outline | What Galaxy does |
|---|---|
| 4.1 The files are in two records | Record 2529926 also holds the luminal table, byte for byte the same. Both first files can come from one record |
| 4.1 Rename after the import | Names can be typed in the **Name** column before **Start** |
| 4.2 Compute | After **Yes** for the header line, the expression row disappears. **Insert Expressions** brings it back, filled in with `c3-c2` |
| 4.2 Sort | "Numerical sort" and "Descending order" are the defaults. Both have to be changed |
| 4.2 A wrong sort "may be hard to see" | It gives 20 entirely different genes, with no message (Phc3 first) |
| 4.2 Datamash labels: unverified | `GroupBy(Higher in lactation)` and `count(Higher in lactation)`. False comes first |
| 4.2 heatmap2 labels | Scaling is "Compute z-scores prior to clustering" > "Compute on rows". Names are under "Labeling columns and rows" |
| 4.3 "Add a Markdown cell" | There is none. **Heading 1** or **Heading 2** inserts a text cell, and its text can be replaced |
| 4.3 Table headings: unverified | Column numbers stand above the file's own header row and start at 0. Tools count from 1 |
| 4.4 History Graph | **"No History Graph available"** for this history. See below |
| 4.6 Editing the report: unverified | It is a plain text box. The three results are lines such as `history_dataset_as_image(output="Heatmap of top genes")` |
| 4.6 Best Practices | 4 of 5 until both inputs have a **Step Annotation**, then 5 of 5. The run form shows these texts |
| 4.7 Choosing the inputs | Both start on the newest dataset, with green ticks. See below |
| 4.8 Write the comparison in the first notebook | The run's report can be edited: **Edit** on the **Report** tab, **Create Report**, write, **Save** |

**The History Graph is empty for tools run by hand \*.** It only shows tool runs submitted through Galaxy's newer route, which needs `enable_celery_tasks` and `enable_tool_requests` on the server. Celery is off on this server. usegalaxy.org, usegalaxy.eu and usegalaxy.org.au all report `enable_tool_requests: false`, so their graphs are probably empty too (not tried). The graph of the workflow run's history is complete.

**The extraction form shows the same chain \*.** From a notebook with only the heatmap, the form leaves Compute and Datamash unticked. From an empty notebook it says "This notebook doesn't reference any outputs that map to extractable workflow steps yet."

**The run form is the biggest trap \*.** With both inputs left on the newest dataset, all 8 jobs finish, both tables are right, and the heatmap looks plausible. It shows statistics such as logFC, AveExpr and t in place of expression values.

## Mistakes made on purpose *

| Mistake | What Galaxy shows |
|---|---|
| Compute with **No** for the header line | A red job, with an error about 'ENTREZID' |
| Filter with 0 header lines | The header row is gone, no message |
| Select first without "Dataset has a header" | 19 genes, no message |
| Datamash without "Sort input" | 742 groups, no message |
| Join without "Keep the header lines" | The same result |
| Clustering left on | Samples and genes in another order, no message |
| Heatmap left on PDF | The Image cell says "This dataset does not appear to be an image". The extraction and the second run still work |
| Luminal finding left in the report | "941 of the 1,610 significant genes in luminal cells" under a basal table that says 115 |

More of these, made by following the whole route, are in `evals/notebook-to-workflow/wrong_states/`.

## Keyboard *

Tried with Tab, Shift+Tab, Enter, arrows and Space, page by page. We didn't finish the whole guide that way.

- **Reachable, with a visible focus:** the upload panel up to **Start**, the notebook icon, the extraction form, the run form, and the report's **Edit** button. The cards under **Upload** and the lists in tool forms show no clear focus.
- **Lists in tool forms:** type the start of the option, then Enter. Pressing Enter first closes the list.
- **A notebook text cell is a trap.** Tab types spaces, and neither Shift+Tab nor Escape leaves it.
- **Way round:** write text in **Text** view, where Tab moves on. In **Editor**, press Escape after inserting a cell, pick the dataset, then go back with Shift+Tab. The list of cells stays open until Escape.

## Time

A script needed 48 s for the import, 202 s for the eight tools, 33 s for the notebook, 12 s for the extraction, 20 s for the report, 144 s for the second run and 10 s for the last text. A reader needs far longer. This says only that waiting for Galaxy is a small part.
