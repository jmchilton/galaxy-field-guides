---
guide_id: notebook-to-workflow
title: "One analysis, two cell types: from a Galaxy Notebook to a report you can run again"
tease: Find the genes that change when mouse milk glands start to make milk, write down what you see, and let Galaxy repeat the work on a second cell type.
date: 2026-12-26
draft: true
guide_type: tutorial
topic: galaxy-interface
tags: [notebooks, workflows, reports, gene-expression]
subsites: [global]
level: Introductory
time_estimation: 2H
questions:
  - Which genes change most clearly in luminal cells of the mammary gland between pregnancy and lactation?
  - Do basal cells change in the same way?
  - How do I repeat an analysis on new data without doing every step again?
objectives:
  - Record results and what they mean in a Galaxy Notebook
  - Turn the results in a notebook into a workflow, and run it on a second dataset
  - Check that each input of a workflow holds the right file
  - Tell which parts of a report a new run refreshes, and correct the rest
key_points:
  - The results you show in a notebook decide which steps go into the workflow
  - A new run refreshes tables and figures. It repeats typed text word for word
  - A green tick beside an input means that something is chosen, not that it is right
  - A gene that passes a cutoff in one table only may still change in both
requirements:
  - type: none
    title: An account on a server with Galaxy 26.2 or later
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [rna-seq-viz-with-heatmap2, rna-seq-counts-to-genes]
  - type: internal
    topic_name: galaxy-interface
    tutorials: [workflow-editor, workflow-reports]
edam_ontology: [topic_3308, topic_0769]
contributions: {}
maintainers: []
---

When a mouse gives birth, its mammary glands start to make milk. The gland has two main kinds of cells. Luminal cells make the milk. Basal cells lie around them and help to squeeze it out. Many genes change in luminal cells at this time. Do basal cells change in the same way?

[Fu and others](https://doi.org/10.1038/ncb3117) measured gene expression in both kinds of cells, from pregnant mice and from mice that were giving milk (lactating). The mice were on day 18.5 of pregnancy or day 2 of lactation ([GSE60450](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE60450)). The Galaxy Training Network (GTN) calculated the tables you use here from the study's counts.

You will find the genes that change most clearly in luminal cells and write down what you see in a Galaxy Notebook. Then you turn the notebook into a workflow and ask the same question of the basal cells.

## 1. Meet the data

The comparison of pregnant with lactating mice is already done, once for each kind of cell. Each result is a table with a row for each gene. A third file holds the expression values behind both. You need Galaxy 26.2 or later: a click on the question mark (**Support, Contact, and Community**) at the top shows the server's version.

1. <a id="s1.1"></a>Sign in to a server with Galaxy 26.2 or later, such as [usegalaxy.org](https://usegalaxy.org). The panel on the right is your history, where Galaxy keeps files and results. Click the plus sign (**Create new history**) at its top. With a new account you see no change, because your history is still empty. Then click the pencil icon (**Edit**) beside the words "Unnamed history", type `Mammary gland: pregnancy to lactation` and click **Save**.

2. <a id="s1.2"></a>In the bar on the left, click **Upload**, then **Paste Links/URLs**. Paste these two links (expression values and luminal table) into the box and click **Add URLs**.

   ```text
   https://zenodo.org/records/2529926/files/limma-voom_normalised_counts
   https://zenodo.org/records/2529926/files/limma-voom_luminalpregnant-luminallactate
   ```

   > **Expected result:** A table with two rows, one for each file, and a column called Name.

3. <a id="s1.3"></a>In the column **Name**, call the first file `Normalised counts` (these are the expression values) and the second `Differential expression table`. Click **Start**.

   > **Expected result:** The history has two green items with these names. Click a name to see its size: 15,805 lines each.

   > **Likely mistake:** An item is red, because its download failed. Click its name to see why. "Failed to fetch url" with the number 504 means that the server with the files was too slow.
   >
   > **Recovery:** Deleting the red item isn't enough here, because it would still change a name in your workflow later. Click the pencil icon beside the name of this history, call it `Failed download` and click **Save**. Wait a few minutes. Then start again at [step 1.1](#s1.1), with a new history and both files. In [step 1.2](#s1.2), if you still see **Paste Links/URLs**, start there, because clicking **Upload** would close this panel. If a download fails again, wait longer.

   Leave "luminal" out of the names, because the workflow will show them for basal cells too.

4. <a id="s1.4"></a>In the history, click the eye icon (**View**) of Differential expression table.

   > **Expected result:** The first gene is Csn1s2b. Its logFC is about -8.6.

You need four of the eight columns. Galaxy's tools call them by number: `c2` is column 2.

| Column | Header | What it holds |
|---|---|---|
| 2 | SYMBOL | The short name of the gene |
| 4 | logFC | The change (log fold change), pregnant minus lactating, on a log2 scale. Each step of 1 doubles the difference |
| 7 | P.Value | How surprising the data would be if the gene really changed by 1.5 times or less. Small is surprising |
| 8 | adj.P.Val | The P value, adjusted because thousands of genes were tested at once |

> **Question:** Csn1s2b carries the plan for a protein in milk. Is it higher in pregnancy or in lactation? Does the sign of its logFC fit?
>
> <details>
> <summary>Solution</summary>
>
> You would expect more of it in lactation. In pregnant minus lactating, a negative number means higher in lactation. It fits. A logFC of -8.6 is a difference of about 390 times, because doubling 8.6 times gives 2<sup>8.6</sup>.
>
> Test the direction like this, with a gene you know, in every table you are given.
>
> </details>

## 2. Find the genes that change most clearly

Eight small tools lead from the two files to two short tables and a heatmap. Steps 2.1 to 2.3 count the genes in each direction, steps 2.4 and 2.5 choose 20, and steps 2.6 to 2.8 draw them. Step 2.4 sorts by the P value itself, because many genes share the same adjusted one. You do all this by hand once. In section 5, Galaxy does it. The GTN tutorial [Visualization of RNA-Seq results with heatmap2](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/rna-seq-viz-with-heatmap2/tutorial.html) explains nearly the same steps in more depth.

For each tool, click **Tools** in the bar on the left and type its name in the search box. Some servers have several tools with one name, so compare the version beside the name in the form. If yours is different, the icon with three cubes (**Select Versions**) at the top of the form lists other versions. Leave settings that a step doesn't mention as they are. Compare a result with the page only when its item is green. On a busy server this can take a while.

1. <a id="s2.1"></a>Keep the genes that pass a cutoff. Open **Filter** data on any column using simple expressions (version 1.1.1).

   - **Filter**: Differential expression table
   - **With following condition**: `c8<0.01`
   - **Number of header lines to skip**: `1`

   Click **Run Tool**. When the new item is green, click its pencil icon (**Edit attributes**). Type `Significant genes` under **Name** and click **Save**.

   > **Expected result:** Significant genes has 1,611 lines: a header and 1,610 genes.

   With this cutoff, expect at most about 1 in 100 of the genes you keep to be false alarms, which means that they really change by 1.5 times or less.

2. <a id="s2.2"></a>Mark the direction. Open **Compute** on rows (version 2.1+galaxy0).

   - **Input file**: Significant genes
   - **Input has a header line with column names?**: **Yes**. The field **Add expression** disappears. To get it back, click **Insert Expressions** just below, once. If the field is still there, leave that button alone.
   - **Add expression**: `c4<0`, which is true for genes that are higher in lactation
   - **The new column name**: `Higher in lactation`

   Click **Run Tool**.

   > **Expected result:** The new item has a ninth column. Scroll the table to the right to see it. For Csn1s2b, in the first row, it says True.

3. <a id="s2.3"></a>Count each direction. Open **Datamash** (version 1.9+galaxy1).

   - **Input tabular dataset**: the item that starts with Compute
   - **Group by fields**: `9`
   - Switch on **Sort input**, **Input file has a header line** and **Print header line**.
   - **Type**: **count**
   - **On column**: **Column: 9**

   Click **Run Tool** and rename the result `Genes by direction`.

   > **Expected result:** Genes by direction has a header and two rows: False with 669 and True with 941.

4. <a id="s2.4"></a>Put the clearest changes at the top. Open **Sort** data in ascending or descending order (version 1.2.0).

   - **Sort Dataset**: Significant genes
   - **on column**: **Column: 7**
   - **with flavor**: **General numeric sort**, because of values such as `3.8e-15`. The wrong choice gives no message, only 20 other genes
   - **everything in**: **Ascending order**, because small P values are the clearest
   - **Number of header lines to skip**: `1`

   Click **Run Tool**.

   > **Expected result:** The first three genes are Csn1s2b, Slc25a1 and Atp2b2.

   This table came in this order already. Another one may not.

5. <a id="s2.5"></a>Take the first 20. Open **Select first** lines from a dataset (version 1.0.2).

   - **Select first**: `20`
   - **from**: the item that starts with Sort
   - Switch on **Dataset has a header**. Without it, the header counts as a line and you get 19 genes.

   Click **Run Tool** and rename the result `Top 20 genes`.

   > **Expected result:** Top 20 genes has 21 lines. The last gene is Scd1.

6. <a id="s2.6"></a>Add the expression values. Open **Join two Datasets** side by side on a specified field (version 2.1.3).

   - **Join**: Top 20 genes
   - **using column**: **Column: 1**
   - **with**: Normalised counts
   - **and column**: **Column: 1**
   - **Keep the header lines**: leave it on **No**. The two header lines are joined like all other rows, because both start with ENTREZID.

   Click **Run Tool**.

   > **Expected result:** The new item has 21 lines and 23 columns.

   Galaxy matches the rows by the gene number in column 1. The first 8 columns come from your table, the other 15 from the expression values.

7. <a id="s2.7"></a>Keep only what the plot needs. Open **Cut** columns from a table (version 1.0.2).

   - **Cut columns**: `c2,c12-c23`, the name of the gene and the 12 samples
   - **From**: the item that starts with Join two Datasets

   Click **Run Tool**.

   > **Expected result:** The new item has 13 columns: SYMBOL, then MCL1.DG to MCL1.LF.

8. <a id="s2.8"></a>Draw the heatmap. Open **heatmap2** (version 3.3.0+galaxy0).

   - **Input should have column headers - these will be the columns that are plotted and row names.**: the item that starts with Cut
   - **Compute z-scores prior to clustering**: **Compute on rows**, so that each gene is compared with itself
   - **Enable data clustering**: **No**, which keeps genes and samples in their order
   - **Type of colormap to use**: **Gradient with 3 colors**
   - **Output format**: **PNG**. A notebook can't show a PDF as a picture.

   Click **Run Tool** and rename the result `Heatmap of top genes`.

   > **Expected result:** The heatmap has 20 rows, from Csn1s2b to Scd1, and 12 columns, from MCL1.DG to MCL1.LF. The color key at the top goes from about -2 to 2.

   ![A heatmap with 20 genes in rows and 12 samples in columns. In 17 rows the last two columns, MCL1.LE and MCL1.LF, are red. In Rbp1 and Ppl they are blue, and in Slc39a4 pale blue](images/s2.8-luminal-heatmap.png "The luminal genes in all 12 samples. The genes are listed in Top 20 genes")

The letters after MCL1 stand for the samples, two mice for each group:

| Cells | Virgin | Pregnant | Lactating |
|---|---|---|---|
| **Basal** | DG, DH | DI, DJ | DK, DL |
| **Luminal** | LA, LB | LC, LD | LE, LF |

The luminal table compares only LC and LD with LE and LF, and the basal table DI and DJ with DK and DL.

Red means high for that gene and blue means low. The colors come from a z-score: how many standard deviations a sample is from the average of its row, over all 12 samples. The values are on a log2 scale. You find them as numbers in the item that starts with Cut.

> **Question:** Where is Csn1s2b highest? And can you tell from the heatmap whether the cells make more of Csn1s2b or of Egf?
>
> <details>
> <summary>Solution</summary>
>
> It is highest in LE and LF, the luminal cells of lactating mice. You can't compare it with Egf. Each row has its own scale, so red says "a lot for this gene" and nothing about other genes. The numbers in the item that starts with Cut compare two genes only roughly: from equally many copies, a longer gene gives more reads.
>
> </details>

## 3. Write down what you found

A Galaxy Notebook is a page that belongs to your history. It holds your text beside the results. Galaxy has recorded how each result was made, and the next section uses that.

**With a keyboard only,** stay in **Text** except for step 3.3, because Tab can't leave a box of text or code in **Editor**. The arrow keys switch between the two. After you insert a cell, press Escape. To choose its dataset, type the start of its name and press Enter. Then press Shift+Tab until you reach **Collapse Editor**, and Enter. Now Tab moves on.

1. <a id="s3.1"></a>At the top of the history, click the book icon (**Galaxy Notebooks**). Galaxy opens an empty notebook. At its top right, switch from **Text** to **Editor**.

   If buttons at the top are cut off, click **Tools** on the left to close that panel. If that isn't enough, click **History** at the top right too. The arrow in its place brings it back.

   > **Expected result:** The page is called Untitled Notebook and has a button Insert a new cell.

2. <a id="s3.2"></a>In a notebook, a cell is a box for text or for one result. Click **Insert a new cell**, then **Heading 1**. Click into the box that now holds `# Heading 1` and replace that text with this:

   ```text
   # Pregnancy to lactation

   **Question:** Which genes change most clearly between late pregnancy and lactation?

   **Data:** Fu and others (2015), doi 10.1038/ncb3117. Two mice in each group. The change is pregnant minus lactating, so a negative logFC means higher in lactation.

   **Genes:** Adjusted P value below 0.01, in a test for a change of more than 1.5 times. The second table and the heatmap show the 20 genes with the smallest P values.

   **Samples:** DG and DH are basal, virgin. DI and DJ are basal, pregnant. DK and DL are basal, lactating. LA and LB are luminal, virgin. LC and LD are luminal, pregnant. LE and LF are luminal, lactating.
   ```

   > **Expected result:** The title and four short paragraphs appear above the box, with the first word of each in bold.

3. <a id="s3.3"></a>Add your three results, each in a notebook cell of its own. For each one, click the plus sign (**Insert Cell Below**) beside the last cell, scroll down in the list and choose the kind. Then choose the dataset under **Select a History Dataset Id:**. Until you do, an orange box says "Missing history_dataset_id", which is normal.

   | Kind of notebook cell | Dataset |
   |---|---|
   | **Embedded Dataset as Table** | Genes by direction |
   | **Embedded Dataset as Table** | Top 20 genes |
   | **Image** | Heatmap of top genes |

   > **Expected result:** The notebook shows two tables and the heatmap. Above each table is a row of column numbers that starts at 0. The tools count from 1.

4. <a id="s3.4"></a>Add one more cell below the heatmap, of the kind **Heading 2**. Replace its text with `## What I found` and two or three sentences of your own. Say how many genes pass the cutoff, how many of them are higher in lactation, and which gene changes most clearly. Then click **Save** at the top. If it's cut off, see [step 3.1](#s3.1).

   > **Expected result:** Your text ends the notebook, and the word Unsaved is gone.

   For example: `Of the 1,610 genes that pass, 941 are higher in lactation. Csn1s2b, a gene for a milk protein, changes most clearly.`

## 4. Turn the notebook into a workflow

A workflow is a list of steps that Galaxy can run on other files.

1. <a id="s4.1"></a>At the top of the notebook, click **Extract Workflow**. Look at the list, but don't change it.

   > **Expected result:** Ten boxes, all ticked. Two are called Input Dataset and eight are called Workflow Step.

   ![The top of the list: the two input datasets, then Filter, Compute and Datamash. Every box has a tick](images/s4.1-extract.png "Galaxy has chosen the steps")

   Galaxy started at the three results in your notebook and followed them back to the two files. If you ran a tool more than once, there are extra boxes without a tick.

2. <a id="s4.2"></a>In the box at the top, type `Expression change report` as the name of the workflow. Click **Create Workflow**.

   > **Expected result:** The workflow editor opens and shows the steps as boxes joined by lines.

   At the bottom of the bar on the left, click **Exit**.

> **Question:** Suppose your notebook showed only the heatmap. Which two tools would have no tick?
>
> <details>
> <summary>Solution</summary>
>
> Compute and Datamash. They made Genes by direction, and the heatmap doesn't need that table.
>
> </details>

## 5. Ask the same question of basal cells

Now the workflow repeats section 2 for you. Galaxy calls such a run an invocation. It needs one new file, the table of the basal cells. The expression values already hold the samples of both kinds of cells.

1. <a id="s5.1"></a>Click **Upload**, then **Paste Links/URLs**. Paste this link and click **Add URLs**. Name the file `Basal differential expression table`, click **Start** and wait until it is green.

   ```text
   https://zenodo.org/records/2491305/files/limma-voom_basalpregnant-basallactate
   ```

   > **Expected result:** The history has a new item, Basal differential expression table, with 15,805 lines.

   > **Likely mistake:** The item is red, because its download failed.
   >
   > **Recovery:** Click the trash can (**Delete**) on the red item, wait a few minutes and repeat this step. If you still see **Paste Links/URLs**, start there, because clicking **Upload** would close this panel. If the download fails again, wait longer. Galaxy keeps your work.

2. <a id="s5.2"></a>In the bar on the left, click **Workflows**. On the card Expression change report, click the blue button with the triangle, at the bottom right (**Run workflow**).

   > **Expected result:** A form with two inputs, Normalised counts and Differential expression table.

3. <a id="s5.3"></a>Galaxy has already filled in both inputs. Check them. For each input, read its name and then the name of the dataset in it. Is this the kind of file that the input asks for? Is it the one you want to use this time? Is any dataset there twice? If you aren't sure, click the eye icon beside the dataset (**View currently selected**) to look inside. To correct an input, open its list and choose another dataset.

   > **Expected result:** The input Normalised counts holds the dataset of that name. The input Differential expression table holds Basal differential expression table.

   Galaxy had put your newest file into both. The green tick means only that something is chosen, so do this check before every run of a workflow.

4. <a id="s5.4"></a>At the top of the form, click the cog (**Workflow Run Settings**) and switch on **Send results to a new history**, which keeps the basal results apart. On later runs, this switch may be visible without the cog. Then click **Run Workflow**.

   > **Expected result:** After a few minutes the page says "8 of 8 jobs complete." A job is one run of a tool.

5. <a id="s5.5"></a>Click **Report**. Galaxy made this page from your notebook. Scroll down to the heatmap and look at the names below it first.

   > **Expected result:** All 12 names below the heatmap start with MCL1. In the first table, False has 159 and True has 115.

   ![The heatmap in the basal report. The names below it go from MCL1.DG to MCL1.LF](images/s5.5-basal-report.png "The report of the second run")

   You can also check the files in words, on the tab **Inputs**. Basal differential expression table must stand beside Differential expression table, and Normalised counts beside Normalised counts. Without the word Basal, it's the old luminal table.

   > **Likely mistake:** The names below the heatmap are logFC, AveExpr, t. Both tables are right, but the differential expression table was also in the input Normalised counts. Or False has 669 and True has 941: then the luminal table was used again.
   >
   > **Recovery:** Repeat [steps 5.2](#s5.2) to [5.4](#s5.4) and choose the two files named in [step 5.3](#s5.3). Don't use **Rerun** on this page, because it takes the same files again.

> **Question:** Read the whole report from the top. Compare each sentence with the tables. Would you send this report on as it is?
>
> <details>
> <summary>Solution</summary>
>
> No. Nothing under "What I found" is about this report. It says that 941 genes are higher in lactation, and the table in the same report says 115. These sentences are your own, about the luminal cells.
>
> The report also doesn't say which cells it is about. The title, the question, the direction of the change and the samples are still right.
>
> </details>

## 6. Compare basal and luminal cells

Compare them in the report of this run.

1. <a id="s6.1"></a>The tables disappear when you edit. So first write down three things from the **Report** page: how many genes pass the cutoff (add up False and True in the first table), how many of them are higher in lactation, and the first gene of the second table. Then click **Edit** and **Create Report**.

   > **Expected result:** The report opens as plain text. In place of each table is a line that starts with `history_dataset_as_table`.

   Leave those lines as they are. They only say "show the result called Top 20 genes here". The report of a new run shows the results of that run in these places. What you typed is copied word for word. Galaxy can't know that a sentence was about other data, and doesn't warn you.

   Correct this report first, then the workflow, or the next report will have the same sentences.

2. <a id="s6.2"></a>Find `## What I found`. Above the old sentences, write what you noted about the basal cells: how many genes pass, how many of them are higher in lactation, and which gene changes most clearly (the first gene). Add one sentence that compares this with the luminal cells.

3. <a id="s6.3"></a>Delete the old sentences. Click **Save**, then **Preview**.

   > **Expected result:** The report shows its tables again, with your new sentences below the heatmap.

> **Question:** Do basal cells change like luminal cells? Compare the number of genes, their direction and the 20 names in the second table. In luminal cells, 1,610 genes pass, and 941 of them are higher in lactation. The luminal names, from A to Z, are Acacb, Atp2b2, Ceacam10, Cidea, Csn1s2b, Ddah1, Egf, Elovl5, Elovl6, Ggt1, Pmvk, Ppl, Rbp1, Scd1, Slc25a1, Slc30a2, Slc34a2, Slc39a4, Slc39a8 and St6gal1.
>
> <details>
> <summary>Solution</summary>
>
> | Compared | Luminal cells | Basal cells |
> |---|---|---|
> | Genes that pass | 1,610 | 274 |
> | Higher in lactation | 941 (58%) | 115 (42%) |
> | First gene | Csn1s2b | Igfbp6 |
>
> The results differ. In luminal cells, most of the genes that pass are higher in lactation. In basal cells, most are lower. Only Csn1s2b is in both lists of 20.
>
> </details>

4. <a id="s6.4"></a>Read the first point below "You can't conclude" in [the limits](#what-you-can-and-cant-conclude). If your comparison draws that conclusion, click **Edit**, change it and click **Save**.

5. <a id="s6.5"></a>Click **This Invocation's Reports**, then the button with the eye (**View**). This is your corrected report, and it is a copy. If you open the tab **Report** again later, it shows the old sentences. **View Existing Reports** there leads to the copy.

   > **Expected result:** Below "What I found", each sentence about luminal cells names them. The numbers 1,610 and 941 stand in no other sentence.

6. <a id="s6.6"></a>Click **Workflows** in the bar on the left and then **Edit** on the card Expression change report. In the bar on the left, click **Report**. Replace the sentences below `## What I found` with this one: `Not written yet. Read the tables above first.`

   > **Expected result:** None of your typed results is left. The three lines that show results are still there.

7. <a id="s6.7"></a>In the bar on the left, click the disk icon (**Save**). In a small window, scroll the bar down to see it. When the word Unsaved at the top is gone, click **Exit**.

## What you can and can't conclude

You can conclude:

- **Genes change in both kinds of cells.** With the same cutoff, 1,610 genes pass in luminal cells and 274 in basal cells.
- **The clearest genes are mostly not the same.** Of the 20 genes with the smallest P values, the two kinds of cells share only Csn1s2b.
- **Genes that pass in both mostly change in the same direction.** We compared the full lists outside Galaxy: 50 of 65 agree. Some of this may come from luminal cells in the basal samples (see below). And both kinds of cells probably come from the same mice.

You can't conclude:

- **From the number of genes alone, that basal cells change less.** This number also depends on how exactly the changes are measured. Over all 15,804 genes, also those that don't pass, the measured change is typically 1.3 times in basal cells and 1.5 in luminal cells (also worked out outside Galaxy). But with two mice in each group and no direct test, that is only a hint. So write "fewer genes pass the cutoff", not "fewer genes change".
- **That a gene behaves differently in the two because it is in one list only.** Take Hmgcr, a gene for making cholesterol:

  | Cells | logFC | Adjusted P value | Passes 0.01? |
  |---|---|---|---|
  | Luminal | -1.7 | 0.00005 | Yes |
  | Basal | -1.2 | 0.012 | No |

  It goes the same way in both and would pass a cutoff of 0.05 in both. To find genes that respond differently, you need a test that compares the two changes directly.
- **That a gene in neither list stays the same.** The P values test for a change of more than 1.5 times. A gene that measures less can't pass, even if its change is real.
- **That basal cells make milk proteins.** A few luminal cells may be in the basal samples. Calculated outside Galaxy, as averages of the two mice: seven other milk genes, such as Wap, stand at 2.4 to 2.8% of their luminal level in the pregnant basal samples, and at 0.5 to 0.7% in the lactating ones. Inferred: a little luminal material would explain why the seven genes give nearly the same percentage. Csn1s2b stands higher, at 5.0% and 0.9%, so this may explain only part of it.
- **That the first 20 genes change the most.** They have the smallest P values. In luminal cells, Pcp4 has the largest change of all genes that pass, and it isn't among them.

## Use your own data

**Do your own analysis once, then extract it.** Use one history, with any tools, and show the results you care about in a notebook. In Galaxy 26.2, two things can spoil this:

- Import the files into that history yourself, instead of copying results from another history. Otherwise a step of the workflow can lose its input.
- If your files are on your computer, upload them one at a time, and click **Start** after each. Galaxy treats files that arrive together as one input, and you can't create the workflow. Pasted links are fine.

**Or use this workflow,** if you have a table of changes and a table of expression values. If you have done the task at the end of this page, undo its changes to the workflow first. Then compare your files with the two lists below. A wrong setting often gives no message, only wrong results.

To change a setting, click the box of the tool in the workflow editor. The settings open on the right. If they cover the next box, close them with the cross at the top right of the settings. The cross on a box deletes the tool.

With a keyboard, press Tab in the workflow editor until you reach the button **Output will be visible in history** in the tool's box, then Enter twice to open the settings. The second Enter undoes the first.

**Where things are in your files**

| The workflow expects | If yours is different |
|---|---|
| A name for every column, in the first line of both files | Do this first, in the files on your computer, and count the columns afterwards. The gene IDs have no name, as in many tables from R: the other names can then stand one column too far to the left, or get lost. Add a name, such as GeneID, at the start of the line. There is no line with names: add one. Otherwise the first gene would be read as column names |
| Text files with a tab between the columns, often called .tsv or .txt | CSV files with commas between the columns work too. Galaxy doesn't offer CSV files with semicolons or Excel files as an input: save each sheet as text with tabs, and upload that. Excel saves what the sheet shows, so first show enough decimals and no separator for thousands. Look at the gene names too, because Excel may have turned some, such as SEPT2, [into dates](https://doi.org/10.1186/s13059-016-1044-7) |
| Numbers with a point, as in 0.01 | Numbers with a comma, as in 0,01: save each sheet as text with tabs. Then open that file in a text editor, such as Notepad, and replace every comma with a point. Don't do this in Excel, which can turn 9.07 into a date. If commas are left, the heatmap gets wrong colors with no message, or no gene passes |
| The change in column 4 of the table of changes | In Compute, put the number of your column in place of `4` in `c4<0` |
| The P value in column 7 and the adjusted one in column 8 | Change `7` in Sort and `c8` in Filter |
| Eight columns in the table of changes, because Compute adds its answer after your last column | In Datamash, change `9` in two places, **Group by fields** and **On column**, to one more than your number of columns: `11` for 10. If Genes by direction has other rows than False and True, this number is wrong |
| Expression values with three columns about the gene and then 12 samples | Change `c12-c23` in Cut. Add the number of columns in your table of changes to the first and the last sample's column in the other file. Here that is 8 + 4 = 12 and 8 + 15 = 23. The heatmap must name all your samples. A name can change a little, such as `WT-1` to `WT.1` |
| The same name for the column of gene IDs in both files | Choose **Yes** under **Keep the header lines** in Join two Datasets |
| The gene name in column 2 of the table of changes | Change `c2` in Cut. No gene names: write `c1`, the gene IDs |
| The same gene IDs in column 1 of both files | They are in another column: change **using column** (table of changes) and **and column** (expression values) in Join two Datasets. The files use two kinds of IDs, such as Entrez and Ensembl: stop, because the join can't match the rows |

**What your numbers and words mean**

| The workflow expects | If yours is different |
|---|---|
| The change as first group minus second, on a log scale | Second group minus first: write `c4>0` in Compute. A fold change that is never below 0, such as 0.5 for half: write `c4<1`, or `c4>1` if it is second over first. Correct the report's text about direction and logFC. Then look up a gene you know in the result of Compute: is its True or False right? |
| P values that test for a change of more than 1.5 times | Most tables test for any change at all. Correct the words in the report |
| Expression values on a log scale, corrected for the size of each library (the number of reads from a sample) | Counts: correct them first. limma does both, as in the GTN tutorial [RNA-seq counts to genes](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/rna-seq-counts-to-genes/tutorial.html#normalization-for-composition-bias). Corrected values without a log: choose **Log2(value+1) transform my data** under **Data transformation** in heatmap2 |
| No NA in a column of numbers in the table of changes | Compute can turn red with "Failed to convert some of the columns". Switch off **Autodetect column types** under **Error handling** in Compute, and write `float(c4)` in place of `c4` |
| The question, the data and the samples that you typed in section 3 | Change them in the workflow's report, as in [step 6.6](#s6.6) |

Names are typed text too. The column "Higher in lactation" keeps its name even for a drug and a control, until you change **The new column name** in Compute. Before you share a report, ask of each sentence and each name: would this be true for any file, or only for the first one?

If fewer than 20 genes pass your cutoff, correct the words "the 20 genes" in the report. With one gene or none, heatmap2 stops with an error, because it needs at least two. Galaxy counts failed jobs as complete too, so the page of the run can still say "8 of 8 jobs complete." If the number stays below 8, or there is a tab called **Debug**, look for a red item in the history of the run.

Before you believe that few genes pass, or none, check the columns and the decimal points. If they are right, that is a result too, but it doesn't show that nothing changes. Don't raise the cutoff until genes appear.

**Stop** if nobody can tell you which group was subtracted from which, and no gene that you know shows it. Stop also if a group has only one sample.

> **Your turn:** Of the basal genes that pass the cutoff, a colleague asks for the 20 that rise most from pregnancy to lactation. She wants the largest changes, not the smallest P values. Change your workflow ([how to open a tool's settings](#use-your-own-data)) so that it answers this, run it on the basal cells, and finish the report of that run so that every sentence in it is true. Check the workflow's report in the same way, because later runs copy it.
>
> <details>
> <summary>Check your answer</summary>
>
> One step has to change. In the settings of Sort, type `4` in place of `7` under "on column". Save the workflow, then run it. The order stays ascending, because genes that are higher in lactation have a negative logFC. The first three genes are Csn1s2b, Tnni2 and 2610028H24Rik, and the last is Tppp3. Genes by direction still has 159 and 115.
>
> If Muc4 is first, you have the genes that fall most. The order is descending.
>
> Did you correct the text near the top? The question "Which genes change most clearly" and the words "the 20 genes with the smallest P values" were right in both reports so far. Now they aren't. The new text has to say "among the genes that pass the cutoff". Correct it in the copy of this run's report, and for later runs in the workflow's report ([step 6.6](#s6.6)). And Csn1s2b may be first partly because of luminal cells in the samples.
>
> </details>
