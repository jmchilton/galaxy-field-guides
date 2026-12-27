# Which sheets end in "An internal server error occurred"

A script uploaded each sheet in the browser, through **Rule-based Data Import**, **Collections**, **External Workbook** and **Flat List**, as far as _Specify Rules_. It started from the Galaxy logo each time. The sheets hold the seven libraries of the lab sheet, with its links and its file type. No import was run.

The message is "There was an error processing the file. An internal server error occurred (500)". The reader stays on the page for the upload.

| Headers | Seen |
|---|---|
| `Outer List Identifier`, `Inner List Identifier`, `URI 1`, `URI 2`, `File type` | 14 rows |
| `URI 1`, `URI 2`, `File type` | The message |
| `Phage`, `Library`, `URI 1`, `URI 2`, `File type` | The message |
| `Outer List Identifier` (site), `Outer List Identifier` (phage), `Inner List Identifier`, `URI 1`, `URI 2`, `File type` | The message |
| The same with the site in the last column | The message |
| `Outer List Identifier` (site), `Outer List Identifier` (phage), `Inner List Identifier`, `URI` | The message |
| `URI`, `File type` | 7 rows, and no message |
| `List Identifier` with the numbers 101 to 107, `URI 1`, `URI 2`, `File type` | The message |
| The same with one number and six names | The message |
| `List Identifier` with dates, `URI 1`, `URI 2`, `File type` | The message |
| `List Identifier`, `URI 1`, `URI 2`, `File type`, `Genome size` with numbers | The message |
| `List Identifier`, `URI 1`, `URI 2`, `File type`, and the number 2014 as a header | The message |

The two archive records were read in a browser on the same day. SAMD00034152 (6-LMG, "Vibrio_phage-LMG-6") has a description that names two phages. SAMD00034153 (7-LMG, "Vibrio_phage-LMG-7") has no description. ENA lists the experiment DRX036152, whose files are 7-LMG in the lab sheet, under SAMD00034153.
