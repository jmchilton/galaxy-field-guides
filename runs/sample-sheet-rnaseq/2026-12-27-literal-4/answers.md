# Answers (written before opening each solution)

## S1 Question (CHD1 reads in mut)
Zero, or close to zero: the gene is gone, so there is no CHD1 RNA to sequence.

## S4 Question (sign of CHD1 change with wt as reference)
Negative: mut has none or very little CHD1, so it is lower than in the reference wt.

## S5 Question 1 (are samples in order?)
Yes. CHD1 (YER164W) is 15.9 and 28.0 in the wt rows and 0 and 0 in the mut rows, which fits the prediction. No sample has the same numbers as another ("no other sample" in all four rows).

## S5 Question 2 (other run: wt 15.9 and 0, mut 28.0 and 0, empty list)
Two samples have swapped condition labels (or files): the real wt sample with 28.0 reads was labelled mut, and a real deletion sample (0 reads) was labelled wt. So each group is a mix of one wt and one deletion sample, the groups do not differ consistently, and no gene passes the thresholds.

## S6 Question PHO84 more or less without CHD1?
Less. log2(FC) is about -1.95, so about a quarter as much (2^-1.95 = 0.26, roughly 3.9 times less).

## S6 Question how many of the 14 are higher without CHD1?
Two: YBL098W (BNA4, log2FC about 1.96) and YJR148W (BAT2, about 1.62). The other 12 are lower.

## S6 Question PHO84 log2(FC) with mut as reference?
About +1.95 (same size, opposite sign).

## S6 Question why is ENO2 not on the list?
Its change is too small: log2(FC) about -0.26, below the threshold of 0.5 in size. A gene must pass both the adjusted p-value and the fold change thresholds.

## S6 Question what else can an empty list mean?
Too little evidence to detect changes (only two samples per group, few reads), thresholds that are too strict, or mixed-up or mislabelled samples. Not having found a change is not the same as there being none.

## Final task (to the colleague)
What was wrong: the line for culture_4 pointed to SRR5085167.tabular, the same file as culture_2. It should be SRR5085168.tabular. So one wild-type sample was in the sheet twice and the other was missing.
How one can see it: the same link appears on two lines of the sheet (only the names and replicate numbers differ). The first table of the report would show "same numbers as" the other sample and identical CHD1 reads for culture_2 and culture_4. I saw this in the sheet and corrected it before running, so I did not see the faulty report itself.
First table now: culture_1 no_chd1 0; culture_2 normal 15.9; culture_3 no_chd1 0; culture_4 normal 28.0; "no other sample" in every row.
Reference level: normal, so that a positive change means higher without CHD1.
Higher without CHD1: BNA4 (YBL098W) and BAT2 (YJR148W), of 14 genes on the list; the other 12, including CHD1 and PHO84, are lower.
