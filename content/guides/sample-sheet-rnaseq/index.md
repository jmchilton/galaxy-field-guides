---
title: "Which genes change when yeast loses CHD1? RNA-seq from a sample sheet"
tease: "Describe four yeast samples in a sample sheet, run one workflow, and find out which genes change. Then learn to catch the mix-ups that Galaxy can't see."
date: 2026-12-27
draft: true
guide_id: sample-sheet-rnaseq
guide_type: tutorial
topic: transcriptomics
tags: [rna-seq, sample-sheet, deseq2, collections, yeast]
subsites: [global]
level: Introductory
time_estimation: 1H
questions:
  - Which genes change when yeast cells lose the gene CHD1?
  - How do I tell Galaxy which sample belongs to which group?
  - How can I tell if two samples were mixed up?
objectives:
  - Describe the samples of an RNA-seq experiment in a Galaxy sample sheet
  - Check that the files, names and conditions of the samples belong together
  - Predict the sign of a fold change from the reference
  - Say what a list of significant genes shows, and what an empty list can mean
key_points:
  - A sample sheet keeps the description of each sample attached to its data
  - Galaxy can't tell when a label or file is wrong. Check a gene you know before reading the results
  - A fold change is only meaningful when you know which condition is the reference
  - A gene missing from the list may still change
  - Correct labels don't prove what caused a change, because the groups may differ in other ways too
requirements:
  - type: none
    title: An account on a Galaxy server
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [ref-based, rna-seq-viz-with-volcanoplot, rna-seq-genes-to-pathways]
edam_ontology: [topic_3170, topic_3308, topic_0203]
zenodo_link: https://zenodo.org/records/14056162
contributions: {}
maintainers: []
---

DNA in a cell is wrapped around proteins to form nucleosomes, and the protein Chd1 repositions them during transcription. What happens to other genes when a yeast cell loses *CHD1*?

[Lee et al.](https://doi.org/10.1093/nar/gkx321) sequenced RNA from baker's yeast with and without the *CHD1* gene. You start with four count tables, one per sample, giving the number of reads for each gene.

Galaxy handles the analysis in a single workflow, a chain of tools run in sequence. Your part is what no software can do for you: telling Galaxy which sample belongs to which condition, and catching a mix-up before you trust the results.

Section 3 and the final task need a mouse, or a text editor or spreadsheet program.

## 1. Meet the samples

| File | Cells | Condition | Replicate |
|---|---|---|---|
| SRR5085167 | Normal | `wt` | 1 |
| SRR5085168 | Normal | `wt` | 2 |
| SRR5085169 | *CHD1* deleted | `mut` | 1 |
| SRR5085170 | *CHD1* deleted | `mut` | 2 |

Here, `wt` stands for wild type, and the replicate number only distinguishes the two samples within each group. The sample names come from the public GEO archive ([GSE90997](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE90997)). For this guide, the reads were subsampled to 5% of the original dataset so the workflow finishes in a few minutes.

> **Question:** In the `mut` samples, *CHD1* has been deleted. How many *CHD1* reads do you expect to see there? Write your answer down.
>
> <details>
> <summary>Solution</summary>
>
> None, or very few—a deleted gene produces no RNA. A sample with many *CHD1* reads can't be a deletion sample, whatever its label says.
>
> </details>

## 2. Get the annotation and the workflow

1. <a id="s2.1"></a>Sign in to a server with Galaxy 26.2 or later, such as [usegalaxy.org](https://usegalaxy.org). The panel on the right is your history, where Galaxy keeps files and results. Click the plus sign (**Create new history**) at its top. With a new account you see no change, because your history is still empty.

2. <a id="s2.2"></a>Click the pencil icon (**Edit**) beside the words "Unnamed history", replace these words in the box with `CHD1 RNA-seq` and click **Save**.

3. <a id="s2.3"></a>In the bar on the left, click **Upload**, then **Paste Links/URLs**. Paste this link into the box and click **Add URLs**.

   ```text
   https://zenodo.org/records/14056162/files/Saccharomyces_cerevisiae.R64-1-1.113.gtf
   ```

   This file is the gene annotation. It says where each gene lies and what it is called.

4. <a id="s2.4"></a>In the column **Name**, replace the file name with `Yeast gene annotation`. Click **Start**.

   > **Expected result:** Within about a minute, or later on a busy server, the history has a green item with this name. Click the name to see its size: 41,879 lines.

   > **Likely mistake:** The item is red, because its download failed. Click its name to see why. "Failed to fetch url" with the number 504 means that the server with the file was too slow.
   >
   > **Recovery:** On the red item, click the trash can (**Delete**). Wait a few minutes. Then repeat [steps 2.3](#s2.3) and [2.4](#s2.4). If you still see **Paste Links/URLs**, start there, because clicking **Upload** would close this panel. If it fails again, wait longer.

   Don't upload the count tables here. The sample sheet will fetch them.

5. <a id="s2.5"></a>Download the workflow, [rnaseq_sample_sheet.ga](files/rnaseq_sample_sheet.ga). In the bar on the left, click **Workflows**, then **Import** at the top.

6. <a id="s2.6"></a>Click **Upload file**, then the box below "Browse for a file". Choose the file you downloaded and click **Import**.

   > **Expected result:** The list has a card for the workflow. Its name starts with "RNA-seq differential expression", and the end may be cut off.

## 3. Describe the samples

A collection is a set of files that Galaxy handles as one item, and a sample sheet attaches a small metadata table to it—one row per sample, with columns describing it. This workflow requires a condition for every sample. A replicate number is optional when you fill in the table inside Galaxy, and the analysis here does not use it.

You build the sample sheet directly inside the workflow form. By pasting only the file links, you let Galaxy extract each sample name from its URL, keeping every name paired with the right file from the start.

Steps 3.2 to 3.6 need a mouse. After step 3.1, there is a keyboard-only option.

1. <a id="s3.1"></a>On the card of the workflow, click the blue button with the triangle, at the bottom right (**Run workflow**). If you don't see the card, click **Workflows** in the bar on the left.

   > **Expected result:** A form with eight inputs, some of them further down. The first is called Sample sheet of count tables.

   <details>
   <summary>With a keyboard only: do this instead of steps 3.2 to 3.6</summary>

   Make the sheet in a text editor or a spreadsheet program. The first row holds `URI`, `Element identifier`, `Condition` and `Replicate`. Don't leave it out: Galaxy would take your first sample for it, without a message. Then comes one row for each sample, with its link from [step 3.3](#s3.3), its name, and the values from section 1. Fill in every replicate, because an empty cell stops the import. Compare each row with section 1, and save the file as tab-separated text (`.tsv`).

   In the form, go to Create and press Enter. Press Tab until you reach "Already have a completed workbook? Upload it here." and press Enter. Choose your file. The table then shows your four samples. If it says "No Rows To Show", the file has spaces instead of tabs. Press Tab until you reach Import, and press Enter. Go on at the expected result of [step 3.6](#s3.6). Your sheet is then called Sample Sheet for Workflow Input.

   </details>

2. <a id="s3.2"></a>In the first input, click **Create**. A small guide opens inside the form. Click the card **Pasted Table** (scroll down if you don't see it), then **Next**.

3. <a id="s3.3"></a>Paste these four links into the box. They differ in only one digit, so copy all four at once. Then click **Next** below the box (scroll down if you don't see it). Click only once, because the button **Import** then appears in about the same place.

   ```text
   https://zenodo.org/records/14056162/files/SRR5085167.tabular
   https://zenodo.org/records/14056162/files/SRR5085168.tabular
   https://zenodo.org/records/14056162/files/SRR5085169.tabular
   https://zenodo.org/records/14056162/files/SRR5085170.tabular
   ```

   > **Expected result:** A table with four rows. If you don't see the headers, scroll up. If the table disappears, start again at [step 3.1](#s3.1). The second column holds the names SRR5085167, SRR5085168, SRR5085169 and SRR5085170. The third column is Condition, and the fourth is Replicate. If names or headers are cut off, pull the line at the right of the column's header.

   > **Likely mistake:** A name is longer than the others and goes on with `.tabular_2`. Then the same link is there twice.
   >
   > **Recovery:** Click **Back**, empty the box, and paste the four links again.

4. <a id="s3.4"></a>Fill in the table, one row at a time. Press Tab only once in each row. After the replicate, Tab leads to the name of the next sample, and what you type then replaces that name.

   In each row, click the cell under Condition, type the condition from section 1, press Tab, type the number of the replicate, and press Enter.

   > **Expected result:** All four rows have a condition and a replicate, and the names are still the four SRR names. If a name has changed, click it, type the right one and press Enter.

   ![The table in the form. SRR5085167 has wt and 1, SRR5085168 wt and 2, SRR5085169 mut and 1, SRR5085170 mut and 2](images/s3.4-sheet.png "The filled sheet. The links are cut off before the digit that differs, so go by the names")

5. <a id="s3.5"></a>Compare each row with the table in section 1. Galaxy knows neither your experiment nor your lab book, so it can't find a wrong label.

6. <a id="s3.6"></a>Scroll down to the box **Collection Name** below the table. It holds a name already. Replace it with `CHD1 samples` and click **Import**.

   > **Expected result:** The first input at the top of the form soon holds CHD1 samples. Within about a minute, or later on a busy server, the line below it reads "Columns: Condition: wt, mut · Replicate: 1, 2". Until then it says that the values appear once the sample sheet is populated. The small guide stays open with a turning circle, but the import is done.

   > **Likely mistake:** The line shows three conditions, such as wt, WT and mut, or only "Replicate: 1, 2". A condition is spelled in two ways, or all cells under **Condition** are empty. Galaxy shows a green tick all the same.
   >
   > **Recovery:** Make the sheet again from [step 3.1](#s3.1). The newest sheet is then chosen in the form.

   > **Likely mistake:** The line is missing, and the new sheet is red in the history, because a download failed. The form holds it all the same and says "Sample sheet collection successfully created!". Click the name of the red item to see why. "Failed to fetch url" with the number 504 means that the server with the files was too slow. Click **History: CHD1 RNA-seq** to go back.
   >
   > **Recovery:** Wait a few minutes. Then make the sheet again from [step 3.1](#s3.1). The new form leaves out the red sheet. If it fails again, wait longer.

## 4. Choose the comparison and run

Two settings control the comparison:

- **The design formula** specifies which sample variable explains differences in expression. Writing `~ Condition` tells DESeq2 to compare samples by condition, and the name must match the column header in your sample sheet.
- **The reference level** is the baseline condition you compare against. A positive fold change means expression is higher than in the reference, while a negative fold change means it is lower.

> **Question:** You will use `wt` as the reference level. Will the fold change for *CHD1* itself be positive or negative?
>
> <details>
> <summary>Solution</summary>
>
> Negative, because there is less *CHD1* RNA in `mut` than in `wt`.
>
> </details>

1. <a id="s4.1"></a>Look at the second input, **Gene annotation**, below the small guide (scroll down if you don't see it). Galaxy has filled it in.

   > **Expected result:** It holds Yeast gene annotation.

2. <a id="s4.2"></a>Set four values further down. All boxes but the first hold a value already, which you replace. Leave the other settings as they are.

   - **Reference level**: `wt`
   - **Gene to check the samples with**: `YER164W`, the systematic name of *CHD1*. The count tables use these names
   - **Adjusted p-value threshold**: `0.1`
   - **log2 fold change threshold**: `0.5`

   The last two decide which genes get onto the list. They are looser than the values in the form, because this small dataset has little evidence for each gene.

3. <a id="s4.3"></a>At the top of the form, click **Run Workflow**.

   > **Expected result:** A page that counts the jobs. After two to four minutes, or longer on a busy server, it says "24 of 24 jobs complete", and none has failed. A job is one run of a tool. For a moment the page can say "20 of 20", while Galaxy still adds jobs. Wait for 24, and not for the diagram of the workflow, where one box can stay gray with a clock.

   > **Likely mistake:** The page says "Invocation scheduling failed" and names Parse parameter value. That step isn't the cause. It only waited for one that stopped.
   >
   > **Recovery:** Look for a red item in the history and click its name.
   >
   > - If it is Sample sheet table, a condition is empty or has a space beside it.
   > - If its text says "Reference level 'WT' not found", the reference isn't spelled as in the sheet. Click **Rerun** at the top of the page, correct it, and click **Run Workflow**.
   > - If its text starts with "primary factor: Condition", scroll down in it to the table of samples. A condition is spelled in two ways.
   >
   > For a wrong sheet, start again from [step 3.1](#s3.1).

## 5. Check the samples before the genes

A sample mix-up triggers no error message, and every job still turns green. Check the samples first before scrolling down to the gene list.

1. <a id="s5.1"></a>On the page of the run, click **Report**. Look only at the first table, below "Check the samples first".

   > **Expected result:** A table with four rows. Its columns are sample, Condition, "normalized reads of YER164W" and "same numbers as".

DESeq2, the statistical tool behind this report, adjusts raw read counts for sequencing depth so that samples can be compared directly. Those adjusted values are the normalized reads.

> **Question:** Are your samples in order? Check two things: does *CHD1* expression match the condition in every row as you predicted in section 1, and does any sample share identical counts with another?
>
> <details>
> <summary>Solution</summary>
>
> | sample | Condition | normalized reads of YER164W | same numbers as |
> |---|---|---|---|
> | SRR5085167 | wt | 15.9 | no other sample |
> | SRR5085168 | wt | 28.0 | no other sample |
> | SRR5085169 | mut | 0 | no other sample |
> | SRR5085170 | mut | 0 | no other sample |
>
> *CHD1* matches the conditions: reads are present in `wt` and absent in `mut`. The `wt` counts are modest because the dataset was subsampled to 5% of the original reads. No two samples are identical, so you can move on to the gene list.
>
> </details>

> **Question:** In another run, the two `wt` samples had 15.9 and 0 normalized reads of *CHD1*, while the two `mut` samples had 28.0 and 0. Every job turned green, yet the list of significant genes was empty. What happened?
>
> <details>
> <summary>Solution</summary>
>
> The `wt` sample with 0 reads must have come from *CHD1*-deletion cells, and the `mut` sample with 28.0 reads from wild-type cells. One `wt` sample and one `mut` sample were swapped—either their labels or their files. Without checking this table first, you could mistakenly conclude that no genes changed.
>
> </details>

> **Likely mistake:** In your table, *CHD1* doesn't match the condition in one or more rows, two samples have identical counts, or the table says "gene not found".
>
> **Recovery:** Stop before reading the rest of the report. If the table says "gene not found", your sample sheet is fine and `YER164W` was mistyped in the workflow form—reopen the form as in [step 3.1](#s3.1) and repeat section 4. Otherwise, rebuild the sample sheet from [step 3.1](#s3.1) and repeat all of section 4.
>
> <details>
> <summary>What may have happened</summary>
>
> The last column shows what happens to the gene list under each kind of mix-up on this dataset.
>
> | You see | Possible cause | Effect on the gene list |
> |---|---|---|
> | One or two rows don't match | One wrong label, or two labels or files swapped | Empty |
> | No row matches | All labels swapped | The right genes, with every fold-change sign flipped |
> | Another sample's name in the last column | One file included twice, and another missing | Plausible-looking, but wrong |
>
> </details>

## 6. Read the list of genes

1. <a id="s6.1"></a>In the report, scroll down to "Significantly differentially expressed genes". Scroll inside the table: down for the last genes, and to the right for the last columns.

   > **Expected result:** 14 genes, one in each row. The first is YML123C, with a log2(FC) of about -1.95. The last is YKL081W, which you see only after scrolling down.

You need four of the columns:

| Column | What it shows |
|---|---|
| log2(FC) | Expression change in `mut` relative to `wt`, on a log2 scale: 1 means twice as much, -1 means half, and -2 means a quarter |
| P-value | How unlikely a difference at least this large would be if the gene did not actually change (smaller values mean stronger evidence) |
| P-adj | The P-value after multiple-testing correction across thousands of genes |
| Gene name | The common gene symbol (for example, YML123C is *PHO84*, which encodes a phosphate transporter) |

Because the column headers scroll out of view as you move down, note that log2(FC) is the third column and Gene name is the last. To match a fold change to its gene name, scroll horizontally only so the row stays aligned.

> **Question:** Is *PHO84* RNA more abundant or less abundant in cells lacking *CHD1*, and by roughly how much?
>
> <details>
> <summary>Solution</summary>
>
> Less abundant, because the fold change is negative and `wt` is the reference. A log2(FC) of -1.95 is close to -2, which means roughly a quarter as much RNA.
>
> </details>

> **Question:** How many of the 14 genes show higher expression without *CHD1*, and which ones are they?
>
> <details>
> <summary>Solution</summary>
>
> Two: *BNA4* (YBL098W) and *BAT2* (YJR148W), both with positive fold changes. The remaining twelve have lower expression.
>
> </details>

> **Question:** What would the log2(FC) of *PHO84* be if you chose `mut` as the reference level instead?
>
> <details>
> <summary>Solution</summary>
>
> About +1.95. *PHO84* has 210.5 and 180.4 normalized reads in `wt` compared with 48.6 and 52.4 in `mut`. Those averages are roughly 195.4 and 50.5, so `wt` has 3.87 times as many reads, and log2(3.87) is 1.95. The underlying cells have not changed—only the direction of the comparison is reversed.
>
> You would also get this exact list if all sample labels were swapped by mistake. The gene list alone cannot distinguish between a flipped reference and swapped labels, whereas the *CHD1* counts in the first table can.
>
> </details>

***CHD1* appears on the list too,** with a log2(FC) of about -7.18, but avoid converting this value into a fold ratio. Because both `mut` samples had 0 reads, the true `mut`-to-`wt` ratio is 0, whose logarithm is undefined. DESeq2 substitutes a small non-zero value so it can still report an estimate. What the data actually show is that *CHD1* reads were present in `wt` and absent in `mut`.

Below the table, the report also includes two plots of the same results, which this guide does not use.

2. <a id="s6.2"></a>In the history, click the eye icon (**View**) of Annotated DESeq2 results table. It holds all genes and opens in place of the report. Go to the twelfth gene, YHR174W (*ENO2*), and look at its log2(FC) in column 3. Then look at its P-adj in column 7. If you don't see column 7, scroll to the right inside the table. The gene stays in the twelfth row.

   > **Expected result:** The log2(FC) is about -0.26 and P-adj about 0.02.

> **Question:** *ENO2* has a smaller P-adj than three of the genes on the significant list. Why was it excluded?
>
> <details>
> <summary>Solution</summary>
>
> Its fold change is too small. To make the list, a gene must pass both thresholds: a P-adj below 0.1 and a log2(FC) above 0.5 or below -0.5. *ENO2* may still be genuinely changing by roughly a sixth, even though it falls short of the fold-change cutoff.
>
> </details>

> **Question:** Someone gets an empty gene list and writes, "No genes changed." Name two other explanations for an empty list.
>
> <details>
> <summary>Solution</summary>
>
> - **Labels or files were mixed up.** Check the first table of the report to rule this out.
> - **No gene passed the chosen thresholds.** With few replicates or shallow sequencing depth, real expression changes often fail to reach significance.
>
> It is also possible that very little actually changed, but an empty list alone cannot prove that.
>
> </details>

## What you can and can't conclude

**You can conclude:**

- **In these samples, cells lacking *CHD1* have less *PHO84* RNA**—about a quarter of the wild-type level, backed by strong statistical evidence (P-adj of roughly 8 in 100 billion).
- **The sample labels match their conditions** as far as *CHD1* expression can verify. A swap between two replicates within the same group would not be visible here, though it would not alter the comparison either.

**You can't conclude:**

- **That losing *CHD1* directly caused these expression changes.** Correct labels do not prove causation, because the two groups may differ in other ways too. For example, yeast induces *PHO84*, *PHO5*, *VTC3*, and *VTC4* under phosphate starvation ([Ogawa et al.](https://doi.org/10.1091/mbc.11.12.4309), [Korber and Barbaric](https://doi.org/10.1093/nar/gku784)). All four genes appear on your list at higher levels in `wt` than in `mut`, raising the possibility that the `wt` cultures experienced lower phosphate levels unrelated to *CHD1*. That is a hypothesis this dataset cannot test: although the paper reports a single growth medium for all cultures, unintended differences between batches can still arise. Even if *CHD1* loss is responsible, it may act indirectly through downstream regulators.
- **That every gene on the list is truly changing.** The test behind P-adj evaluates whether a gene changes at all. In this run, 15 genes have a P-adj below 0.1 (the 14 on the list plus *ENO2*), and on average up to about 1 in 10 genes passing that threshold may be false positives.
- **That unlisted genes did not change.** Another 2,756 tested genes have a P-adj above 0.1, which reflects insufficient evidence rather than proof of no change. Meanwhile, the 0.5 log2 fold-change threshold is a post-test filter that excludes genes with smaller measured shifts, and of the 5,734 genes with any reads, 2,963 had counts too low for DESeq2 to compute a P-adj (shown as `NA` in the full results table).
- **How much these changes vary across independent cultures.** Two samples per group provide little information about biological variability, and the GEO archive does not specify how the replicates were prepared. For your own experiment, plan more than two biological replicates and grow each culture independently.
- **That the published study reached the same gene list.** The authors analyzed the full sequencing dataset and focused on different questions, such as how completely introns are spliced from RNA, and we have not compared their gene list with ours.

## Use your own data

You need one count table per sample along with the matching gene annotation used during counting, in GTF format (`.gtf`). If you are starting from raw sequencing reads, follow the Galaxy Training Network (GTN) tutorial [Reference-based RNA-Seq data analysis](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/ref-based/tutorial.html) to generate count tables first.

If you use only a keyboard, your count tables need open links so you can use the method in [step 3.1](#s3.1). For tables already in Galaxy or on your computer, ask someone with a mouse to help: the **Flat List**, **An Existing Collection**, and **Select collection** cards respond only to a mouse or touch screen.

Counts must be raw, unnormalized whole numbers—decimal values will stop the workflow. You can round estimated gene counts from tools like Salmon or RSEM, but never round normalized values such as TPM, because doing so can silently produce wrong results.

**First, check that the workflow fits your experiment.** It requires two conditions with at least two biological replicates in each—every sample in a group must come from an independent culture, animal, or patient.

| Your experiment | What to do |
|---|---|
| A group has only one sample | Stop, even though the workflow will still run. A single sample cannot measure biological variability within a group |
| Your samples are paired (for example, before and after treatment from the same patient, or treated and untreated cells from the same culture) | Under `Replicate`, enter the same patient or culture number for both samples in each pair. In the workflow form, change **DESeq2 design formula** to `~ Replicate + Condition`, keeping `Condition` last so the analysis compares within each pair. Using `~ Condition` alone can silently miss most real changes. If your samples are not paired, keep `~ Condition` |
| Samples differ in another known factor, such as processing day or sequencing protocol | Stop, unless your samples are paired and both members of each pair share that factor, in which case the paired design accounts for it. Otherwise, this workflow ignores batch factors without warning—see the GTN tutorial above for multi-factor designs. If all treated samples were prepared on one day and all untreated samples on another, no analysis can separate treatment from batch |
| One biological sample was sequenced twice | Treat it as a single sample and sum the counts from both runs. Entering technical replicates as separate samples can silently inflate the gene list with false positives |
| Three or more conditions | Build a separate sample sheet for each pair of conditions you want to compare—the workflow stops if given three or more |

**Next, check the format of your count tables.** If all samples were counted with the same tool and annotation, and each file has two columns (gene ID and count) with a header row, you can go straight to building the sample sheet. Otherwise:

| Your tables | What goes wrong, and what to do |
|---|---|
| Files come from different sources or were sorted differently | With headers enabled, the workflow joins tables row by row without verifying that gene IDs match. When two of the four yeast tables were sorted differently, DESeq2 silently returned 3,616 genes instead of 14, and even the control gene check can still appear normal. **Verify gene order,** as described below |
| The first line is already a gene (no header row) | The workflow silently drops that first gene. **Switch off Count tables have header** in the workflow form |
| Three or more columns with no header row (such as STAR output) | With **Count tables have header** switched off, DESeq2 silently uses only the last column, which can yield an empty gene list. **Trim the tables to two columns,** as described below |
| Three or more columns with a header row (such as command-line featureCounts output) | The workflow stops with an error. **Trim the tables to two columns,** as described below |
| A single matrix table contains all samples | The workflow cannot read a combined matrix directly. **Split it into per-sample tables,** as described below |

<details>
<summary>How to reformat your tables in Galaxy</summary>

If you already have one file per sample, upload them into Galaxy as a collection. Selecting that collection as a tool's input lets you reformat every sample in a single run, and you can build your sample sheet from the final output collection.

Each time you run **Cut**, make sure you select your own table or collection under **From**, because Galaxy defaults to the most recent table in your history.

- **Convert CSV files before using Cut:** Running **Cut** directly on a CSV file can silently pull counts from the wrong column. Click the pencil icon (**Edit attributes**) beside the dataset in your history and open the **Datatypes** tab. Under **Convert to Datatype**, leave **Target datatype** set to tabular and click **Create Dataset**. For a collection, open the **Convert** tab instead, choose **Convert CSV to tabular**, and click **Convert Collection**. Then run **Cut** on the newly created tabular item (the one with the higher history number).
- **Verify gene order:** Strip the header row from each table using **Remove beginning**, then switch off **Count tables have header** in the workflow form. Without headers, DESeq2 checks that every file lists the same genes in the same order and stops if they do not. Click any red error item in the history—if it reports "Gene IDs (first column) differ between files.", sort the tables with **Sort** using **Alphabetical sort** under **with flavor**. Build a new sample sheet from the sorted tables, switch off **Count tables have header** again, and rerun. If the workflow still stops, the files contain different sets of genes, and you will need to recount all samples using one annotation.
- **Trim the tables to two columns:** STAR count tables start with four summary lines beginning with `N_`. Remove those four lines with **Remove beginning**, then use **Cut** to keep two columns: `c1,c2` for an unstranded library, or `c1,c3` or `c1,c4` for a stranded library (the GTN tutorial linked above explains how to determine strandedness). For other multi-column tables, keep only the gene ID and count columns, such as `c1,c7` for featureCounts. Switch off **Count tables have header** if your files lack column headers (as with STAR), or leave it on if they have headers.
- **Split a combined matrix into per-sample tables:** Run **Cut** once per sample, keeping the gene ID column (usually `c1`) and that sample's count column (for example, `c1,c7`). Watch out for tables exported from R, where the header row often has one fewer column name than the data rows. That shifts every column header one position to the left, so the header printed above the gene IDs actually belongs to column 2, the next header to column 3, and so on. Also note that if the header line starts with `#` (such as `#KEY`), **Cut** drops it, so you must switch off **Count tables have header** in the workflow form. Rename each output after its sample before cutting the next one.
- **Build a collection from individual files:** Click **Select Items** (the checkbox icon) at the top of the history, then check the box next to each file. Click the selection count button and choose **Advanced Build List**. Pick the **Flat List** card (this needs a mouse), click **Next**, enter a name, and click **Build**. Avoid **Auto Build List**, because it groups names like `wt_1` and `wt_2` into paired collections that the sample sheet builder does not offer.

</details>

**Build the sample sheet using the option that matches where your files live:**

| Your files | Do this |
|---|---|
| Open links | Follow section 3. If you have many samples, click "Download this as spreadsheet and fill it in outside of Galaxy." below the table, fill in every replicate cell, and upload the completed file via "Already have a completed workbook? Upload it here." |
| Open links in an existing spreadsheet | Copy the entire table from your spreadsheet and paste it in [step 3.3](#s3.3). The header row must read `URI`, `Element identifier`, `Condition`, and `Replicate`—without it, Galaxy silently drops your conditions and replicates. Fill in every replicate cell, or the import stops with "Unknown error" (your table stays open, so you can fill in the missing numbers and click **Import** again). Double-check that each name matches its link, since both come from your table |
| Already in Galaxy as a collection | In [step 3.2](#s3.2), choose the **An Existing Collection** card and select your collection. This needs a mouse. The final button is labeled **Build** instead of **Import** |
| Stored on your computer | First save Excel workbooks and semicolon-separated CSV files as tab-separated text (`.tsv`). Comma-separated CSV files work directly unless you need **Cut** (see above). Upload the files as a collection—the guide on [sample names and collections](/guides/workbook-import/#use-your-own-data) walks through this—then follow the existing-collection steps above |

Avoid purely numeric sample names such as `01`, and do not use `#` or apostrophes (such as `5' end`) in sample names or conditions, because DESeq2 stops on them.

**Choose a control gene before looking at any results.** Pick a gene whose expected expression in each sample you already know from the experiment, with plenty of reads where it is active. Good choices include:

- a gene you overexpressed or deleted completely (after a partial deletion, truncated RNA may still be detected)
- a tissue-specific gene expressed in only one of your tissues
- a Y-chromosome gene, if you know the sex of each donor.

This check only catches swaps between samples that differ in the control gene. For instance, a Y-chromosome gene cannot detect a swap between a treated and an untreated male donor, even though that swap will distort your results.

Enter the gene ID exactly as it appears in the first column of your count tables—for example, `ENSG00000229807` rather than *XIST*—or the report will say "gene not found". If you have no suitable control gene, leave the setting at `none`. In that case, the table still flags duplicate files, though it cannot verify your condition labels.

**Before running the workflow, verify four settings in the form:** the gene annotation, the reference level (spelled exactly as in your sample sheet), the control gene, and **Count tables have header**. For paired designs, update the design formula as well. Leave the two significance thresholds at their defaults (0.05 and 1), or pick your own cutoffs before looking at the results.

**After the run finishes, check for failed jobs.** Galaxy includes failed jobs in its completed count, so watch for warning signs: a **Debug** tab, an "Invocation scheduling failed" message, or a job count that stalls below 24. Click any red item in your history to inspect the error message.

**Check your sample labels even when the gene list is not empty.** In larger experiments, a swap may shrink the list rather than empty it—in simulated data with six samples per group, swapping two labels reduced the result from 328 genes to 44. Start with the first table in the report, then click **Diagnostic plots from DESeq2** to download a PDF. On the first page (a PCA plot), each point represents a sample, and similar samples cluster together. If a point falls among the opposite group, check your lab notes for that sample, but never relabel a sample based on the plot alone. Keep in mind that this plot cannot reveal a swap of all labels, and in paired designs, the two samples from the same culture or patient often cluster together normally rather than indicating a mix-up. If you cannot inspect the plot, rely on the first table.

**If Chromosome is `NA` in every row,** your annotation file uses different gene IDs from your count tables, though this does not affect the log2(FC) values or P-values. If a well-expressed gene has `NA` for its P-value, one sample is an extreme outlier relative to the rest of its group, so DESeq2 did not test it.

The final task takes about 15 more minutes.

> **Your turn:** A colleague has made a sample sheet for the same yeast experiment, with names and labels of their own. With the thresholds and the gene for the check of section 4, they got 13 genes, only one of them higher without *CHD1*. There is a mistake in the sheet.
>
> Copy all five lines at the end of this task and find the mistake. Open the form again as in [step 3.1](#s3.1) and choose the card **Pasted Table** as in [step 3.2](#s3.2). Paste the lines, correct them in the box and click **Next**. Leave **Collection Name** as it is and click **Import**. The first input soon holds the new sheet, but its files are still on their way. Go on when the line below it reads "Columns: Condition: no_chd1, normal · Replicate: 1, 2".
>
> With a keyboard only, correct the lines in a text editor and save them as a `.tsv` file. Bring it in as [step 3.1](#s3.1) says, and wait for the same line.
>
> **Only if the line doesn't come and the new sheet is red in the history:** a download failed, as in the second likely mistake of [step 3.6](#s3.6). Wait a few minutes, then open the form again as in [step 3.1](#s3.1). With a mouse, paste the five lines and correct them again, because the new form doesn't keep them. With a keyboard only, bring in your file again.
>
> Choose the **Reference level** so that a positive change means higher without *CHD1*. Set the gene for the check and the two thresholds as in [step 4.2](#s4.2), because the form has forgotten them. Run the workflow as in [step 4.3](#s4.3). Then tell your colleague:
>
> - what was wrong, which line you changed, and what you still have to ask them
> - what the last two columns of the first table said in their own report. (Work it out from their sheet and your own table in section 5, without another run. Rough numbers of reads are enough.)
> - what the first table shows now
> - which reference level you chose, and what a positive change would mean with the other one
> - which genes are higher without *CHD1*.
>
> ```text
> URI	Element identifier	Condition	Replicate
> https://zenodo.org/records/14056162/files/SRR5085170.tabular	culture_1	no_chd1	1
> https://zenodo.org/records/14056162/files/SRR5085167.tabular	culture_2	normal	1
> https://zenodo.org/records/14056162/files/SRR5085169.tabular	culture_3	no_chd1	2
> https://zenodo.org/records/14056162/files/SRR5085167.tabular	culture_4	normal	2
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **What was wrong:** culture_2 and culture_4 had the same file, so one sample was there twice. SRR5085168, a normal sample, was missing. The table in section 1 shows it.
> - **The line you changed:** culture_2 or culture_4. Ask your colleague which of the two is SRR5085168, because the file names can't tell you which culture was which. For this result it makes no difference.
> - **Their own report:** In the last column, culture_2 and culture_4 named each other, and the two others had "no other sample". *CHD1* had the same reads in both, and 0 in the two others, which fits the labels. Only the links and the last column of the table show this mistake. For the number of reads, "about 16" is enough, and so is "the same in both, and more than 0". You couldn't know the exact number, 15.1. It isn't 15.9, as in your own table, because DESeq2 works out its correction from all samples of a run. So the number changes a little when one sample is different.
> - **The first table now:** "no other sample" in all four rows. *CHD1* has 15.9 and 28.0 reads in the two `normal` samples, and 0 in the two others.
> - **Reference level:** `normal`. A positive change means higher than in the reference, so the reference must be the cells that still have *CHD1*. With `no_chd1`, a positive change would mean lower without *CHD1*.
> - **Higher without *CHD1*:** *BNA4* and *BAT2*. If your answer names only *BNA4*, the mistake is still there. If it names twelve genes, you chose `no_chd1`, or you took the genes with a negative sign.
>
> </details>
