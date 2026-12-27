# CSV, Excel and very few genes

Galaxy `release_26.2` at `fe84c387a65`, local server, window 1280 by 800, fresh account. The workflow and the 500 genes are those of `2026-12-27-explore-3`, with nothing changed in the workflow. The files came in through the API, and Galaxy found the types of the CSV and Excel files itself. The runs were started in the browser. `results.json` has the results of each run.

## Kinds of files

| File | What Galaxy does |
|---|---|
| CSV with commas and quotation marks around every value | The form lists it as "Table.csv (as tabular)". 42 False and 158 True, and the same heatmap, byte for byte |
| Excel (`.xlsx`) | The form doesn't list it, so it can't be chosen |

## Few genes

We set the adjusted P value to 1 for all genes but the first two, the first, or none.

| Genes that pass | Genes by direction | Heatmap |
|---|---|---|
| 2 | True 2, no row for False | Drawn, with two rows |
| 1 | True 1 | **heatmap2 stops:** "`x' must have at least 2 rows and 2 columns" |
| 0 | Only the header line | **heatmap2 stops:** "Error in dimnames(x)" |

When heatmap2 stops, the report still shows both tables. In place of the heatmap is a very small broken picture. The page of the run still says "8 of 8 jobs complete.", and only the end of that green bar is red. So a reader who looks for these words alone misses the error.

## Not tried

A CSV file with semicolons, and one from R in which the first name is empty.
