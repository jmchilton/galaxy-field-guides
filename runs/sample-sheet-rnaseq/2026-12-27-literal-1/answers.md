# Answers

## Q1 (section 1): reads of CHD1 in mut samples
Zero, or nearly zero (a few stray reads at most), if the whole gene is deleted.

## Q2 (section 4): sign of CHD1 change with wt as reference
Negative: CHD1 is deleted in mut, so it is lower than in the wt reference.

## Q3 (section 5): are the samples in order?
Yes. wt rows have 15.9 and 28.0 reads of CHD1 (YER164W), mut rows have 0 and 0, as predicted. Every row says "no other sample" under "same numbers as", so no file was loaded twice.

## Q4 (section 5): other run, wt 15.9 and 0, mut 28.0 and 0
Two samples were swapped between the groups: a deletion sample is labelled wt and a normal sample is labelled mut (e.g. conditions of SRR5085168 and SRR5085169 exchanged). Each group is then half deleted and half normal, so there is no consistent difference and the gene list is empty.

## Q5 (section 6): PHO84 more or less without CHD1, by how much?
Less. log2(FC) -1.95, so 2^-1.95 = about 0.26: roughly a quarter of the wt level (about 4 times lower).

## Q6 (section 6): how many of the 14 are higher without CHD1?
Two: YBL098W (BNA4, +1.96) and YJR148W (BAT2, +1.62). The other 12 are lower.

## Q7 (section 6): log2(FC) of PHO84 with mut as reference
About +1.95 (same size, opposite sign).

## Q8 (section 6): why is ENO2 not on the list despite a small P-adj?
The list needs both thresholds. P-adj 0.02 passes (below 0.1), but |log2(FC)| 0.26 is not larger than 0.5. The change is well supported but too small.

## Q9 (section 6): what else can an empty list mean?
Mixed-up samples or labels (check the CHD1 table); too little evidence (two replicates, few reads) to show changes that exist; or changes smaller than the chosen thresholds. Absence from the list is not evidence of no change.

## Final task (written before opening "Check your answer")
What was wrong: culture_4 had the same link as culture_2 (SRR5085167.tabular). One normal culture was in the sheet twice and SRR5085168 was missing. Corrected culture_4 to SRR5085168.
How one can see it: the same link appears twice in the lines; the first table of the report would name the other sample under "same numbers as" (and two rows would show the same CHD1 count). The names culture_1..4 hide it, and CHD1 alone fits the labels.
First table after the correction: culture_1 no_chd1 0; culture_2 control 15.9; culture_3 no_chd1 0; culture_4 control 28.0; all "no other sample".
Higher without CHD1: BNA4 and BAT2 (14 genes in total). Reference level used: control.
