# Answers

## Section 1 question (GC content of the five RYC libraries)
I expect the five RYC libraries to have about the same GC content as each other, because libraries from the same phage come from the same genome, which has its own typical value. A library that differs from the others may be mislabeled or mixed with something else.

## Step 2.5 question (count the rows; which files are missing; cause)
7 rows, but there should be 14. The seven reverse read files are missing. Cause: in the colleague's file the fourth header is still "Reverse reads" instead of "URI 2", so Galaxy did not take that column as links.

## Step 2.7 question (Library column before Phage column)
Galaxy makes the groups from whichever identifier column comes first, so the library would be the outer level: seven groups (one per library), each containing one phage-named element with a pair. The grouping by phage would be lost.

## Section 3 question (do the five RYC libraries agree; which files don't fit their label)
Yes, the five RYC libraries agree: all ten files are 39-40% GC, matching 39.0%. CKB-S1 forward (61%) fits 61.4%; CKB-S1 reverse (65%) is somewhat high. CKB-S2 does not fit well: 48% forward and 50% reverse against a published 46.0%. So my answer is both CKB-S2 files (and possibly the CKB-S1 reverse file). The page has not said how big a difference counts.

## Section 4 question (which lines are which; more than one phage; source; what settles it)
The two lines with one tall hump near 63-66% are 7-LMG (averages 61% and 65%). The two with a tall hump near 46-48% plus a low hump near 63-67% are 6-LMG (averages 48% and 50%). So 6-LMG looks like more than one thing: most reads fit CKB-S2 (46%), some are GC-rich. The extra reads could come from CKB-S1 (61.4%, the other LMG sample, e.g. cross-contamination) or from another source such as bacterial host DNA. The GC plot can't decide. Comparing the 6-LMG reads with the CKB-S1 genome (mapping or assembly) would settle it.

## Section 4 question after step 4.4 (do the records agree with what you saw)
Yes in direction. The 6-LMG record says it contained two phage DNAs, CKB-S1 and CKB-S2, at 11.6 : 88.4. I saw a large hump at CKB-S2's GC and a small GC-rich hump where CKB-S1 sits. 7-LMG's record has no description and its plot shows one hump. The record is the researchers' statement; it does not say how the ratio was measured, and my GC plot does not itself show the extra reads are CKB-S1.

## Final task plan (written before opening "Check your answer")
Rename Library -> Inner List Identifier, Forward reads -> URI 1, Reverse reads -> URI 2, Isolation site -> Outer List Identifier, and move that column to the front (first list identifier makes the groups). Leave Phage, File type, Collection date as they are. Expect Libraries by site with 2 groups: Bise, Okinawa (5 pairs) and Sesoko, Okinawa (2 pairs).
