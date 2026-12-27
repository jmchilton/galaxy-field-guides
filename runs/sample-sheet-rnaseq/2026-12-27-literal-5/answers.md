# Answers

## Section 1 question (CHD1 reads in mut samples)
Few or none: the gene is deleted, so there should be essentially no reads of CHD1 (perhaps a handful from mapping noise).
(Written before opening the solution.)

## Section 4 question (sign of CHD1 change with wt as reference)
Negative: CHD1 is deleted in mut, so it is lower in mut than in the reference wt.
(Written before opening the solution.)

## Section 5 question 1 (are your samples in order?)
Yes. CHD1 (YER164W) fits in every row: wt 15.9 and 28.0, mut 0 and 0. No sample has the same numbers as another ("no other sample" in all four rows).
(Written before opening the solution.)

## Section 5 question 2 (other run: wt 15.9 and 0, mut 28.0 and 0, empty gene list)
Two samples were swapped between the groups: one wt sample and one mut sample have each other's condition (the 28.0 one is really wt, the "wt" one with 0 is really mut). Each group is then half wt and half mut, so there is no consistent difference between the groups and no gene passes. Galaxy cannot detect this, so all jobs are green.
(Written before opening the solution.)

## Section 6 questions (before opening solutions)
PHO84 more or less without CHD1? Less: log2(FC) -1.95, so about a quarter (about 4 times less).

How many of the 14 are higher without CHD1, which? Two: YBL098W (BNA4, 1.96) and YJR148W (BAT2, 1.62). The other 12 are negative.

log2(FC) of PHO84 with mut as reference? +1.95.

## Section 6, ENO2 (before opening)
Its change is too small: |log2(FC)| 0.26 is below the threshold of 0.5 set in the form. A gene must pass both thresholds.

## Section 6, empty list (before opening)
It can mean that samples were mixed up (groups no longer differ), or that there is too little evidence (few replicates, few reads) to detect changes, or that the thresholds are too strict. It does not show that no gene changes.

## Final task (written before running, before "Check your answer")
Mistake: SRR5085167 is in the sheet twice (culture_2 and culture_4); SRR5085168 is missing. Changed the last line (culture_4) from ...SRR5085167.tabular to ...SRR5085168.tabular.
Still to ask: that culture_4 really is the SRR5085168 sample (is that the right file for that culture?), and which culture is which file generally.
Colleague's first table (predicted): culture_1 no_chd1 0 no other sample; culture_2 normal about 16, same numbers as culture_4; culture_3 no_chd1 0 no other sample; culture_4 normal the same about 16, same numbers as culture_2.
Reference level: normal. With no_chd1 as reference a positive change would mean higher in normal cells (lower without CHD1).

### Final task: message to the colleague (after the run, before "Check your answer")
The sheet used SRR5085167 twice (culture_2 and culture_4) and left out SRR5085168. I changed culture_4's line to SRR5085168; please confirm that culture_4 is that file, and check which file belongs to which culture.
Your own first table will have shown (predicted, see above) culture_2 and culture_4 with identical CHD1 numbers, each naming the other under "same numbers as"; cultures 1 and 3 with 0 and "no other sample".
The first table now: culture_1 no_chd1 0; culture_2 normal 15.9; culture_3 no_chd1 0; culture_4 normal 28.0; all "no other sample".
Reference level: normal. With no_chd1 as reference, positive would mean higher in normal cells than without CHD1.
Higher without CHD1: BNA4 and BAT2 (14 genes in total, the other 12 lower).
