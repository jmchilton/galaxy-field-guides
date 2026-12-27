# The workflow with files of other shapes

Galaxy `release_26.2` at `fe84c387a65`, local server, window 1280 by 800, fresh account. The workflow is the one that replay 20 extracted, before the final task changed it. We changed its settings in the workflow editor, by the names in the table of "Use your own data".

The files are cut from the guide's own: the first 200 and the last 300 genes of the luminal table, and the expression values of the same 500 genes. The right answer is 42 False and 158 True. `results.json` has the settings of every job, both tables and the values behind each heatmap.

| Files | Settings | Jobs | Genes by direction | Heatmap |
|---|---|---|---|---|
| 8 columns, 12 samples | The guide's | 8 of 8 green | 42 and 158 | 20 genes, 12 samples. The others are compared with this one |
| 10 columns (Chr and Length added at the end) | The guide's | 8 of 8 green, no message | **Wrong:** 19 rows, chr1 to chr19 | **Wrong:** 12 columns, but the first two are SYMBOL.1 and GENENAME. LE and LF are missing |
| The same 10 columns | Datamash `11` twice, Cut `c2,c14-c25` | 8 of 8 green | 42 and 158 | The same picture, byte for byte |
| 7 columns (no GENENAME), 2 columns about the gene and 6 samples. The IDs are called ENTREZID in one file and GeneID in the other | Filter `c7<0.01`, Compute `c3<0`, Datamash `8` twice, Sort `6`, Cut `c2,c10-c15`, **Keep the header lines** on Yes | 8 of 8 green | 42 and 158 | The same 20 genes and the same values for the 6 samples |
| Gene IDs in column 2 of the table and column 3 of the values, gene name in column 1 | Join `2` and `3`, Cut `c1,c12-c23` | 8 of 8 green | 42 and 158 | The same picture, byte for byte |

The last run was started through the API, because our script couldn't scroll in the list of datasets. Its settings were changed in the editor like the others.

## What a reader sees with 10 columns and nothing changed

Nothing warns them. The report looks finished: the title, the text, two tables and a heatmap with 20 gene names. The 20 genes are the right ones, because Filter and Sort read columns that are still in place. Two things give it away, and the page names both: Genes by direction has other rows than False and True, and the heatmap doesn't name all samples. Counting the columns of the heatmap isn't enough, because there are still 12.

## In the workflow editor

- **The settings cover other boxes.** In this window, the settings of Datamash lie over the boxes of Cut and heatmap2, so Cut can't be clicked. The cross at the top right of the settings closes them. The page didn't say this, and now it does.
- **Select Versions** is the name of the button with three cubes. For Filter it lists "Selected 1.1.1" and "Switch to 1.1.0".

## Not tried

- 7 columns with nothing changed. With the tools' own scripts, Datamash stops with an error (note 48 in `process-notes.md`).
- **Data transformation** in heatmap2, with values that aren't on a log scale.
- A file without a header line.
