## Section 1 question (CHD1 reads in mut)
Zero, or close to zero (a few stray mapped reads), since the gene is deleted.
## Section 4 question (sign of CHD1 change, wt as reference)
Negative: mut has (almost) no CHD1 reads, so it is lower than in the wt reference.
## Section 5 question 1 (are my samples in order?)
Yes. CHD1 has reads in both wt samples (15.9, 28.0) and 0 in both mut samples, as predicted; "same numbers as" says "no other sample" in every row, so no duplicate.
## Section 5 question 2 (other run: wt 15.9 and 0, mut 28.0 and 0)
One wt sample and one mut sample were swapped (the labels/conditions are exchanged), so each group holds one normal and one deletion sample. The groups then look alike, the difference cancels and variance is large, so no gene passes. No program error, hence all green.
## Section 6
Q PHO84 more or less without CHD1: Less. log2(FC) about -1.95, so about a quarter (roughly 3.9 times less).
Q how many of 14 higher, which: 2: BNA4 (YBL098W, +1.96) and BAT2 (YJR148W, +1.62).
Q log2(FC) of PHO84 with mut as reference: about +1.95 (same size, opposite sign).
Q why ENO2 not on the list: its change is too small: |log2(FC)| about 0.26 is below the threshold of 0.5, even though P-adj (0.02) passes 0.1.
Q what else can an empty list mean: a mix-up (swapped or duplicated samples), too little data/too few replicates to detect real changes, high variation, or thresholds set too strictly. Absence of evidence is not evidence of no change.
## Final task: the mistake (before running)
culture_4 (normal 2) has the same link as culture_2 (SRR5085167). That file is in the sheet twice and SRR5085168 is missing. Fix: culture_4 link -> SRR5085168. Reference level: normal, so that positive means higher without CHD1.
## Final task: message to the colleague
What was wrong: culture_4 (normal) pointed to the same file as culture_2 (SRR5085167). One count table was in the sheet twice and SRR5085168 was missing; I changed culture_4's link to SRR5085168.
How one can see it: the links in the pasted table differ in one digit and two are identical; in the report's first table, "same numbers as" would name the other sample (I did not run the wrong sheet, so that part is what I expect from the column, not observed). The CHD1 check alone would not show it, since both copies are normal.
First table now: culture_1 no_chd1 0; culture_2 normal 15.9; culture_3 no_chd1 0; culture_4 normal 28.0; every row "no other sample".
Reference level: normal, so that a positive change means higher without CHD1.
Higher without CHD1: BNA4 (YBL098W, log2FC about 1.96) and BAT2 (YJR148W, about 1.62). The list has 14 genes.
