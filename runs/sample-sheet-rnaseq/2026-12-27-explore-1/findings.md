# The first run of the workflow, and what mistakes do to it

Galaxy `release_26.2` at `fe84c387a65`, local server, one new account, everything through the API. The interface hasn't been tried. `state.json` holds the right run, `mistakes.json` the answers to each mistake, and `times.json` the jobs of the right run.

## The right run

`~ Condition`, reference `wt`, thresholds 0.1 and 0.5. All 23 jobs ended with `ok`, including the import of the four count tables.

| | Galaxy | Expected before the run |
|---|---|---|
| PHO84, log2(FC) and P-adj | −1.9538, 7.907e-11 | −1.95380, 7.906e-11 (test of #1583); −1.954 to −1.9501 worked out without Galaxy |
| TEF4, log2(FC) and P-adj | −0.58477, 0.0974 | −0.58476, 0.0973 (test of #1583); −0.5896 to −0.5731 worked out without Galaxy |
| PHO84, normalized | 210.500, 180.364, 48.641, 52.433 | 210.5, 180.364, 48.641, 52.433 |
| CHD1, normalized | 15.887, 27.987, 0, 0 | 15.887, 27.987, 0, 0 |
| Genes without an adjusted p-value | 4,356 of 7,127 | 1,393 without reads and 2,963 with too few |
| Genes with P-adj below 0.1 | 15 (2 up, 13 down) | at most 15 |
| Genes on the list | **14** (2 up, 12 down) | unknown |
| CHD1 on the list | **yes**, −7.18, P-adj 0.0031 | unknown |

- At 0.05 the list would have 12 genes (counted from the full table, not run). TEF4 and BAT2 drop out.
- **CHD1's −7.18 isn't a measured ratio.** Its `mut` reads are 0 and 0, so the ratio has no limit. DESeq2 reports the number at which its fit stopped, with a standard error of 1.6. "About 145 times lower" would be wrong. The page has to say so, because CHD1 is the gene that the reader looks at first.
- **The adjusted p-value isn't quite the same with `mut` as reference.** For PHO84 it is 8.06e-11 instead of 7.91e-11, and its standard error 0.2570 instead of 0.2569. The outline said that it stays the same. Nobody has looked for the cause.
- One gene on the list has no name (`NA`): snR54, a small nucleolar RNA.
- The columns of `DESeq2 Normalized Counts` are not in the order of the sheet. The reference group comes first. With `mut` as reference they are SRR5085169, SRR5085170, SRR5085167, SRR5085168. A reader has to go by the name, not the position.

## Time and memory

| Job | Running in the first run (range in the seven complete runs) |
|---|---|
| Import of four count tables | 12 s (10 to 19 s) |
| DESeq2 | 26 s (24 to 34 s) |
| Volcano Plot | 18 s (18 to 27 s) |
| Every other job | 3 to 6 s (at most 16 s) |

- The gene annotation took 24 s to import, once.
- From the start of the workflow to its last result: 177 s. About 90 s of that was a pause of the server, see below. The six other complete runs took 98, 112, 117, 157, 170 and 222 s. They got slower while other projects used the machine, with a load of 10 to 15. So about two minutes when the machine is quiet, and jobs mostly wait for each other: only three run at once.
- Highest memory of a container: DESeq2 804 MiB (661 without the file cache), Volcano Plot 290, heatmap2 144, all others at most 60. Measured in the runs with mistakes, not in the first one, where the measurement failed.
- **The server stopped answering for 90 seconds once**, from 03:02:54 to 03:04:24. One request had no answer after 60 seconds. DESeq2 had ended a minute before the server came back. Another session extracted a workflow at that moment. The cause is unknown. In the runs after it, no answer took longer than 3 seconds.

## Mistakes that stop with a message

| Mistake | Where it stops | Message |
|---|---|---|
| One `wt` typed as `WT` | DESeq2 | "Factor 'Condition' has 3 levels: wt, WT, mut", in the middle of a long log |
| Reference `WT` | DESeq2 | "Reference level 'WT' not found in factor 'Condition'. Available levels: wt, mut" |
| Empty condition | our check | "Sample SRR5085169 has no Condition. Fill in the sample sheet and run again.", inside a technical error of awk |
| Space after a condition | our check | "The Condition of sample SRR5085168 starts or ends with a space.", the same way |
| Empty reference | the run is refused | "Enter one of the conditions in your sample sheet, without quotes …" |
| **Count tables have header** set to **No** | DESeq2 | "counts matrix should be numeric, currently it has mode: character". It doesn't mention the header |

## Mistakes that Galaxy accepts

Every job is green or skipped, and there is no message.

| Mistake | List | CHD1 beside the conditions |
|---|---|---|
| Labels of SRR5085168 and SRR5085169 swapped | **0 genes**, no heatmaps | shows it: 15.9 and 0 in `wt` |
| SRR5085168 labeled `mut`, one `wt` left | **0 genes**, no heatmaps | shows it: 28.0 in `mut` |
| Files of the same two samples swapped, labels right | **0 genes**, no heatmaps | shows it: 15.9 and 0 in `wt` |
| All four labels swapped | the same 14 genes, **every sign turned** | shows it: 0 and 0 in `wt` |
| `mut` as reference (not a mistake if you mean it) | the same 14 genes, every sign turned | looks right, and is right |
| **The first file used for both `wt` samples** | **13 genes**, PHO84 first at −2.07 | **looks right: 15.1, 15.1, 0, 0** |

1. **An empty list looks like a result.** "No gene changes" is what a reader would write down after swapping two labels.
2. **The table of results can't show a full swap.** Its values for PHO84 are the same as with `mut` as reference, to every digit. Only the reads of CHD1 beside the conditions tell the two apart.
3. **The check of CHD1 misses a file that was used twice.** This is an easy mistake, because the four links differ in one digit. The list looks believable and is wrong: 13 genes, and two of them aren't on the right list. The trace is that two samples have exactly the same number in every row. The check has to ask for this as well.

Not tried: count tables without a header while the setting says **Yes**.

## A workflow made for a newer DESeq2

The variant with `+galaxy8` was imported while only `+galaxy7` was installed. The import succeeds. The data for the run form then says "Using version '2.11.40.8+galaxy7' instead of version '2.11.40.8+galaxy8'". In the source, `WorkflowRun.vue` shows a warning in place of the form when there is such a line. Nobody has seen it in the browser yet. The guide's own workflow has no such line.

## A fault in our own file

Galaxy refused the first import: "Invalid step UUID4". The builder made step IDs of UUID version 5, and Galaxy takes only version 4. Lint had accepted the file. Fixed in `make_workflow.py`.
