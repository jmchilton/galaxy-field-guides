# Decimal commas and other CSV files

Galaxy `release_26.2` at `fe84c387a65`, local server, window 1280 by 800, fresh account. The workflow and the 500 genes are those of `2026-12-27-explore-3`, with nothing changed in the workflow. The files came in through the API, and Galaxy found the types of the CSV files itself. The runs were started in the browser. `results.json` has the results of each run.

| Files | Result |
|---|---|
| Table of changes with decimal commas (`0,01`), text with tabs | No gene passes. Both tables of the report have only their header line. Filter gives no message that a reader of the report sees, and only heatmap2 stops |
| Expression values with decimal commas, text with tabs | **Wrong, no message:** 8 of 8 jobs green, 42 and 158, the right genes and all 12 names, but **wrong colors**. Slc34a2, for example, is highest in LE and LF, and there it is blue |
| Both files as CSV with semicolons and decimal commas, as Excel writes them in some countries | Galaxy gives them the type txt, and the form doesn't list them |
| Both files as CSV with an empty first name, as `write.csv` in R makes them | **Wrong, no message:** 8 of 8 jobs green, 42 and 158, but Join loses the line of names. The values of Csn1s2b stand where the names of the samples belong, and the heatmap has only 19 genes |

**Why the colors are wrong:** R reads `10,33` as text and not as a number. The script of heatmap2 calls `data.matrix`, which by R's documentation replaces each text by its place in the sorted list of texts in that column. These places are then drawn. This is from the script. We didn't look at the numbers inside a run.

## Text with commas in a CSV file

The CSV files of `2026-12-27-explore-5` test this too: 138 of the 500 genes have a comma in GENENAME, such as "solute carrier family 34 (sodium phosphate), member 2", and so have 11 of the first 20. All values were in quotation marks. Top 20 genes was the same as from the text with tabs, line by line. Galaxy's converter, `tabular_csv.py`, reads the file with Python's `csv` module, which respects quotation marks.

## Changing the commas in a text file

Tried later on the same day, outside Galaxy. A script replaced every comma with a point in both files with decimal commas. All numbers, IDs, gene names and sample names were then the same as in the files with points. Only commas in the long names of 138 genes had become points too, and the workflow doesn't use these.

A separator for thousands does harm: R reads `1.234.5` as text, and `1.234,5` too, so heatmap2 would draw wrong colors again. The guide's own values have none, because the largest is 17.8 on the log2 scale. Without a log, 1,065 of all the values in the full file would be above 1,000.

## Not tried

- A CSV file with semicolons and the type set to csv by hand.
- Excel and Notepad. We don't have them. That Excel can turn `9,07` into a date, and that it saves numbers as the sheet shows them, is from Microsoft's pages.
