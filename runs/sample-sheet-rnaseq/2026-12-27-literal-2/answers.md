# Answers (written before opening solutions)

## Section 1: How many reads of CHD1 in the mut samples?
Expect zero, or very close to zero: the gene is deleted, so there is nothing to transcribe. A few stray reads would not surprise me (mapping errors / cross-contamination).

## Section 4: With wt as reference, is the change of CHD1 positive or negative?
Negative. CHD1 is deleted in mut, so it has (almost) no reads there and is lower than in wt, giving a negative log2 fold change (likely large in size).

## Section 5, question 1: Are your samples in order?
Yes. wt rows have CHD1 reads (SRR5085167 15.9, SRR5085168 28.0), mut rows have 0 (SRR5085169, SRR5085170). "same numbers as" says "no other sample" in all four rows.
(I had predicted "zero or very few" in section 1; both mut are 0.)

## Section 5, question 2: Other run, wt 15.9 and 0; mut 28.0 and 0, all green, empty gene list. What happened?
The conditions of two samples were swapped: one deletion sample (0 reads) was labelled wt and one normal sample (28 reads) was labelled mut. Each group then mixes a normal and a deleted sample, so the groups do not differ consistently and no gene (not even CHD1) comes out significant.

## Section 6, Q1: More or less PHO84 RNA without CHD1? By how much?
Less. log2(FC) is -1.95, about a quarter of the amount in wt (roughly 3.9 times less).

## Section 6, Q2: How many of the 14 genes are higher without CHD1? Which?
Two (positive log2(FC)): YBL098W (BNA4, +1.96) and YJR148W (BAT2, +1.62). The other 12 are negative.

## Section 6, Q3: log2(FC) of PHO84 with mut as reference?
About +1.95 (same size, opposite sign).

## Section 6, Q4: ENO2 has a smaller P-adj than three genes on the list. Why isn't it on the list?
Its change is too small: log2(FC) about -0.26, whose size is below the log2 fold change threshold of 0.5 that I set in 4.2. The list needs both the P-adj threshold and the fold change threshold.

## Section 6, Q5: Empty list, "no gene changes": what else can it mean?
Samples mislabelled or swapped (a mix-up gives green jobs and an empty list); too few replicates / too little sequencing to have the power to detect changes that exist; thresholds too strict; so absence of evidence, not evidence that nothing changes.

## Final task: what is the mistake? (written before running and before opening "Check your answer")
The link SRR5085167.tabular is in two lines (culture_2 and culture_4, both control), and SRR5085168.tabular is missing. So one file is in the sheet twice. Fix: in the culture_4 line use SRR5085168.tabular (section 1: the second wt sample).

## Final task, after the run (written before opening "Check your answer")
Mistake: the sheet had the file SRR5085167 twice (culture_2 and culture_4) and SRR5085168 was not there; culture_4 should use SRR5085168.
How one can see it: the two links in the box are identical; in the report the column "same numbers as" would name the other sample (culture_2 / culture_4). CHD1 alone would not show it, since both rows are control and have reads.
First table after the correction: culture_1 no_chd1 0; culture_2 control 15.9; culture_3 no_chd1 0; culture_4 control 28.0; "same numbers as": no other sample in every row.
Higher without CHD1: two genes, YBL098W (BNA4) and YJR148W (BAT2). 14 genes in all.
