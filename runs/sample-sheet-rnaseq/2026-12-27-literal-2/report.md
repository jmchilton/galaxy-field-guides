# Reader report: sample-sheet-rnaseq

Last step reached: the end. Steps 2.1 to 6.2, every question, and the final task. I was never stopped.

## Time per section (wall clock, approximate; an agent, not a person)
- Before you start and section 1: under 1 min
- Section 2 (steps 2.1-2.6): about 4 min
- Section 3 (3.1-3.6): about 2 min
- Section 4 (4.1-4.3): about 3 min, of which the run was about 2 min
- Section 5: about 1 min
- Section 6: about 1.5 min
- Final task: about 5 min, of which the run was about 2 min
- Total: about 17 min. The page says 1 hour.

## Steps read twice
None.

## Departures
None. One friction point at 6.1 (see departures.md): the table's column headings scroll out of view.

## How I did some things
- I have no spreadsheet program, and no step needed one.
- 3.3: the browser tool filled the box with the four links (not the Copy button).
- Final task: I used the page's Copy button and Ctrl+V. To correct the line I had the browser tool replace the whole box
  with the same text, one digit changed (culture_4: SRR5085167 -> SRR5085168).
- 2.6 and 3.4: real mouse clicks at screen positions, as a person would.
- I did not use the keyboard-only route, so I did not test it.
- I did not run the colleague's uncorrected sheet (the page does not ask), so "13 genes, one higher" and "15.1, 15.1" are unchecked.
- "15 genes have a P-adj below 0.1" (conclusions) is unchecked.

## What I believe the result shows
In these four samples, cells without CHD1 differ from wild type in 14 genes at P-adj < 0.1 and |log2FC| > 0.5:
12 lower, 2 higher (BNA4, BAT2). PHO84 is at about a quarter of the wt level, with strong evidence.
CHD1 has reads only in wt, which supports the labels (it can't show a swap within a group).
It does not show that the loss of CHD1 causes these changes (PHO84, PHO5, VTC3 and VTC4 could reflect a phosphate
difference between the cultures), nor that unlisted genes are unchanged (small changes are filtered, many genes had too
few reads to be tested), and two replicates per group say little about variation.

## For the author
1. It works as written: every label, count and number I compared matched.
2. 6.1: the list's headings are lost on scrolling. Consider saying "scroll back up for the headings", naming the gene
   names in the question's help, or pointing to the history item (which opens in the wide view).
3. The form's own help says Replicate is optional ("with its Condition and, if you like, its Replicate"), while section 3
   says "This workflow wants the columns Condition and Replicate". It did not stop me, but the two disagree.
4. Final task: my answer matched the page's. The page rightly says either control line could be the wrong link; my fix
   (culture_4) rested on the replicate number matching section 1, which the colleague's own culture names don't guarantee.
5. The questions were answerable from what came before. The second question of section 5 and the final task made me think;
   the others largely follow directly from the text.
6. "About this guide" says no agent has followed the current version; this run is one such reading (Galaxy tools and steps
   as served on this instance).
