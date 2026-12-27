# Which columns of a workbook Galaxy ignores

A script uploaded six sheets in the browser at 1400x1000, as far as _Specify Rules_. Each holds the first five columns of `phage_all_libraries.xlsx`, with the columns below in front of them or after them.

| Extra columns | Seen |
|---|---|
| `Phage` with words in front, `Isolation site` with words at the end | 14 rows, and neither column |
| `Phage` and `Dose` with numbers in front, `Treatment` with numbers at the end | 14 rows, and none of the three |
| `Harvest` with dates in front, `Collection date` with dates at the end | 14 rows, and neither column |
| `Phage` in front and `Notes` at the end, both empty below the header | 14 rows, and neither column |
| `Sample name` with words | 14 rows. Galaxy reads the column as a name |
| `Sample name` with numbers | "An internal server error occurred" |

In the four sheets with unknown headers, the list identifiers, the links, the file type and the paired indicator were the same as without the extra columns.

**In the code:** `parse` in `lib/galaxy/tools/fetch/workbooks.py`, at `fe84c387a65`, gave the same answer for Phage, Dose, Collection date, Notes, Treatment, Batch 2, 2014 harvest, Sample and Strain. Each was tried with a word, a number, a date, nothing and TRUE, as the first and as the last column. All were ignored, and no sheet failed.

**The rule:** Galaxy takes out spaces, brackets, `-`, `_` and the word "optional", and looks whether the rest is one of its own words, begins with one or ends in one. Among these are name, uri, url, genome, build, extension, type, info and tag. If none fits, the column is left out and its values are never checked. So the exceptions are headers that Galaxy knows by their beginning or end, such as Genome size, Genotype, Tissue type and Sample name, and a header that isn't text, such as 2014 or a date (finding 19 in `docs/galaxy-findings.md`).
