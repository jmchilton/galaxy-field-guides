# Answers (written before opening each solution)

## Q1 (end of section 1)
Higher in lactation. logFC is pregnant minus lactating, so -8.6 means lactation is higher (2^8.6, a few hundredfold). It fits: the gene carries the plan for a milk protein, and the gland makes milk when lactating.

## Q2 (end of section 2)
Highest in LE and LF, the two lactating luminal samples (red). No, the heatmap cannot say whether there is more Csn1s2b or Egf: colors are z-scores within each row, so they compare a gene only with itself. For that you would need the numbers (the Cut table), and even those are not obviously comparable between genes.

## Q3 (end of section 4)
Compute and Datamash. They only lead to Genes by direction, which the notebook would then not show. The heatmap needs Filter, Sort, Select first, Join, Cut and heatmap2.

## Q4 (end of section 5)
No. "What I found" was typed by me about the luminal cells and was copied unchanged: it says 1,610 genes pass, 941 higher in lactation, Csn1s2b changes most clearly. The tables above show 274 genes (159 False + 115 True), 115 higher in lactation, and the top gene is Igfbp6. Also the title and text never say that these results are for basal cells.

## Q5 (section 6, after 6.3)
Not in the same way, as far as these tables go. Basal: 274 genes pass (115 higher in lactation, 159 lower; more go down than up). Luminal: 1,610 pass (941 higher in lactation; more go up than down). Of the 20 basal names (Igfbp6, Mrgprf, 1500015O10Rik, Atp2b4, Myof, Wif1, Micall2, Creb5, Krt19, Ccdc153, Gjb3, Csn1s2b, Ddit4, Tnni2, Pdzd3, Ak1, Serpinf1, Skil, Cpxm2, Naaa) only Csn1s2b is in the luminal list. Fewer genes passing a cutoff does not by itself prove that basal cells change less, and a gene missing from the other top 20 may still change there.
