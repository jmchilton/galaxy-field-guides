# Answers (each written before opening the solution)

## Q1 (section 1): Csn1s2b - higher in pregnancy or lactation? Does the sign of logFC fit?
Higher in lactation. It is a milk protein, and logFC is pregnant minus lactating, so a value of
about -8.6 means much lower in pregnancy than in lactation. The sign fits. (About 2^8.6, roughly 390-fold.)

## Q2 (section 2): Where is Csn1s2b highest? Can you tell whether cells make more Csn1s2b or Egf?
Highest in the lactating luminal samples MCL1.LE and MCL1.LF (the reddest cells in its row).
No, you can't compare the two genes from the colors: each row is z-scored on its own, so a color only
says how a sample compares with that gene's average. To compare amounts you would have to look at
the numbers in the Cut table (and even those are per-gene log2 values).

## Q3 (section 4): If the notebook showed only the heatmap, which two tools would have no tick?
Datamash and Compute. Galaxy follows the heatmap back through its inputs: heatmap2 - Cut - Join -
Select first - Sort - Filter - the two inputs. Compute and Datamash only lead to Genes by direction.

## Q4 (section 5): Would you send the report on as it is?
Not answered. I stopped at step 5.1, so there was no report to read. I saw the question but did not open its solution.
