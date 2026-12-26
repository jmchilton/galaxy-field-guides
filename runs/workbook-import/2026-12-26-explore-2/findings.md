# With the three workbook fixes merged

Same release (`fe84c387a65`) plus pull requests #25538, #25539 and #25540. Each sheet was uploaded in the browser as far as *Specify Rules*. No import was run.

| Sheet | On 26.2.rc1 | With the fixes |
|---|---|---|
| Blank row after the fifth library | 10 rows, no message | 14 rows |
| Sixth library has no forward link | 10 rows, no message | "There was an error processing the file. Row 7 has values but nothing in the "URI 1" column. Fill in that column or clear the other cells." |
| Library names 1, 2 and 3 | "An internal server error occurred (500)" | 6 rows, named 1, 2 and 3 |
| No headers renamed | "Failed to find any URI or URL like column in the supplied workbook." | The same |
| Help sheet in front | The same message | The same |

**When these are released, change the guide:**

- #25538: remove the warning in step 3.4 and the sentence about empty rows in step 2.6. Counting rows is still good advice, because a header Galaxy doesn't know still halves the number.
- #25540: remove the point about names that are only numbers in "Use your own data".
- #25539 changes memory use only. We didn't measure it.
