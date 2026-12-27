# Answers
## Q1 (section 1): how many CHD1 reads in mut samples? (written before opening solution)
About zero. The gene is deleted, so no transcripts can come from it. Perhaps a handful of stray/mismapped reads, but essentially 0, against hundreds or thousands... in wt.

## Q2 (section 4): sign of the CHD1 change with wt as reference? (written before opening solution)
Negative: mut has essentially no CHD1 reads, so it is lower than wt; a positive fold change means higher than the reference.

## Q3 (section 5): are the samples in order? (before solution)
Yes. CHD1 is 15.9 and 28.0 in wt and 0 in both mut, as predicted; every row says "no other sample", so no duplicates.

## Q4 (section 5): other run, wt 15.9 and 0, mut 28.0 and 0; list empty. What happened? (before solution)
The labels were swapped between one wt and one mut sample (the conditions do not belong to the files): the file with 28.0 (a real wt) is labelled mut and a real mut (0) is labelled wt. Each group then mixes wt and mut, so within-group variation is huge and no gene comes out significant.

## Q5 (section 6): PHO84 more or less without CHD1? (before solution)
Less: log2(FC) about -1.95, so about a quarter as much (roughly 3.9 times less).

## Q6: how many of the 14 are higher without CHD1? (before solution)
Two (positive log2(FC)): YBL098W (BNA4) and YJR148W (BAT2).

## Q7: log2(FC) of PHO84 with mut as reference? (before solution)
About +1.95.

## Q8: ENO2 has a smaller P-adj than three listed genes; why not on the list? (before solution)
Its change is too small: log2(FC) about -0.26, smaller in size than the 0.5 threshold. A gene needs both P-adj < 0.1 and |log2FC| > 0.5.

## Q9: two other things an empty list can mean (before solution)
(1) The samples were mixed up or mislabelled, which hides real changes. (2) The experiment had too little evidence to show the changes (few replicates, few reads, noisy data), or the thresholds were too strict.

## Final task (written before opening 'Check your answer')
(written before the run finished and before opening "Check your answer")
- Wrong: SRR5085167 is pasted twice (culture_2 and culture_4), SRR5085168 is missing. Changed the culture_4 line to SRR5085168. Ask: is culture_4 really SRR5085168, or is it culture_2 that should be (which culture is which file)?
- Their first table: culture_1 0, no other sample; culture_2 about 15.9, same numbers as culture_4; culture_3 0, no other sample; culture_4 about 15.9, same numbers as culture_2.
- Reference: normal. With no_chd1 as reference a positive change would mean higher WITH CHD1.
- First table now: culture_1 no_chd1 0; culture_2 normal 15.9; culture_3 no_chd1 0; culture_4 normal 28.0; all 'no other sample'.
- Higher without CHD1: YBL098W (BNA4) and YJR148W (BAT2); 14 genes listed in all.
