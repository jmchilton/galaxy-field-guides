# Report: sample-sheet-rnaseq

**Last step reached:** all 18 steps (2.1 to 6.2) and the final task. No departures.

## Time per section (agent, wall clock; about 21 minutes in all)
| Part | Time |
|---|---|
| Before you start, section 1 | under 1 min |
| Section 2 | about 4 min |
| Section 3 | about 3 min |
| Section 4 | about 4 min, about 3 of them waiting for the run |
| Section 5 | under 1 min |
| Section 6 | about 1 min |
| Conclusions, own data, final task | about 8 min, about 4 of them waiting |

**Steps I had to read twice:** none.

**What I did differently from a person:** used no spreadsheet program. In the final task, instead of editing one digit in the paste box, I replaced the box's content with the same five lines, one file name changed (`browser-files/final.tsv`). I did not tick the "Done with step" boxes.

## What I now believe the result shows
- In these four samples, cells without CHD1 have about a quarter as much PHO84 RNA as wild type (log2 -1.95, P-adj about 8e-11).
- 14 genes pass P-adj < 0.1 and |log2 FC| > 0.5; two are higher without CHD1 (BNA4, BAT2), twelve lower.
- The CHD1 counts (15.9 and 28.0 in wt, 0 in mut) fit the labels; a swap within a group would not show.
- It does not show that the loss of CHD1 causes the changes (phosphate supply is one possible other difference), nor that unlisted genes are unchanged. Two replicates and 5% of the reads are thin evidence.

## For the author
Nothing blocked or confused me. Smaller points, none of which stopped me:
1. Final task, "what the last two columns of the first table said in their own report (work it out without another run)": one can work out that culture_2 and culture_4 name each other and have equal CHD1 numbers, but not the value. I said about 16; the answer says 15.1 and explains why. The question could say the exact number isn't needed.
2. Final task: the mistake (the same link twice) is visible on reading the four links, so it can be found before using anything from section 5. The questions after the run are what test the rest.
3. 6.1 expects "14 genes": the report shows no count, so the reader counts rows in a scrolling box.
4. "Time: 1 hour" may be generous; the waiting for the two runs was about 7 minutes. I can't judge a person's reading speed.

**Not verified by me:** the colleague's "13 genes, one higher" and the 15.1 (I did not run the wrong sheet), the gene counts 2,756 / 2,963 / 5,734 in the conclusions, the keyboard-only path, the failure recoveries, and the "Use your own data" paths (I only checked that the "Diagnostic plots from DESeq2" link is in the report and downloads a PDF).
