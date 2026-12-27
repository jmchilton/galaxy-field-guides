## Q1 (after 1.3): GC content of the five RYC libraries
They carry the same phage label, so they should all have about the same GC content, the value typical of the RYC genome. A library that differs would be suspect (mislabeled or mixed).
## Q2 (step 2.5): rows expected and shown, what is missing, cause
Expected 14 rows (two per library); the table has 7, one per library. The reverse-read links are missing. Cause: the colleague left the header "Reverse reads" instead of renaming it to URI 2, so Galaxy did not use that column.
## Q3 (step 2.7): what if Library came before Phage in the sheet?
Galaxy takes the first identifier column as the outer level (the page says "Galaxy uses the first one to make groups"), so the collection would be grouped by library: seven outer lists, each holding one phage with its pair. No useful grouping by phage. (Unsure whether column position or the Outer/Inner header text decides, given the renamed headers.)
## Q4 (after 3.5): do the five RYC libraries agree; which files don't fit their label?
Yes, the RYC files agree: all ten are 39% or 40%, matching 39.0% (B-VC reverse and S-VC reverse show 40.0%, slightly above the "up to 39.9%" reading, but close). CKB-S1 (7-LMG): forward 61% fits 61.4%; reverse 65% is high. CKB-S2 (6-LMG): 48% and 50% against 46.0% are both too high, so 6-LMG does not fit (reverse of 7-LMG also doesn't fit).
## Q5 (after 4.3): which lines belong to which library; more than one phage; where could extra reads come from; what settles it
By the averages: the two lines with a single hump at about 63 and 66 percent are 7-LMG (average 61 and 65). The two lines with a tall hump at 45-49 and a low one at 60-68 are 6-LMG (average 48 and 50). 6-LMG looks like more than one genome: CKB-S2 (46%) plus something at about 63-67%, probably CKB-S1-like (61.4%). 7-LMG looks like one. The extra reads could be from CKB-S1 (co-isolated in the sample or cross-contamination in the lab), or from host DNA. Settle it by mapping/aligning the reads to the published genomes (or assembling them), and reading the sample records.
## Q6 (after 4.4): does the record agree with what you saw?
Yes. The record says the sample contained DNA of two phages, CKB-S1 and CKB-S2, at 11.6 : 88.4. That fits a tall hump near 46% (CKB-S2) and a low one near 60-68% (CKB-S1).
## Final task: Libraries by site (my answer before opening the solution)
Moved "Isolation site" to the first column and renamed it Outer List Identifier; Library -> Inner List Identifier; Forward/Reverse reads -> URI 1 / URI 2; left Phage, File type, Collection date. Result: a nested list with 2 collections (Bise, Okinawa with 5 pairs; Sesoko, Okinawa with 2 pairs).
