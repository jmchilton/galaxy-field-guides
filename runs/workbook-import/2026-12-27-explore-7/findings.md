# A column called Urine

A script uploaded each sheet in the browser at 1400x1000, with the seven libraries of the lab sheet. The sheets with paired links have the first five columns of `phage_all_libraries.xlsx`. The sheets with single links have `List Identifier`, `URI` and `File type`, with the forward links.

| Links | Extra column | Seen |
|---|---|---|
| Paired | `Urine` with the word yes, at the end | "There was an error processing the file. Too many URI/URL columns in the supplied workbook.. Relevant headers are ['URI 1', 'URI 2', 'Urine']" |
| Paired | `Urine` with numbers, in front | The same message, with Urine as the first header |
| Single | None | 7 rows, and no paired indicator |
| Single | `Urine` with the word yes, at the end | No message. 14 rows: each link has the paired indicator 1, and below it is a row with yes in the place of the link and the indicator 2 |
| Single | `Urine` with the word yes, before `URI` | No message. 14 rows: yes has the indicator 1 and the link has 2 |
| Single | `Urine`, empty below the header, at the end | No message. 14 rows, and every second one has no link |
| Single | `Uric acid` with numbers, at the end | "There was an error processing the file. An internal server error occurred (500)" |

"Volume of urine", the name that the page suggests, was only given to Galaxy's own code (`column_title_to_target_type` at `fe84c387a65`), which doesn't know it. So Galaxy ignores that column.
