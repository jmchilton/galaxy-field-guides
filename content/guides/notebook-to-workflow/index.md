---
guide_id: notebook-to-workflow
title: "One analysis, two cell types: from a Galaxy Notebook to a report you can run again"
tease: Find the genes that change in mouse mammary glands at the onset of lactation, record your findings in a Galaxy Notebook, and rerun the analysis on a second cell type.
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
  - The results you include in a notebook determine which steps go into the workflow
  - A new run updates tables and figures, but copies typed text word for word
  - A green tick beside a workflow input means a dataset is selected, not that it is the right one
  - A gene that passes a cutoff in only one cell type may still change in both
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

When a mouse gives birth, its mammary glands begin producing milk. The gland contains two main cell types: luminal cells, which secrete milk, and basal cells, which surround them and contract to expel it. Many genes change expression in luminal cells during this transition. Do basal cells respond in the same way?

[Fu et al.](https://doi.org/10.1038/ncb3117) measured gene expression in both cell types from pregnant mice on day 18.5 of pregnancy and lactating mice on day 2 of lactation ([GSE60450](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE60450)). The Galaxy Training Network (GTN) prepared the tables you use here from the study's counts.

In this guide, you will identify the genes that change most clearly in luminal cells and record your findings in a Galaxy Notebook. You will then turn that notebook into a reusable workflow and run the same analysis on basal cells.

## 1. Meet the data

The differential expression comparison between pregnant and lactating mice has already been run for each cell type, giving one table per cell type with one row per gene. A third file contains the expression values behind both tables. You need Galaxy 26.2 or later: click the question mark (**Support, Contact, and Community**) at the top to check the server's version.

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

You will use four of the eight columns. Galaxy tools refer to columns by number, so `c2` means column 2.

| Column | Header | Meaning |
|---|---|---|
| 2 | SYMBOL | Gene symbol |
| 4 | logFC | Log2 fold change (pregnant minus lactating). Each unit of 1 corresponds to a two-fold difference |
| 7 | P.Value | P value testing whether the true change exceeds 1.5-fold. Smaller values indicate stronger evidence |
| 8 | adj.P.Val | P value adjusted for testing thousands of genes at once |

> **Question:** Csn1s2b encodes a milk protein. Would you expect higher expression during pregnancy or lactation, and does the sign of its logFC match?
>
> <details>
> <summary>Solution</summary>
>
> You would expect higher expression during lactation. Because this table compares pregnant minus lactating, a negative logFC indicates higher expression in lactation, which matches. A logFC of -8.6 corresponds to roughly a 390-fold difference (2<sup>8.6</sup>).
>
> Checking the sign of a familiar marker gene like this is a good habit for any differential expression table you receive.
>
> </details>

## 2. Find the genes that change most clearly

Eight small tools take your two input files and produce two summary tables and a heatmap. Steps 2.1 to 2.3 count the significant genes changing in each direction, steps 2.4 and 2.5 select the top 20, and steps 2.6 to 2.8 prepare and plot their expression. Step 2.4 sorts by the unadjusted P value because many genes tie on the adjusted P value. You will run these steps manually once here, and in section 5 Galaxy will repeat them automatically. For a deeper walkthrough of a nearly identical analysis, see the GTN tutorial [Visualization of RNA-Seq results with heatmap2](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/rna-seq-viz-with-heatmap2/tutorial.html).

For each tool, click **Tools** in the bar on the left and type its name into the search box. Because some servers install multiple tools with the same name, check the version shown next to the tool title. If yours differs, click the three-cubes icon (**Select Versions**) at the top of the form to pick the matching version. Leave any unmentioned settings at their defaults, and wait until a history item turns green before checking its output against the guide (on a busy server, jobs can take a few minutes).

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

The two-letter codes after MCL1 identify the 12 samples, with two mice in each group:

| Cells | Virgin | Pregnant | Lactating |
|---|---|---|---|
| **Basal** | DG, DH | DI, DJ | DK, DL |
| **Luminal** | LA, LB | LC, LD | LE, LF |

The luminal differential expression table compares only LC and LD against LE and LF, while the basal table compares DI and DJ against DK and DL.

In the heatmap, red indicates higher expression and blue indicates lower expression for that gene. Colors represent row-wise z-scores—how many standard deviations each sample sits from the row mean across all 12 samples—computed from the log2 expression values in the dataset from Cut.

> **Question:** In which samples is Csn1s2b highest, and can you tell from the heatmap whether cells express more Csn1s2b than Egf?
>
> <details>
> <summary>Solution</summary>
>
> Csn1s2b is highest in LE and LF, the luminal cells of lactating mice. You can't compare its abundance directly with Egf on this heatmap because each row is scaled independently: red means high relative to the other samples for that gene, not compared with other genes. Even the underlying log2 values in the Cut output compare two genes only roughly, since a longer gene produces more reads from the same number of transcript copies.
>
> </details>

## 3. Write down what you found

A Galaxy Notebook is a document tied to your history that pairs your notes with live results. Because Galaxy tracks how each embedded result was produced, you can turn this notebook directly into a workflow in the next section.

**With a keyboard only,** stay in **Text** view except for step 3.3, because Tab cannot leave a text or code box in **Editor** (use the arrow keys to switch between the two). After inserting a cell, press Escape. To select a dataset, type the start of its name and press Enter, then press Shift+Tab until you reach **Collapse Editor** and press Enter so Tab can move on.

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

A Galaxy workflow captures a sequence of tool steps so you can rerun the same analysis on new datasets.

1. <a id="s4.1"></a>At the top of the notebook, click **Extract Workflow**. Look at the list, but don't change it.

   > **Expected result:** Ten boxes, all ticked. Two are called Input Dataset and eight are called Workflow Step.

   ![The top of the list: the two input datasets, then Filter, Compute and Datamash. Every box has a tick](images/s4.1-extract.png "Galaxy has chosen the steps")

   Galaxy started at the three results in your notebook and followed them back to the two files. If you ran a tool more than once, there are extra boxes without a tick.

2. <a id="s4.2"></a>In the box at the top, type `Expression change report` as the name of the workflow. Click **Create Workflow**.

   > **Expected result:** The workflow editor opens and shows the steps as boxes joined by lines.

   At the bottom of the bar on the left, click **Exit**.

> **Question:** Suppose your notebook included only the heatmap. Which two tools would remain unticked?
>
> <details>
> <summary>Solution</summary>
>
> Compute and Datamash. Those two tools produce Genes by direction, which the heatmap does not use.
>
> </details>

## 5. Ask the same question of basal cells

Now the workflow can repeat section 2 for you in a single run—what Galaxy calls an invocation. You only need one new input file, the differential expression table for basal cells, because Normalised counts already includes samples from both cell types.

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

> **Question:** Read the report from top to bottom and compare each sentence against the tables. Would you share it as it is?
>
> <details>
> <summary>Solution</summary>
>
> No. The text under "What I found" still describes your luminal-cell analysis: it states that 941 genes are higher in lactation, whereas the table directly above it reports 115.
>
> The report also never states which cell type it covers, even though the title, question, sign convention, and sample key still apply.
>
> </details>

## 6. Compare basal and luminal cells

Now update the basal-cell report so its text matches its tables, and compare the two cell types.

1. <a id="s6.1"></a>The tables disappear when you edit. So first write down three things from the **Report** page: how many genes pass the cutoff (add up False and True in the first table), how many of them are higher in lactation, and the first gene of the second table. Then click **Edit** and **Create Report**.

   > **Expected result:** The report opens as plain text. In place of each table is a line that starts with `history_dataset_as_table`.

   Leave those lines as they are. They only say "show the result called Top 20 genes here". The report of a new run shows the results of that run in these places. What you typed is copied word for word. Galaxy can't know that a sentence was about other data, and doesn't warn you.

   Correct this report first, then the workflow, or the next report will have the same sentences.

2. <a id="s6.2"></a>Find `## What I found`. Above the old sentences, write what you noted about the basal cells: how many genes pass, how many of them are higher in lactation, and which gene changes most clearly (the first gene). Add one sentence that compares this with the luminal cells.

3. <a id="s6.3"></a>Delete the old sentences. Click **Save**, then **Preview**.

   > **Expected result:** The report shows its tables again, with your new sentences below the heatmap.

> **Question:** Do basal cells respond in the same way as luminal cells? Compare the number of significant genes, their direction of change, and the 20 gene symbols in the second table. In luminal cells, 1,610 genes pass the cutoff and 941 are higher in lactation. Sorted alphabetically, the top 20 luminal genes are Acacb, Atp2b2, Ceacam10, Cidea, Csn1s2b, Ddah1, Egf, Elovl5, Elovl6, Ggt1, Pmvk, Ppl, Rbp1, Scd1, Slc25a1, Slc30a2, Slc34a2, Slc39a4, Slc39a8, and St6gal1.
>
> <details>
> <summary>Solution</summary>
>
> | Metric | Luminal cells | Basal cells |
> |---|---|---|
> | Genes passing cutoff | 1,610 | 274 |
> | Higher in lactation | 941 (58%) | 115 (42%) |
> | Top-ranked gene | Csn1s2b | Igfbp6 |
>
> The two profiles differ. In luminal cells, more than half of the genes passing the cutoff are higher in lactation (58%), whereas in basal cells fewer than half are (42%). Only Csn1s2b appears in both top-20 lists.
>
> </details>

4. <a id="s6.4"></a>Read the first point below "You can't conclude" in [the limits](#what-you-can-and-cant-conclude). If your comparison draws that conclusion, click **Edit**, change it and click **Save**.

5. <a id="s6.5"></a>Click **This Invocation's Reports**, then the button with the eye (**View**). This is your corrected report, and it is a copy. If you open the tab **Report** again later, it shows the old sentences. **View Existing Reports** there leads to the copy.

   > **Expected result:** Below "What I found", each sentence about luminal cells names them. The numbers 1,610 and 941 stand in no other sentence.

6. <a id="s6.6"></a>Click **Workflows** in the bar on the left and then **Edit** on the card Expression change report. In the bar on the left, click **Report**. Replace the sentences below `## What I found` with this one: `Not written yet. Read the tables above first.`

   > **Expected result:** None of your typed results is left. The three lines that show results are still there.

7. <a id="s6.7"></a>In the bar on the left, click the disk icon (**Save**). In a small window, scroll the bar down to see it. When the word Unsaved at the top is gone, click **Exit**.

## What you can and can't conclude

**You can conclude:**

- **Expression changes in both cell types.** At the same adjusted P-value cutoff (0.01), 1,610 genes pass in luminal cells and 274 pass in basal cells.
- **The top-ranked genes barely overlap.** Among the 20 genes with the smallest P values in each cell type, only Csn1s2b appears in both lists.
- **Genes significant in both cell types mostly shift in the same direction.** Comparing the full filtered lists outside Galaxy shows that 50 of the 65 shared genes move in the same direction. Part of this agreement may reflect luminal cells present in the basal samples (see below), and the two cell populations probably come from the same mice.

**You can't conclude:**

- **That basal cells change less, from the gene counts alone.** How many genes pass a cutoff also depends on measurement precision. Across all 15,804 genes—including those that do not pass—the median measured change is 1.3-fold in basal cells and 1.5-fold in luminal cells (calculated outside Galaxy). With only two mice per group and no direct statistical comparison between cell types, that difference is only suggestive. Write "fewer genes pass the cutoff", not "fewer genes change".
- **That a gene responds differently between cell types because it appears in only one list.** Consider Hmgcr, a gene involved in cholesterol synthesis:

  | Cell type | logFC | Adjusted P value | Passes 0.01? |
  |---|---|---|---|
  | Luminal | -1.7 | 0.00005 | Yes |
  | Basal | -1.2 | 0.012 | No |

  Hmgcr moves in the same direction in both cell types and would pass a 0.05 cutoff in both. Identifying genes that genuinely respond differently requires a statistical test that compares the two fold changes directly.
- **That an unlisted gene is unchanged.** These P values test for a fold change greater than 1.5-fold, so a gene with a real but smaller change cannot pass.
- **That basal cells produce milk proteins.** A small number of luminal cells may be present in the basal samples. Comparing two-mouse averages outside Galaxy, seven other milk-protein genes (including Wap) appear in the basal samples at 2.4 to 2.8% of their luminal levels during pregnancy and 0.5 to 0.7% during lactation. Our interpretation is that trace luminal material explains why all seven genes appear at nearly the same fraction. Csn1s2b is higher, at 5.0% and 0.9%, so luminal carryover may explain only part of its signal.
- **That the top 20 genes have the largest fold changes.** They are ranked by smallest P value, not largest logFC. In luminal cells, Pcp4 shows the largest fold change among all significant genes, yet it does not appear in the top 20.

## Use your own data

**Build your own analysis once, then extract it.** Run your chosen tools inside a single history and embed the results you want to keep in a Galaxy Notebook. In Galaxy 26.2, avoid two pitfalls that break extraction:

- Import your input files directly into that history rather than copying outputs from another history, or a workflow step can lose its input connection.
- When uploading local files from your computer, upload them one at a time and click **Start** after each. Galaxy groups files uploaded together as a single input, which prevents workflow extraction. Pasted URLs do not have this problem.

**Or reuse this workflow** if you already have a differential expression table and a table of expression values. If you complete the exercise at the end of this page, revert its edit to the workflow before reusing it. Compare your files against the two tables below, because a mismatched setting often produces silent errors rather than a warning.

To change a setting, click the box of the tool in the workflow editor. The settings open on the right. If they cover the next box, close them with the cross at the top right of the settings. The cross on a box deletes the tool.

With a keyboard, press Tab in the workflow editor until you reach the button **Output will be visible in history** in the tool's box, then Enter twice to open the settings. The second Enter undoes the first.

**File format and column layout**

| The workflow expects | If yours is different |
|---|---|
| A header name for every column on the first line of both files | Fix missing headers on your computer before uploading, then recount your columns. Many tables exported from R omit a header for the gene ID column, which shifts the remaining column headers one column to the left or drops them—add a header such as GeneID at the start of the first line. If a file has no header row at all, add one so the first gene is not read as column names |
| Tab-delimited text files (typically .tsv or .txt) | Comma-separated CSV files also work. Galaxy will not offer semicolon-delimited CSV files or Excel workbooks as inputs here, so export each sheet as tab-delimited text before uploading. Because Excel exports displayed values, format numbers with enough decimal places and no thousands separators first, and check your gene symbols—Excel converts names such as SEPT2 [into dates](https://doi.org/10.1186/s13059-016-1044-7) |
| Decimal points (such as 0.01) | If your numbers use decimal commas (such as 0,01), export each sheet as tab-delimited text, open it in a plain text editor such as Notepad, and replace every comma with a period. Do not make this replacement in Excel, which can convert values like 9.07 into dates. Leaving decimal commas in place causes silent heatmap color errors or causes every gene to fail the filter |
| Fold change in column 4 of the differential expression table | In Compute, replace `4` in `c4<0` with your fold-change column number |
| Unadjusted P value in column 7 and adjusted P value in column 8 | Update `7` in Sort and `c8` in Filter to match your columns |
| Eight columns in the differential expression table (Compute appends its new column at the end) | In Datamash, change `9` in both **Group by fields** and **On column** to one more than your column count (for example, `11` for a 10-column table). If Genes by direction contains rows other than False and True, this column number is wrong |
| Expression table with 3 gene-annotation columns followed by 12 sample columns | Update `c12-c23` in Cut by adding the column count of your differential expression table to the first and last sample columns of your expression file (here, 8 + 4 = 12 and 8 + 15 = 23). Confirm that the heatmap labels all your samples—punctuation in names can shift slightly, such as `WT-1` becoming `WT.1` |
| Matching header names for the gene ID column in both files | If the two files use different header names for the gene ID column, choose **Yes** under **Keep the header lines** in Join two Datasets |
| Gene symbol in column 2 of the differential expression table | Update `c2` in Cut to your gene-symbol column, or use `c1` to label rows with gene IDs if your table has no symbols |
| Matching gene IDs in column 1 of both files | If the IDs are in another column, update **using column** (differential expression table) and **and column** (expression table) in Join two Datasets. If the two files use different ID systems—such as Entrez and Ensembl—stop and convert them first, because Join two Datasets cannot match across ID types |

**Scale, test definitions, and report text**

| The workflow expects | If yours is different |
|---|---|
| Log-scale fold change defined as first group minus second | If your table uses second group minus first, write `c4>0` in Compute. For linear fold changes (always positive, such as 0.5 for half), use `c4<1`, or `c4>1` for second divided by first. Update the report text describing direction and logFC, then check a familiar gene in the Compute output to confirm its True or False label |
| P values testing for a fold change greater than 1.5-fold | Most differential expression tables test against a null hypothesis of no change (fold change of 1). Update the description in the report accordingly |
| Library-size-normalized expression values on a log scale | If you have raw counts, normalize and log-transform them first—limma handles both, as shown in the GTN tutorial [RNA-seq counts to genes](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/rna-seq-counts-to-genes/tutorial.html#normalization-for-composition-bias). If your values are normalized on a linear scale, choose **Log2(value+1) transform my data** under **Data transformation** in heatmap2 |
| No NA values in numeric columns of the differential expression table | If NA values are present, Compute can fail with "Failed to convert some of the columns". Switch off **Autodetect column types** under **Error handling** in Compute and use `float(c4)` instead of `c4` |
| The study question, dataset citation, and sample labels entered in section 3 | Replace them in the workflow report template, as in [step 6.6](#s6.6) |

Column headers are typed text too: "Higher in lactation" stays the same even when comparing a drug treatment against a control until you update **The new column name** in Compute. Before sharing a report, check every sentence and label against one question: is this true for the current dataset, or only for the first one?

If fewer than 20 genes pass your cutoff, update the phrase "the 20 genes" in the report. With zero or one passing gene, heatmap2 fails because it requires at least two rows to plot. Because Galaxy counts failed jobs toward the completion total, the invocation page can still read "8 of 8 jobs complete." If the count stays below 8 or a **Debug** tab appears, check the run's history for a red dataset.

Before accepting a result with very few or zero significant genes, verify your column indices and decimal points. If both are right, finding few significant genes is still a valid result—though it does not prove that expression is unchanged. Do not loosen the cutoff until genes appear.

**When to stop:** Do not run or interpret this workflow if nobody can confirm the contrast direction (which group was subtracted from which) and no known marker gene resolves it, or if any group has only a single sample.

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
