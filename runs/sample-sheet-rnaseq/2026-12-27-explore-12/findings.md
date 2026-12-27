# CSV files before Cut, and the cards without a mouse

Galaxy `release_26.2` at `fe84c387a65`, local server, the account of explorations 9 to 11, headless Chromium at 1280x800. A script made the files from our four count tables, in the form of R's `write.csv`: quotation marks around text, and an empty name above the genes. They don't come from R.

## One CSV file from R, with descriptions

`csv_cases.py` ran Galaxy's own scripts for the change to tabular (`tabular_csv.py`) and for **Cut** on the files, and then the script of DESeq2 in its container, with the settings of exploration 8. Every tenth gene has the description "actin, beta", and every tenth another one with quotation marks inside.

| Columns between genes and counts | **Cut** with **Comma** on the CSV file | Changed to tabular, then **Cut** with **Tab** |
|---|---|---|
| None | Right in exploration 11 | 14 genes, the same file as from our tables |
| Description | Stops, "arguments imply differing number of rows" | 14 genes |
| Description and length | **709 genes, no message.** *CHD1* 15.3, 29.2, 0, 0 | 14 genes, the same file as from our tables |

The change kept all 7,128 lines, the empty first name, and commas and quotation marks inside a text. A tab or a new line inside a text would still break the table, because the script writes them as they are. We tried that with two lines only.

## From CSV to tabular on the screen

- **One file:** the pencil (**Edit attributes**), the tab **Datatypes**, and there **Convert to Datatype**. The type "tabular (using 'Convert CSV to tabular')" was already chosen. **Create Dataset** made a new item with the same name and a higher number.
- **A collection:** the pencil, the tab **Convert**, **Converter Tool** with the one choice "Convert CSV to tabular", and **Convert Collection**. The result is called "Convert CSV to tabular on collection 3".
- **Both work with the keyboard alone.** Tab reaches the tabs and buttons, and Enter opens and chooses. For the file we stopped at the button **Create Dataset** and pressed it with the mouse.

Whole runs, with the settings of the guide:

| Files | Way | Result |
|---|---|---|
| One CSV file with descriptions and lengths | Changed, **Cut** four times (`c1,c4` to `c1,c7`), **Flat List** | All 24 jobs well, 14 genes, *CHD1* 15.9, 28.0, 0, 0 |
| A collection of four such CSV files | Changed, **Cut** once (`c1,c4`) | All 24 jobs well, 14 genes, *CHD1* 15.9, 28.0, 0, 0 |

## Semicolons and decimal commas

With the script of DESeq2 alone:

- **Semicolons**, one table for each sample: stops, "'names' attribute [4] must be the same length as the vector [0]". Galaxy's code doesn't take such a file for CSV.
- **Decimal commas**, such as `12,5`: stops with the header setting on and off, "counts matrix should be numeric, currently it has mode: character".

## With the keyboard

| Place | What Tab reaches |
|---|---|
| **Advanced Build List** with wt_1, wt_2, mut_1 and mut_2 | The numbers of the steps and **Next**, and no card. **List of Paired Datasets** was already chosen, so **Next** led to the pairs |
| **Create** in the form of the workflow | The numbers, the link for a workbook and **Next**, and no card. **Remote Files** was already chosen |
| **Select collection** | In the window with the names, the search, the head of the table and **Cancel**, and no name. After Escape, the card **Select collection** can't be reached either |

The small boxes that tick an item in the history are buttons without a name. We didn't try a touch screen.
