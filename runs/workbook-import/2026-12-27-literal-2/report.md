# Reader report: workbook-import

Last step reached: 4.4, then all questions and the final task ("Your turn"). Not stopped. All 20 numbered steps matched.
Spreadsheet edits (2.1 and final task) were made with short openpyxl scripts (rename.py, site.py), not a spreadsheet program. In 4.4 I opened the archive record link. I did not tick the page's "Done with step" boxes.

## Time (about 24 minutes in all, page says 1 hour)
- Before you start and section 1: 2 min
- Section 2: 5 min (import turned green in under 90 s)
- Section 3: 10 min (FastQC 4 to 5 min, MultiQC under 1 min)
- Section 4, including the Tip: 4 min
- Final task: 4 min (import about 1 to 2 min)

## Read twice
2.4, the question after 3.5, the final task.

## What the result shows
The five RYC libraries look alike: one GC hump at 39 to 40% (genome 39.0%). 7-LMG looks like one phage (hump in the low to mid 60s; reverse reads read high, which the guide puts down to sequencer errors). 6-LMG is a mixture: a tall hump near 46% (CKB-S2) and a low one at 60 to 68% (probably CKB-S1). The archive record says it holds both, 11.6 : 88.4. One hump does not prove a library is pure.

## For the author
1. 2.4: say that "Flat List" being highlighted does not matter, because Galaxy reads the structure from your headers.
2. Question after 3.5: the rounding remark makes the 40% reverse files look wrong; the solution does not address it.
3. Final task: say in the solution what to do with the Phage header. The order-of-columns rule is easy to miss.
4. 2.5: mention the orange "Name the collection" box, or say "no warning about the missing column".
5. 3.1: the new item is called "collection 1 (flattened)", not after "Libraries by phage". Correct per the page, but it looks like the wrong item. The 3.4 list also offers it "(with implicit datatype conversion)".
6. Tip after 4.3: "Per sequence GC content" is far down a 486-line file, and the opened file's title is "FastQC on dataset 28: RawData", not the sample name. Suggest searching the page.
7. "Where it works" (commit hash, "final task with the Phage header left as it is") and the run log ("See findings.md", not linked) mean nothing to a reader at that point.

See departures.md and answers.md. Screenshots are in browser-files/.
