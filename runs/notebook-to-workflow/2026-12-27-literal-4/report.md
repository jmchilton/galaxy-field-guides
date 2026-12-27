# Test reader report: notebook-to-workflow

## Last step reached
Stopped at step 5.1. Steps 1.1 to 4.2 (14 steps) matched their expected results. Step 5.1 failed twice:
Zenodo returned "504 Server Error: Gateway Time-out" for the basal table. Steps 5.2 onward, section 6,
the conclusions and the final task were not done or tested (of 30 steps).

## Time (wall clock, an agent driving a browser; not a human estimate)
| Section | From - to (UTC) | About |
| Sign-in and 1. Meet the data | 12:06 - 12:10 | 4 min |
| 2. Find the genes | 12:10 - 12:24 | 14 min |
| 3. Write down what you found | 12:24 - 12:27 | 3 min |
| 4. Turn into a workflow | 12:27 - 12:29 | 1-2 min |
| 5 (step 5.1 only) | 12:29 - 12:35 | 6 min, then stopped |

## Steps I had to read twice
None because of the wording.

## Departures
D1, step 5.1: upload turned red twice (504 from Zenodo). See departures.md.

## Smaller observations (not departures)
- 5.1 has no branch for a red item. "wait until it is green" is the only instruction; the reason for the
  failure is visible only by clicking the item name in the history. A line saying where to read the error,
  to try again later, and to delete the red item would have helped. A second source for the file would too.
- My guess, not tested: a reader whose retry succeeds still has red items with the identical name, which
  could be confusing when choosing inputs in 5.3.
- 2.6: the form shows "Keep the header lines: No" and the page says to leave unmentioned settings alone.
  The result still has its header (21 lines, 23 columns), as expected, but a reader may wonder.
- Tool forms often preselect the newest item, which is wrong in e.g. 2.4 (it offered Genes by direction) and
  2.6 ("with" offered Top 20 genes). The page names the right dataset each time, so following it works.

## What I did that differs from a person at the keyboard
- No spreadsheet editing was asked for up to 5.1.
- 3.2: used the page's Copy button and pasted with Ctrl+V. 3.4: typed my own two sentences.
- Small shell scripts in my folder chain ./browser commands. No API, no JavaScript in pages, no other sites
  opened (the Zenodo links were given to Galaxy to fetch).

## What I believe the result shows
Only the luminal half. From pregnancy to lactation, 1,610 genes pass the cutoff (adjusted P < 0.01 in a test
for more than a 1.5-fold change): 941 higher in lactation, 669 higher in pregnancy. Csn1s2b, a milk protein
gene, is the clearest (logFC about -8.6). In the heatmap, 17 of the 20 clearest genes are higher in
lactating luminal cells; Rbp1, Ppl and Slc39a4 are lower. The colors compare samples within a gene, not genes
with each other. It is two mice per group.
Whether basal cells change the same way I can't say: I never got the basal table. (The page's 5.5 expected
result claims 159 and 115, far fewer genes, but I did not observe that.)

## For the author
1. Give 5.1 a fallback: what a red item means, where to read why, what to do next.
2. Everything from 1.1 to 4.2 matched: tool names, versions, settings, counts, figures and labels.
