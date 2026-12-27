# Version 3 of the workflow, and the words that had not been tried

Galaxy `release_26.2` at `fe84c387a65`, local server. Four runs of version 3 in the account of the earlier explorations, three through the API and one with the mouse, and a few looks at the screen in headless Chromium at 1400 × 1000. `state.json` holds the three histories with these runs.

## The runs

| Run | Result |
|---|---|
| The right sheet | 24 jobs, all finished. The first table shows 15.9, 28.0, 0 and 0, and "no other sample" four times. 14 genes. All tables are identical to those of `2026-12-27-explore-1` |
| SRR5085167 used twice, under the names SRR5085167 and SRR5085168 | 24 jobs, all finished, no message. The first table shows 15.1, 15.1, 0 and 0, and names the two samples as each other's double. 13 genes, only BNA4 higher |
| The reference spelled `WT` | DESeq2 stops, eight jobs wait for it, and the run fails |
| The same, started again with **Rerun**, the reference corrected and `CHD1` typed as the gene | The first table says "gene not found" in all four rows |

The first two took 133 s each, from the start to the last job.

## What the page said, and what happened

| The page | In Galaxy |
|---|---|
| "Click **Results for all genes**. It opens in a new tab" | **Wrong.** The links in the report download a file. The table can be seen with the eye icon of *Annotated DESeq2 results table* in the history. ENO2 is the twelfth gene there |
| "Open Diagnostic plots from DESeq2" | It downloads a PDF. Its first page is as described: one point for each sample, with its name (`plots-right-run.png`). The two `mut` samples lie together, and the two `wt` samples are on the other side, further from each other |
| "Click the triangle (**Run workflow**)" | The card has two. The small one beside the star opens a menu (`workflow-card.png`) |
| Type a replaced name again | Works, and keeps the other cells |
| After a failed run, open the form again | Works. The newest sheet and the annotation are already chosen |
| Correct the lines in the box of **Pasted Table** | Works. It is a text box |

## Other ways, tried and not used

- **Back**, then **Next**, brings back a replaced name and empties the whole table. Typing the name again is better.
- **Rerun** works from a failed run too, with every input filled in. The button at the top is called **Rerun Workflow** at first, and **Run Workflow** as soon as an input is changed. The history of that run has to be the current one. Otherwise nothing seemed to happen in five seconds.
