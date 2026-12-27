# Test report: sample-sheet RNA-seq guide

## Last step reached
The end: all 18 steps (2.1 to 6.2), all questions, the final task and its "Check your answer".
No departures (see departures.md). No download failed and no job failed.

## Time (agent; wall clock, UTC 17:27 to 17:50, about 23 minutes; page says 1 hour)
| Part | Minutes |
| --- | --- |
| Intro and section 1 | under 1 |
| 2. Annotation and workflow | 4 |
| 3. Sample sheet | 3 |
| 4. Choose and run | 4.5 (run about 4) |
| 5. Check samples | 1 |
| 6. Read the genes | 2.5 |
| Conclusions, own data | under 1 |
| Final task | 8 (run about 3; page says about 15) |

## Steps read twice
- 3.4: "Press Tab only once in each row", followed by the actual instruction. The warning comes before the action it warns about.
- 4.3 expected result: 24 jobs, "20 of 20", and the gray box are a lot for one expected result. It was accurate: the page passed through "16 of 20" and "19 of 20" before 24.
- Final task: the mouse path, keyboard path and failed-download path are interleaved before the reference level and the settings.

## How it was done (where a tool differs from a person)
- No spreadsheet used or needed. The final-task correction was made in the Galaxy paste box by refilling the whole text with one digit changed (SRR5085167 to SRR5085168 on the culture_4 line).
- The five task lines came from the page's Copy button and Ctrl+V; tabs survived.
- The four links in 3.3 were typed into the box rather than copied.
- The workflow file box and some Galaxy buttons were clicked by screen position, a limit of the test browser. The browser saved the download as rnaseq-sample-sheet.ga (hyphens).
- In 6.2 I first clicked the wrong eye icon (the row below). My own mistake.
- I did not tick the "Done with step" boxes.

## What I believe the result shows
In these four samples, cells without CHD1 have less RNA of several genes, most strongly PHO84 (about a quarter,
log2 FC -1.95, P-adj about 8e-11), with the labels consistent with CHD1 reads (15.9 and 28.0 in wt, 0 in mut).
14 genes pass the thresholds; 2 (BNA4, BAT2) are higher without CHD1. It does not show that loss of CHD1 causes
the changes (the phosphate-starvation genes hint that the cultures may have differed in phosphate), and two
replicates per group say little about variation or about genes not on the list.

## What I would tell the author
- Every instruction, label and number I checked matched: 41,879 lines, 24 jobs, the check table, 14 genes,
  first and last gene, ENO2 -0.26 / 0.02, the "Columns:" lines.
- The final task can be solved by reading the five lines: lines 2 and 4 carry the same link. I saw it before
  doing anything in Galaxy, so it did not test whether I would use the check table to find a mistake. The
  follow-up bullets (what their report said, reference level) did make me think.
- Not verified: the colleague's "13 genes, one higher", their 15.1 reads, the PHO84 normalized counts in the
  solution to the reference-swap question, and the keyboard-only path.
