# Answers (written before opening solutions)

## Q section 1: Is Csn1s2b higher in pregnancy or in lactation? Does the sign of logFC fit?
Higher in lactation. logFC is pregnant minus lactating, so about -8.6 means pregnant is much lower
(about 2^8.6, ~390 times). Yes, it fits: a milk protein gene should be higher when the mouse gives milk.

## Q section 2: Where is Csn1s2b highest? Can you tell from the heatmap whether cells make more Csn1s2b or Egf?
Highest in the lactating luminal samples, MCL1.LE and MCL1.LF. No, the heatmap can't tell which gene is made
more: each row is z-scored against itself, so a color only compares samples within one gene.

## Q section 4: If the notebook showed only the heatmap, which two tools would have no tick?
Compute and Datamash. They only lead to Genes by direction; the heatmap comes from Cut, Join, Select first,
Sort, Filter and the two input files.

## Q section 5: Would you send this report on as it is?
No. The tables and heatmap are new (basal), but "What I found" is the old luminal text: it says 1,610 genes, 941
higher in lactation, Csn1s2b changes most clearly. The basal tables show 159 + 115 = 274 genes, 115 higher in
lactation, and Igfbp6 first. Also neither the title nor the question says which cell type the report is about.

## Q section 6: Do basal cells change like luminal cells?
(Note: I had already seen the text of step 6.4, "the number of genes can't show that", when I answered, because
I printed the whole of section 6 at once.)
Not in the same way, as far as these lists go: fewer genes pass (274 against 1,610), fewer than half of them are
higher in lactation (115 of 274, about 42%, against 941 of 1,610, about 58%), and the two lists of 20 share only
one name, Csn1s2b. This does not show that basal cells change less: with two mice per group a smaller count can
come from noise, and the top-20 lists are a small slice.

## Your turn (done in Galaxy before opening "Check your answer")
Changed Sort "on column" from 7 to 4 (kept General numeric sort, Ascending: most negative logFC first), rewrote
Question and Genes in the report template, ran on basal cells, wrote findings in the run's report.
Top of the list: Csn1s2b (-6.07), Tnni2 (-5.83), 2610028H24Rik (-5.25). 274 pass, 115 higher in lactation.
