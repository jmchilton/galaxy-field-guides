# Reader report: notebook-to-workflow

## Last step reached
All 29 steps (1.1 to 6.6), all questions, and the final task. Nothing stopped me. Every number in the expected results matched.

## Time per section (agent time, including screenshots and waiting; from the clock, approximate)
| Section | Minutes |
|---|---|
| 1 | 3 |
| 2 | 14 |
| 3 | 4 |
| 4 | 1.5 |
| 5 | 6 (about 2.5 of it the workflow run) |
| 6 | 3.5 |
| Limits, own data, final task | 6.5 |
| Total | about 38 (page says 2 hours) |

## Steps I had to read twice
- s6.4: a check, a link forward to "The limits", and a long note about the report being a copy, all in one step.
- Section 6 question: where the luminal "table" is.

## What I believe the result shows
With the same cutoff (adjusted P < 0.01, test for more than 1.5-fold), 1,610 genes pass in luminal cells and 274 in basal cells between day 18.5 of pregnancy and day 2 of lactation. In luminal cells most are higher in lactation (941 of 1,610); in basal cells most are higher in pregnancy (159 vs 115). The 20 with the smallest P values share only Csn1s2b. This does not show that basal cells change less, or that they make milk (luminal cells may be in the basal samples). Ranked by size of rise instead of P value, the basal list starts Csn1s2b, Tnni2, 2610028H24Rik.
A workflow from a notebook refreshes tables and figures, repeats typed text word for word, and fills both inputs with the newest file until you correct it.

## For the author
1. The answer to the section 5 question is printed, visible, just below the closed Solution ("A new run refreshes the tables... it doesn't warn you"). Move it into the solution or after section 6's steps. (departures.md, browser-files/guide-q5.png)
2. The heading "6. Make the report true" also gives that answer away.
3. s6.4 under the section 6 question gives part of the interpretation before the reader has settled an answer.
4. Section 6 question: "beside the heatmap in section 2" points to names in a picture, not a table.
5. "About this guide" lists about a dozen near-identical "replay run: pass. The steps have changed since" entries. A reader learns nothing from the repeats, and they bury the one useful note.
6. s5.2 "blue triangle" is a white triangle on a blue button (trivial).
What worked: exact versions, the Compute field vanishing, the label-by-label form settings, the input check in s5.3, and the expected results. All behaved as written.

## How I departed from a human reader
- Helper shell scripts around ./browser. Toggle switches clicked by their visible label.
- Report template in the final task replaced by filling the whole text box; no spreadsheet edits were needed.
- I printed sections of the page whole, so I could see text below a question before answering. While checking the Copy button at s3.2 a search also showed me two lines of the section 5 solution early.
- I did not tick the step checkboxes.
