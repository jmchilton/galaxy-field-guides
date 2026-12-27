# The workflow with other kinds of numbers and names

Galaxy `release_26.2` at `fe84c387a65`, local server, window 1280 by 800, fresh account. The workflow, the 500 genes and the right answer (42 False and 158 True) are those of `2026-12-27-explore-3`. We changed the settings in the workflow editor, by the names on the page. `results.json` has the settings, the results and the messages. "Same picture" means the same bytes as the heatmap of the guide's own files there.

| Files | Settings in Compute | Result |
|---|---|---|
| Second group minus first | `c4<0` | **Wrong, no message:** 158 False and 42 True |
| The same | `c4>0` | 42 and 158, same picture |
| Fold change as a ratio, never below 0 | `c4<0` | **Wrong, no message:** 200 False, no True |
| The same | `c4<1` | 42 and 158, same picture |
| A column of Entrez IDs with some NA, at the end of the table | `c4<0` | **Compute is red**, and Datamash is paused: "Failed to convert some of the columns in line #3 to their expected types" |
| The same | **Autodetect column types** off, `float(c4)<0` | 42 and 158, same picture |

For the column with NA, we also changed Datamash to `10` and Cut to `c2,c13-c24`, before both runs.

## Gene IDs without a column name

The expression values had a column of IDs and 12 samples. Two samples were called `WT-1` and `1A`. **Keep the header lines** was on Yes and Cut on `c2,c10-c21`.

| First line | Result |
|---|---|
| The name of the IDs is missing in the expression values | **Wrong, no message:** 8 of 8 jobs green and the right numbers, but each name stands under the sample before it. `WT-1` is missing, and the last column is called "." |
| It is missing in both files | **Datamash is red:** "field 9 requested, line 1 has only 8 fields". The review had not run Datamash, so it didn't expect this |
| GeneID added in both files | 42 and 158, the right values and all 12 names |

The heatmap writes `WT.1` for `WT-1` and `X1A` for `1A`.

## On the screen

- In Compute's settings, **Error handling** is a closed box below the expression. A click opens it, and **Autodetect column types** is the first setting in it. The tool's help has a heading with the same name further down. Our script clicked that one first, so the last run was made in a second session, in the same account.
- A click on the question mark at the top opens "Help and Support". "This Galaxy server version is 26.2.rc1" stands under "Technical Details".

## Not tried

- NA together with `c4>0` or `c4<1`.
- **Data transformation** in heatmap2, and a file with no line of names at all.
