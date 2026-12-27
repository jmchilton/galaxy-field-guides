# Answers
## Q (section 1): how do the five RYC average GC contents compare?
Answer (before opening solution): They should be very similar, within a percentage point or so of each other, because they are all labeled as the same phage and so the same genome. A library that differs clearly would suggest contamination or a wrong label.

## Q (step 2.5): which files are missing, and why?
Answer (before opening solution): The table has 7 rows instead of 14, so all seven reverse-read files are missing. The colleague's file still has the header "Reverse reads" (not renamed to URI 2), so Galaxy does not treat that column as links to import.

## Q (step 2.7): what if the Library column came before the Phage column?
Answer (before opening solution): Galaxy would group by library first (the outer list would be the seven libraries, each containing one phage sub-list), so seven groups of one instead of three phage groups.

## Q (section 3): do the RYC libraries agree; which files are further from published than any RYC file?
Answer (before opening solution): Yes, all ten RYC files read 39-40% (published 39.0%), so the largest RYC gap is 1.0 point. Further off than that: CKB-S1 reverse (65.0 vs 61.4, 3.6), CKB-S2 forward (48.0 vs 46.0, 2.0) and CKB-S2 reverse (50.0 vs 46.0, 4.0). CKB-S1 forward (61.0, 0.4) is not.

## Q (section 4): which lines belong to which library; more than one phage; source; proof?
Answer (before opening solution): The two lines with one tall hump at about 63-66% are 7-LMG (averages 61 and 65). The two with a tall hump at 46-48% plus a low hump at about 62-68% are 6-LMG (averages 48 and 50, pulled up by the extra reads). 6-LMG looks like a mixture: mostly CKB-S2 plus some reads from a high-GC genome, most plausibly CKB-S1 (7-LMG, same host LMG strain series), e.g. carry-over in the lab. The plot alone cannot prove it: it shows only GC content, not which genome the reads come from.

## Q (after 4.4): do the records agree with the humps?
Answer (before opening solution): Yes. The 6-LMG record's Description says it contained DNA of two phages, CKB-S1 and CKB-S2, in the ratio 11.6 : 88.4, matching a tall CKB-S2 hump and a small high-GC hump. The 7-LMG record (CKB-S1) has no Description line and names one phage, consistent with its single hump (though a missing line is not proof of purity). The record's ratio is the researchers' own statement, not something I verified from the plot.
