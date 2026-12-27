## Q1 (section 1): Is Csn1s2b higher in pregnancy or lactation? Does the sign fit?
Higher in lactation. logFC is pregnant minus lactating; -8.6 is negative, so it is lower in pregnancy. Fits a milk protein.
(Answered before opening the solution.)

## Q2 (section 2): Where is Csn1s2b highest? Can you tell from the heatmap whether cells make more Csn1s2b or Egf?
Highest in lactating luminal cells (MCL1.LE, LF). No: the colors are z-scores computed per row, so they only compare samples for the same gene.
(Answered before opening the solution.)

## Q3 (section 4): If the notebook showed only the heatmap, which two tools would have no tick?
Compute and Datamash (they only feed the Genes by direction table, which the heatmap does not need).
(Answered before opening the solution.)

## Q4 (section 5): Read the whole report. Would you send it on as it is?
No. "What I found" still states the luminal numbers (1,610 genes; 941 / 669; Csn1s2b clearest). The basal tables say 274 genes pass, 115 higher in lactation and 159 higher in pregnancy, and the first gene is Igfbp6. The report also never says these results are from basal cells.
(Answered before opening the solution, but after the page had already shown the paragraph under the question that gives the answer away.)

## Q5 (section 6): Do basal cells change like luminal cells?
Mostly not, in what the tables show. 274 genes pass against 1,610; in basal cells more are higher in pregnancy (159 vs 115 higher in lactation), while in luminal cells more are higher in lactation (941 vs 669). The two top-20 lists share only Csn1s2b. (A smaller count does not by itself show that basal cells change less.)
(Answered before opening the solution.)

## Final task (Your turn), my answer before opening "Check your answer"
Changed Sort "on column" from 7 to 4 (ascending, general numeric), rewrote Question and Genes in the workflow report, reran on basal cells with Normalised counts + Basal table. Top genes: Csn1s2b (-6.07), Tnni2 (-5.83), 2610028H24Rik (-5.25) ... last Tppp3 (-2.65); all 20 higher in lactation. 274 pass, 115 higher in lactation.

