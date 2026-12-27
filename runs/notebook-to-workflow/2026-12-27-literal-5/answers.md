# Answers (written before opening each solution)

## Q1 (section 1) Csn1s2b: higher in pregnancy or lactation? Does the sign fit?
Higher in lactation. logFC is pregnant minus lactating, so about -8.6 means much lower in pregnancy.
The sign fits: it carries the plan for a milk protein, which is expected when the gland is making milk.

## Q2 (section 2) Where is Csn1s2b highest? Can you tell whether cells make more Csn1s2b or Egf?
Highest in the lactating luminal samples (MCL1.LE and MCL1.LF). No: each row is z-scored against its own
average, so the color compares a gene with itself across samples, not one gene with another. The values in
the Cut item (or AveExpr) would be needed, and even these are not corrected for gene length as far as the page says.

## Q3 (section 4) If the notebook showed only the heatmap, which two tools would have no tick?
Compute and Datamash: they lead only to Genes by direction, which the heatmap does not depend on.

## Q4 (section 5) Would you send this report on as it is?
No. The tables and heatmap are the new basal results (159 False + 115 True = 274 genes; first gene Igfbp6),
but "What I found" is my typed text from the luminal run: 1,610 genes, 941 higher in lactation, Csn1s2b
clearest. All of that is wrong here, and it says "luminal cells". The report also never says that these are
basal cells.

## Q5 (section 6) Do basal cells change like luminal cells?
No, as far as these tables show. Far fewer genes pass in basal cells (274 against 1,610). Most that pass are
higher in pregnancy (159 of 274), while in luminal cells most are higher in lactation (941 of 1,610). Of the
20 names, only Csn1s2b is in both lists. A doubt: with two mice per group, a smaller count of passing genes
could partly be noisier data, so it is not proof that fewer genes change.

## Final task (plan written before opening "Check your answer")
In the workflow, change Sort from column 7 to column 4 (logFC), still General numeric sort, ascending, because
negative logFC means higher in lactation. Filter (c8<0.01) stays. Correct the Question and Genes sentences in the
workflow report (no smallest P values, no results). Run on the basal table with Normalised counts. In the run's
report, write the basal results from its tables.

## Final task, result (checked against "Check your answer" afterwards)
Matched: Sort column 4; first three Csn1s2b, Tnni2, 2610028H24Rik; last Tppp3; 159 and 115. Both reports' text
was corrected (workflow report and this run's copy), with "of those genes" and the luminal-cells caveat.
