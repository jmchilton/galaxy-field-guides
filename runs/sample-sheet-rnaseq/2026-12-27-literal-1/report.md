# Reader report: sample-sheet-rnaseq

## Last step reached
The end: all 18 steps, all questions, and the final task. Its answer matched "Check your answer". Nothing blocked me, and no job failed.

## Time (approximate, about 17 minutes in all; the page says 1 hour)
- Before you start and section 1: under 1 min
- Section 2: 4 min
- Section 3 (mouse route; the keyboard route was not tested): 2.5 min
- Section 4 (workflow ran in about 2 min): 3.5 min
- Section 5: 1 min
- Section 6 and conclusions: 1.5 min
- Final task: 5 min

No spreadsheet program or script was used. In the final task I pasted with the guide's Copy button and corrected the line in the Galaxy box.

## Steps read twice
3.6 (where to type the collection name, and what to do with the default text).

## Departures (see departures.md)
1. 2.6: "(imported from uploaded file)" is cut off on the workflow card, so the expected result can't be seen there.
2. 3.6: the name box is beside "Collection Name", not under it, and is prefilled; the page doesn't say to replace the text.
3. Final task: the form is fresh, and the reference level has to be inferred (control).

## Other things noticed (not departures)
- "Where it works", usegalaxy.org.au: "...and with DESeq2 2.11.40.8+galaxy6. It has DESeq2 2.11.40.8+galaxy6." Said twice.
- "What you need" lists "Galaxy 26.2 or later" and then "An account on a server with Galaxy 26.2 or later".
- 6.1: the report's table also scrolls up and down (9 of 14 rows show at 1400x1000). The page only mentions scrolling right, and after scrolling right the GeneID column is out of view.
- 3.6: after success the small guide stays open in the form with a spinner on "Fill sheet" and greyed buttons. The page doesn't say to ignore it.
- 4.3: the box "12: Differential expression analysis" stays grey with a clock although 24 of 24 jobs are complete.

## What I believe the result shows
In these four samples the cells without CHD1 have less PHO84 RNA (about a quarter). 14 genes pass both thresholds, 12 lower and 2 higher (BNA4, BAT2). CHD1 itself reads 0 in the deletion samples, so the labels fit. It does not show that loss of CHD1 causes the changes (the phosphate genes suggest the cultures may have differed in another way), that unlisted genes don't change, or how much cultures vary.

## To the author
The page worked from top to bottom. Expected results matched exactly (41,879 lines; columns line; 15.9, 28.0, 0, 0; 14 genes; YML123C -1.95; ENO2 -0.26 and 0.02). The final task is a good test: the CHD1 check passes while the sheet is still wrong, so the reader has to look at links. Fix the three small points above.
