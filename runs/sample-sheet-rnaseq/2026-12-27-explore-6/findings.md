# The way back from "gene not found", and the gray box of a finished run

Galaxy `release_26.2` at `fe84c387a65`, local server, headless Chromium at 1400 × 1000, in the account of `2026-12-27-replay-7`. The text of the page is that of commit `16ff29d`.

## "Gene not found"

1. A new history with the annotation, copied from the history of the replay. The sheet was made with the steps of section 3.
2. A run with `CHD1` as the gene, in place of `YER164W`. All 24 jobs finished. The first table says "gene not found" in all four rows, and "no other sample" four times.
3. The recovery of section 5, as written: from the report, **Workflows** in the bar on the left, then the blue button on the card. The new form held CHD1 samples and Yeast gene annotation already. Section 4 was done again, with `YER164W`.
4. The first table shows 15.9, 28.0, 0 and 0, and the list has 14 genes, as on the page.

The recovery is right.

## The gray box

The box "Differential expression analysis" in the diagram of the run was gray with a clock each time:

| When | Seen in |
|---|---|
| As the page said "24 of 24 jobs complete" | Both runs of this exploration |
| 1 and 3 minutes later, without a reload | The second run |
| After a reload | The second run (`gray-box.png`) |
| 6 to 10 minutes after the end, opened anew | The three runs of the replay |

It never finished. Galaxy's source agrees: the box stands for a workflow inside the workflow, whose state stays "scheduled" when it is done, and the diagram draws "scheduled" like "queued" (`useInvocationGraph.ts`). The page says that the box "can stay gray", which is true, but "stays gray" would be too. The page wasn't changed.
