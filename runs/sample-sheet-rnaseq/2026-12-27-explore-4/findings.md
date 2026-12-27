# What a reader sees after a failed run

Galaxy `release_26.2` at `fe84c387a65`, local server, headless Chromium at 1400 × 1000. No new job was started: these are the failed runs of the trial and of `2026-12-27-explore-3`, opened again. The trial ran earlier versions of the workflow around the same inner workflow. **Version 4, with its check of the column Condition, was not run.**

| Mistake | On the page of the run | Red in the history | Text in the opened red item |
|---|---|---|---|
| Reference `WT` (version 3) | see below | three items. DESeq2 Normalized Counts was opened | "Error: Reference level 'WT' not found in factor 'Condition'. Available levels: wt, mut" (`red-item-reference.png`) |
| One `wt` typed as `WT` (trial) | the same | DESeq2 result file, DESeq2 Plots, DESeq2 Normalized Counts | Starts with "primary factor: Condition". The table of the samples comes next, and the text ends at "4 sampl". The reason isn't in it. The box shows two lines at a time, so the table needs scrolling (`red-item-condition.png`) |
| One condition empty (trial) | the same | Sample sheet table | Starts with "awk:" and two paths of the server, and ends at "fatal: not e". Neither the sample nor the reason can be read |
| A space after one condition (trial) | the same | Sample sheet table | the same |

The page of the run says, for all four (`failed-run.png`):

> Invocation scheduling failed because step 22 requires a dataset created by step 19, but dataset entered a failed state.
>
> This dataset failed: Parse parameter value on dataset 22

So it does name Parse parameter value, in a box under the message. That item is paused in the history, not red. **Rerun** stands at the top right of this page.

## Still to try

The first point was tried in `2026-12-27-explore-5`.

- An empty condition, and one with a space, after **Import** with version 4 and pasted links.
- The same with an existing collection.
