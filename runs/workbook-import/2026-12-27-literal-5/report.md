# Reader report: workbook-import

## Last step reached
All 20 steps (1.1 to 4.4), every question, and the final task ("Your turn", Libraries by site). Nothing blocked me.
No departures from the page (see departures.md; the single entry, at 4.3, was my own tool's mistake and is withdrawn).

I had no spreadsheet program. I made the edits with openpyxl scripts: rename.py (step 2.1) and bysite.py (final task).

## Time (wall clock, approximate, automated reader, so not a human estimate)
- Before you start and section 1: 2 min
- Section 2: 5 min (the import finished within about 70 s)
- Section 3: 6 min (FastQC done within about 2 min, MultiQC within 45 s)
- Section 4: 4 min
- Final task: 5 min (its import took between 90 s and 3.5 min)
The page's waiting estimates held.

## Steps read twice
None because of unclear wording. 2.4 and 3.4 are the densest (several actions and cautions in one paragraph).

## What I believe the result shows
The five RYC libraries look alike (one hump, 39-40% GC; published genome 39.0%). 7-LMG has one hump; its reverse reads average higher (65%) than forward (61%), which the page puts down to read errors.
6-LMG has two humps and looks like a mixture, mostly CKB-S2 with some higher-GC DNA, probably CKB-S1. The plot alone cannot prove the source; the archive record for 6-LMG states the sample held both (11.6 : 88.4).
One hump does not prove a library is pure.

## Things to tell the author (all minor)
1. 2.8: the expected result lists "CKB-S1, CKB-S2 and RYC"; the screen shows RYC, CKB-S1, CKB-S2 (the sheet's order). Harmless, but matching the screen order would be easier to check.
2. 4.3: the plot title still says "14 lines" with four lines shown. 4.2 says so, 4.3 does not repeat it.
3. 4.3 and its question: the four lines carry no names on screen. The question can be solved from the averages as intended, but the solution names a line (CKB-S2_6-LMG_forward) without saying that pointing at a line shows its name (I did not try it).
4. 1.2: no expected result; fine for me, as "Login" was obvious.
5. 3.3: the choice "FastQC / Falco" is below the visible part of the list; "scroll down in it" was needed and was there. Good.
6. The 2.5 mistake exercise, the 2.6 row check and the final task worked well. The final task's answer matched exactly (2 groups: 5 pairs and 2 pairs).
