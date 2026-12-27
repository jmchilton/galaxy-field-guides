# What the screen says

The labels that this run used, in the order of the work, so that the page and the replay can be written without the server. Written on 2026-12-27 from the run's own scripts and pictures. Galaxy `release_26.2` at `fe84c387a65`.

*Hover* marks the name of an icon, which appears only when the pointer is on it. *Source* marks what we read in Galaxy's code and didn't see on the screen. The later run `2026-12-27-explore-2` saw some of these, and their marks are gone.

## History, on the right

| What | Label |
|---|---|
| Plus sign at the top | *Hover* Create new history |
| Pencil beside the name | Opens the name. The button after that is **Save** |
| Eye, pencil and bin of an item | *Hover* View, Edit attributes, Delete |
| Form behind Edit attributes | **Name**, **Save** |
| Book, below the name of the history | *Hover* Galaxy Notebooks |
| Item after a click on its name | "15,805 lines 8 columns", and the first rows |

## Upload

**Upload** in the bar on the left, then the card **Paste Links/URLs**. A box **Paste URLs** and the button **Add URLs**. Then a table with **Name**, Type and Reference, below it **Add More URLs**, Clear All, Cancel and **Start**. After an upload, the page opens on the empty box again. *Source:* if links are waiting, it opens on this table.

## Tools

**Tools** in the bar on the left, then the box "search tools". The form shows "(Galaxy Version …)" beside the name and **Run Tool** at its top right. If the server has several versions, an icon with three cubes (Select Versions) lists them.

| Search for | Tool | Settings we changed | Start value to know about |
|---|---|---|---|
| filter | **Filter** data on any column using simple expressions, 1.1.1 | Filter; With following condition; Number of header lines to skip | 0 header lines |
| compute on rows | **Compute** on rows, 2.1+galaxy0 | Input file; Input has a header line with column names? (No, Yes); Insert Expressions; Add expression; The new column name | `c3-c2`, "New Column". After **Yes** the expression is gone until you click **Insert Expressions** |
| datamash | **Datamash**, 1.9+galaxy1 | Input tabular dataset; Group by fields; Sort input; Input file has a header line; Print header line; Type; On column | The three switches are off |
| sort | **Sort** data in ascending or descending order, 1.2.0 | Sort Dataset; on column; with flavor (Numerical sort, General numeric sort, Alphabetical sort); everything in (Descending order, Ascending order); Number of header lines to skip | Numerical sort, Descending order, 0 |
| select first | **Select first** lines from a dataset, 1.0.2 | Select first; from; Dataset has a header | The switch is off |
| join two datasets | **Join two Datasets** side by side on a specified field, 2.1.3 | Join; using column; with; and column; Keep the header lines | The result is the same with either choice for the header lines |
| cut columns | **Cut** columns from a table, 1.0.2 | Cut columns; From | |
| heatmap2 | **heatmap2**, 3.3.0+galaxy0 | Input should have column headers - these will be the columns that are plotted and row names.; Compute z-scores prior to clustering (Compute on rows); Enable data clustering (Yes, No); Type of colormap to use (Gradient with 3 colors); Output format (PDF, PNG) | Clustering on, PDF |

Columns are listed as "Column: 9". Results are called "Filter on dataset 1" and so on.

## Notebook

| What | Label |
|---|---|
| Top of the page | "Untitled Notebook" with a pencil. **Extract Workflow**, Revisions, Edit, **Preview**, **Save**. "Unsaved" while there are changes |
| Switch at the top right | **Editor** and **Text**. A new notebook opens in Text |
| Empty notebook, in Editor | **Insert a new cell** |
| Plus sign beside a cell | *Hover* Insert Cell Below |
| Kinds of cells, title and small text | **Heading 1** (Main headline), **Heading 2** (Section headline), **Embedded Dataset as Table** (Embed a Dataset as Table), **Image** (Embed an Image) |
| Choosing the data | **Select a History Dataset Id:** |

## Extract Workflow

A box "Please provide a name for the workflow" and **Create Workflow**. One card for each step, with a tick, the badge **Input Dataset** or **Workflow Step**, and a star on each output that the notebook shows.

## Workflow editor

The bar on the left has Attributes, Inputs, Tools, **Report**, Changes, **Save**, Save as, Best Practices, Run and **Exit**. Report shows the template as plain text, with lines such as `history_dataset_as_table(output="Top 20 genes")`. The settings of a step show a column as a box for a number, not as a list.

## Running it

| What | Label |
|---|---|
| **Workflows** in the bar on the left | A card for each workflow, with **Edit** and a triangle (*Hover* Run workflow) |
| Top of the run form | "Workflow: Expression change report (Version: 1)", a cog (*Hover* Workflow Run Settings), **Run Workflow** |
| Behind the cog | **Send results to a new history**, visible from the start after the first run, "Re-use jobs with identical parameters" |
| Each input | Its name, a green tick (*Source:* "Step is populated"), the dataset, an eye (*Hover* View currently selected), Upload |
| While it runs | "10 of 10 steps successfully scheduled." and "8 of 8 jobs complete." |
| Tabs | Overview, Steps, Inputs, Outputs, **Report**, Export, Metrics. Run and **Rerun** at the top (*Hover* Rerun Workflow with same inputs) |
| On the tab Report | "Runtime Report", View Existing Reports, **Edit** |
| After Edit | "Create a new Invocation Report?", Cancel, **Create Report**. The report then opens in Text, with the same buttons as a notebook |
