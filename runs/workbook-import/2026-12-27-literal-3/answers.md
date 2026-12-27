## Q1 (section 1: what do you expect of the GC content of the five RYC libraries?)
(written before opening the solution)
If all five are the same phage, their GC content should be nearly the same, close to the RYC genome's typical value. A library that differs would suggest something else is in it.
## Q2 (step 2.5: how many rows should the table have, how many does it have, what is missing, cause)
(written before opening the solution)
It should have 14 rows (7 libraries x forward and reverse). It has 7. The reverse read links are all missing (the table shows only the _1 files, and there is no paired indicator column). Cause: see below.
Cause (after opening the colleague's file, still before the solution): the fourth header was left as "Reverse reads" instead of "URI 2", so Galaxy ignored that column.
## Q3 (step 2.7: what if the Library column came before the Phage column?)
(written before opening the solution)
The header names decide the role (Outer / Inner List Identifier), so if the headers stay with their columns, I would expect the same grouping by phage... However the table's rule reads "Set columns A and B as List Identifier(s)", which suggests Galaxy takes the columns in order, first one outer. The page intro says "Galaxy uses the first one to make groups". My answer: Galaxy would group by library instead: seven groups of one, each holding the phage name.
## Q4 (step 3.5: do the five RYC libraries agree; which files don't fit their label?)
(written before opening the solution)
Yes, all ten RYC files are 39-40% GC, matching the RYC genome (39.0%). CKB-S1_7-LMG: forward 61% fits 61.4%, reverse 65% is higher than expected. CKB-S2_6-LMG: forward 48% and reverse 50% are both above 46.0%. So the 6-LMG files (and the 7-LMG reverse file) don't fit their label well.
## Q5 (step 4.3: which lines belong to which library; does either look like more than one phage; where could extra reads come from; what settles it)
(written before opening the solution)
The two lines with a single hump at about 63% and 66% are 7-LMG (averages 61% and 65%). The two lines with a big hump at about 46-47% plus a small one at about 63-66% are 6-LMG (averages 48% and 50%). 6-LMG looks like more than one phage: main genome CKB-S2 (46%) and a second one with high GC, probably CKB-S1 (61.4%), as a mixture in the sample or contamination between libraries. It could also be host or other DNA. Settle it by aligning the reads to the three phage genomes (and the host genome), or check the archive record.
## Q6 (step 4.4: does the record agree with what you saw?)
(written before opening the solution)
Yes. It says the sample held two phage DNAs, CKB-S1 and CKB-S2, at 11.6 : 88.4. That fits a big hump near 46% (CKB-S2) and a small one in the 60s (CKB-S1).
