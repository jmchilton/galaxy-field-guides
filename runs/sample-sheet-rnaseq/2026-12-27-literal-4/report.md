# Report: sample-sheet-rnaseq

## Last step reached
6.2, all questions, and the final task. All 18 numbered steps worked and every expected result I checked matched. I was never stopped. No step failed in Galaxy. I did not tick the page's "Done" boxes.

## Time per section (agent time, from the clock; a person will be slower)
- Before you start, sign-in, section 1: about 1 min
- Section 2 (history, annotation, workflow): about 4 min
- Section 3 (sample sheet): about 2 min
- Section 4 (settings and run): about 2.5 min, mostly the run
- Section 5 (check samples): under 1 min
- Section 6 (genes): about 1 min
- Conclusions and own data: under 1 min
- Final task, including a second run: about 5.5 min
- Total: about 16 min (the page says 1 hour, plus about 15 min for the final task)

## Steps read twice
None.

## How I worked
No spreadsheet was edited. In the final task I used the page's Copy button, pasted into the box, and changed one digit with the keyboard. I changed the SRR number on culture_4's line from 5167 to 5168 before the first import, so I never saw the faulty report.

## What I believe the result shows
In these four samples, the cells without CHD1 have a different RNA level for a small set of genes: 14 pass adjusted p < 0.1 and |log2FC| > 0.5, 12 lower and 2 higher (BNA4, BAT2). The clearest is PHO84, about a quarter of the wild-type level. CHD1 has reads only in wt, so the group labels fit. It does not show that loss of CHD1 causes these changes (the phosphate genes suggest the cultures may have differed in another way), that unlisted genes are unchanged, or how much cultures vary (two per group, 5% of the reads).

## For the author (in order of use)
1. Final task: the reader corrects the sheet in the box before running, so never sees "same numbers as" report a duplicate. The most distinctive check of the report is only described in the solution ("Before the correction..."). If seeing it matters, ask the reader to run the faulty sheet, or to predict what the first table would show.
2. Final task: the text does not prompt the reader to notice that either of the two duplicate lines could be the wrong one. Consider asking "Which line would you change, and how can you know?"
3. Step 3.3: after Next, the view can land at the bottom of the table, with the headers and first row off screen and Import about where Next was (1400x1000 window). A word about scrolling up would help. A double click there might import an unfilled sheet (not tried).
4. Step 6.1: "14 genes" has to be counted by hand by scrolling inside the table, as no count is shown. It was correct.
5. The rest was unusually exact: labels, expected results, numbers and the gray box in the run diagram all matched.

## Departures
See departures.md (two, both minor).
