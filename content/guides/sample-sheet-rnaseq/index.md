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
  - How do I notice that two samples were mixed up?
objectives:
  - Describe the samples of an RNA-seq experiment in a Galaxy sample sheet
  - Check that the files, names and conditions of the samples belong together
  - Predict the sign of a fold change from the reference
  - Say what a list of significant genes shows, and what an empty list can mean
key_points:
  - A sample sheet keeps the description of each sample attached to its data
  - Galaxy can't see that a label or a file is wrong. Check a gene you know before you read the list
  - A fold change means something only when you know the reference
  - A gene that isn't on the list may still change
  - Right labels don't show what caused a change, because the groups may differ in something else too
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

DNA in a cell is wrapped around proteins, in packages called nucleosomes. The protein Chd1 moves these packages while genes are being read. What happens to the other genes when a yeast cell has no Chd1?

[Lee and others](https://doi.org/10.1093/nar/gkx321) sequenced the RNA of baker's yeast with and without the gene *CHD1*. You get four count tables, one for each sample, with the number of reads for each gene.

The computing is one workflow, a chain of tools that Galaxy runs for you. Your part is the one that no program can do: saying which sample is which, and noticing when that went wrong.

Section 3 and the final task need a mouse, or a text editor or spreadsheet program.

## 1. Meet the samples

| File | Cells | Condition | Replicate |
|---|---|---|---|
| SRR5085167 | Normal | `wt` | 1 |
| SRR5085168 | Normal | `wt` | 2 |
| SRR5085169 | *CHD1* deleted | `mut` | 1 |
| SRR5085170 | *CHD1* deleted | `mut` | 2 |

`wt` stands for wild type. The replicate number only tells the two samples of a group apart. The names come from the public archive ([GSE90997](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE90997)). For this training, the reads were cut down to 5% of the original, so that everything runs in minutes.

> **Question:** In the `mut` samples the gene *CHD1* is gone. How many reads of *CHD1* do you expect there? Write your answer down.
>
> <details>
> <summary>Solution</summary>
>
> None, or very few. A gene that isn't there can't make RNA. A sample with many *CHD1* reads can't be a deletion sample, whatever its label says.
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

A collection is a set of files that Galaxy handles as one item. A sample sheet is a collection with a small table attached: one row for each sample, with columns that describe it. This workflow needs a condition for each sample. A replicate number is optional if you fill in the table in Galaxy, and the analysis in this guide doesn't use it.

You make the sheet inside the form of the workflow. You paste only the links, and Galaxy takes each name from its link. So each name starts beside the right file.

Steps 3.2 to 3.6 need a mouse. After step 3.1 there is a way with the keyboard only.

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

Two settings decide what is compared with what:

- **The design formula** says what explains the differences between the samples. `~ Condition` means "the condition does". The name must be written like the column of the sheet.
- **The reference level** is the condition you compare against. A gene with a positive change is higher than in the reference, and one with a negative change is lower.

> **Question:** You are going to use `wt` as the reference. Will the change of *CHD1* itself be positive or negative?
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

A mix-up of samples gives no message, and every job is green. So check the samples first, and don't scroll down to the genes yet.

1. <a id="s5.1"></a>On the page of the run, click **Report**. Look only at the first table, below "Check the samples first".

   > **Expected result:** A table with four rows. Its columns are sample, Condition, "normalized reads of YER164W" and "same numbers as".

DESeq2, the tool behind this report, corrects the reads for how deeply each sample was sequenced, so that you can compare samples. These are the normalized reads.

> **Question:** Are your samples in order? Answer two questions. Does *CHD1* fit the condition in every row, as you predicted in section 1? And does any sample have the same numbers as another one?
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
> *CHD1* fits: some reads in `wt`, none in `mut`. The numbers in `wt` are small because the reads were cut down to 5%. No two samples are the same. You can go on to the genes.
>
> </details>

> **Question:** In another run, the two `wt` samples had 15.9 and 0 reads of *CHD1*, and the two `mut` samples 28.0 and 0. Every job was green, and the list of genes was empty. What happened?
>
> <details>
> <summary>Solution</summary>
>
> The `wt` sample with 0 reads must come from deletion cells, and the `mut` sample with 28.0 from normal ones. One `wt` sample and one `mut` sample changed places, by their labels or by their files. We did this on purpose. Without this table, you might write that no gene changes.
>
> </details>

> **Likely mistake:** In your own table, *CHD1* doesn't fit the condition in some row, two samples have the same numbers, or it says "gene not found".
>
> **Recovery:** Don't read the rest of the report. If the table says "gene not found", your sheet is fine, and `YER164W` is mistyped in the form. Open the form again as in [step 3.1](#s3.1) and do only section 4 again. Otherwise, make the sheet again from [step 3.1](#s3.1), then do all of section 4 again.
>
> <details>
> <summary>What may have happened</summary>
>
> The last column says what we got when we did each one on purpose.
>
> | You see | It may mean | The list of genes |
> |---|---|---|
> | One or two rows don't fit | One wrong label, or two labels or files swapped | Empty |
> | No row fits | All labels swapped | The right genes, with every sign wrong |
> | The name of another sample in the last column | One file twice, and another missing | Believable, but not the right one |
>
> </details>

## 6. Read the list of genes

1. <a id="s6.1"></a>In the report, scroll down to "Significantly differentially expressed genes". Scroll inside the table: down for the last genes, and to the right for the last columns.

   > **Expected result:** 14 genes, one in each row. The first is YML123C, with a log2(FC) of about -1.95. The last is YKL081W, which you see only after scrolling down.

You need four of the columns:

| Column | What it holds |
|---|---|
| log2(FC) | The change, `mut` compared with `wt`, on a log2 scale. 1 is twice as much, -1 is half, -2 is a quarter |
| P-value | How surprising a difference this large or larger would be if the gene didn't change at all. Small is surprising |
| P-adj | The P value, adjusted because thousands of genes were tested at once |
| Gene name | The short name. YML123C is *PHO84*, which brings phosphate into the cell |

The headings scroll away with the rows. log2(FC) is the third column, and Gene name is the last. To find the name for a value, scroll only to the right. The rows then stay in place.

> **Question:** Is there more *PHO84* RNA in cells without *CHD1*, or less? By how much?
>
> <details>
> <summary>Solution</summary>
>
> Less, because the sign is negative and `wt` is the reference. -1.95 is close to -2, so there is about a quarter as much.
>
> </details>

> **Question:** How many of the 14 genes are higher without *CHD1*? Which ones?
>
> <details>
> <summary>Solution</summary>
>
> Two, *BNA4* (YBL098W) and *BAT2* (YJR148W). They have a positive sign. The other twelve are lower.
>
> </details>

> **Question:** What would the log2(FC) of *PHO84* be with `mut` as the reference?
>
> <details>
> <summary>Solution</summary>
>
> About +1.95. *PHO84* has 210.5 and 180.4 normalized reads in `wt`, and 48.6 and 52.4 in `mut`. The averages are about 195.4 and 50.5, so `wt` has 3.87 times as much, and log2 of 3.87 is 1.95. The cells are the same, and only the question is turned round.
>
> You would get the same list if all labels were swapped by mistake. The list alone can't tell the two apart. The reads of *CHD1* in the first table can.
>
> </details>

***CHD1* is on the list too,** with a log2(FC) of about -7.18. Don't turn this number into a ratio. You saw 0 reads in both `mut` samples. So the ratio of `mut` to `wt` is 0, and 0 has no log2 value. DESeq2 uses a small number in place of the 0 and reports a result all the same. What you can say is that there were reads in `wt` and none in `mut`.

Below the list in the report are two pictures of the same results, which this guide doesn't use.

2. <a id="s6.2"></a>In the history, click the eye icon (**View**) of Annotated DESeq2 results table. It holds all genes and opens in place of the report. Go to the twelfth gene, YHR174W (*ENO2*), and look at its log2(FC) in column 3. Then look at its P-adj in column 7. If you don't see column 7, scroll to the right inside the table. The gene stays in the twelfth row.

   > **Expected result:** The log2(FC) is about -0.26 and P-adj about 0.02.

> **Question:** *ENO2* has a smaller P-adj than three genes on the list. Why isn't it on the list?
>
> <details>
> <summary>Solution</summary>
>
> Its change is too small. A gene must pass both thresholds: P-adj below 0.1, and a log2(FC) above 0.5 or below -0.5. *ENO2* may well change, by about a sixth.
>
> </details>

> **Question:** Somebody gets an empty list and writes "no gene changes". Name two other things an empty list can mean.
>
> <details>
> <summary>Solution</summary>
>
> - **Labels or files are mixed up.** The first table of the report tells you.
> - **No gene passes these thresholds.** With few samples or few reads, real changes often don't.
>
> It may also be true that hardly anything changes, but an empty list alone can't show it.
>
> </details>

## What you can and can't conclude

You can conclude:

- **In these samples, the cells without *CHD1* have less *PHO84* RNA,** about a quarter of the normal level. The evidence is strong: P-adj is about 8 in 100 billion.
- **The samples are labeled correctly,** as far as *CHD1* can show it. A swap of two samples within one group wouldn't show, and wouldn't change the result.

You can't conclude:

- **That the missing *CHD1* is the reason for these changes.** Right labels don't show this, because the two groups may differ in something else too. Here is a possible case. Yeast switches on *PHO84*, *PHO5*, *VTC3* and *VTC4* when it is short of phosphate ([Ogawa and others](https://doi.org/10.1091/mbc.11.12.4309), [Korber and Barbaric](https://doi.org/10.1093/nar/gku784)). All four are on your list, and higher in `wt` than in `mut`. So perhaps the `wt` cells had less phosphate, and *CHD1* has nothing to do with it. This is our guess, and these data can't test it. The study names one medium for all cells, but such a difference can arise by accident. And if *CHD1* is the reason, it may act through other genes.
- **That every gene on the list changes.** The test behind P-adj asks whether a gene changes at all. Here, 15 genes have a P-adj below 0.1: the 14 on the list and *ENO2*. Up to about 1 in 10 of such genes may be false alarms, on average.
- **That the genes that aren't on the list don't change.** 2,756 genes were tested and have a P-adj above 0.1. That means too little evidence for a change, not that there is none. The threshold of 0.5 for the log2 fold change isn't part of the test. It is a filter afterwards, which leaves out genes with a small measured change. And of the 5,734 genes with any reads, 2,963 had so few that DESeq2 gave them no P-adj. The table of all genes shows `NA` for them.
- **How much the changes vary between cultures.** Two samples in each group say little about this. The archive doesn't say how the replicates were made. For a study of your own, plan more than two, and grow each one separately.
- **That the study found the same.** Its authors used all the reads and asked other questions, for example how completely introns are cut out of the RNA. We didn't compare the lists.

## Use your own data

You need a count table for each sample, and the annotation that was used for counting, as a GTF file (`.gtf`). If you have only reads, the Galaxy Training Network (GTN) tutorial [Reference-based RNA-Seq data analysis](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/ref-based/tutorial.html) shows the way there.

If you use only a keyboard, your count tables need open links, for the way in [step 3.1](#s3.1). For tables in Galaxy or on your computer, ask somebody with a mouse to help: the cards **Flat List**, **An Existing Collection** and **Select collection** react only to a mouse or a touch screen.

The counts must be whole numbers that aren't corrected for anything. Decimals stop the run. You may round estimated counts, such as the gene counts of Salmon or RSEM. Don't round corrected numbers such as TPM. The result can be wrong, without a message.

**First, check that the workflow fits your experiment.** It needs two conditions, with two samples or more in each. Every sample of a group must come from its own culture, animal or patient.

| Your experiment | What to do |
|---|---|
| A group has only one sample | Stop, although the workflow doesn't. One sample can't show how much the group varies |
| Your samples come in pairs, such as one before and one after treatment from each patient, or treated and untreated cells from each culture | Under `Replicate`, type the number of the patient or culture, the same for both of its samples. In the form, change the **DESeq2 design formula** to `~ Replicate + Condition`, with Condition last. The workflow then compares the two samples of each pair. With `~ Condition`, it can miss most of the real changes, without a message. If your samples aren't such pairs, keep `~ Condition` |
| The samples differ in something else you know, such as the day or the way of sequencing | Stop, unless you have pairs and both samples of each pair are alike in this. Then the pairs take care of it. The workflow leaves any other such difference out, without a message. The tutorial above shows how to include it. If all treated samples were made on one day and all untreated ones on another, no analysis can separate the two |
| One sample was sequenced twice | Count it as one sample, and add up the counts. As two samples, it can make the list far too long, without a message |
| Three conditions or more | Make a sheet for each two that you want to compare. With three, the workflow stops |

**Then look at your count tables.** If one program counted all samples with one annotation, and each table has two columns, gene and count, with column names in the first line, go on to the sheet. Otherwise:

| Your tables | What goes wrong, and what to do |
|---|---|
| They come from different sources, or somebody sorted them | The workflow puts the tables side by side and doesn't compare the genes. With two of our four tables sorted differently, DESeq2 gave 3,616 genes instead of 14, without a message. The gene for the check may still look right with such a mistake. **Compare the genes,** as below |
| The first line is already a gene | The workflow loses this gene, without a message. **Switch off Count tables have header** in the form |
| Three columns or more, and no column names, such as tables from the program STAR | With **Count tables have header** off, only the last column counts, without a message. The list can be empty. **Cut the tables down,** as below |
| Three columns or more, with column names, such as tables that featureCounts wrote on the command line | The workflow stops. **Cut the tables down,** as below |
| One table holds all samples | The workflow can't read it. **Take it apart,** as below |

<details>
<summary>How to change your tables in Galaxy</summary>

If you have a table for each sample, put them into Galaxy as a collection. A tool then changes all of them in one run, if you choose the collection as its input. Make the sheet from the last result.

Each time you use **Cut**, choose your own table or collection under **From**, because the form begins with the newest table.

- **Change CSV files before you use Cut:** Otherwise it can take counts from the wrong column, without a message. Click the pencil (**Edit attributes**) beside the file in the history and open the tab **Datatypes**. Under **Convert to Datatype**, leave **Target datatype** at tabular and click **Create Dataset**. For a collection, open the tab **Convert** instead, choose **Convert CSV to tabular** and click **Convert Collection**. Then use **Cut** on the new item, which has the higher number.
- **Compare the genes:** Remove the line with the column names with the tool **Remove beginning**, and switch off **Count tables have header** in the form. If the genes differ, the run now stops. Click the name of a red item in the history. It says "Gene IDs (first column) differ between files." Then sort the tables with the tool **Sort**, with **Alphabetical sort** under **with flavor**. Make a new sheet from the result, switch off **Count tables have header** again, and run again. If it stops again, the tables hold different genes. Count all samples again with one annotation.
- **Cut the tables down:** Tables from STAR have four lines at the top that begin with `N_`. Remove them with **Remove beginning**. Then keep two columns with the tool **Cut**: `c1,c2` for an unstranded library, and `c1,c3` or `c1,c4` for a stranded one. The tutorial above shows how to find out. From other tables, keep the genes and the counts, such as `c1,c7` for featureCounts. If your tables have no column names, as those from STAR, switch off **Count tables have header** in the form. If they have column names, leave it on.
- **Take one table apart:** Use **Cut** once for each sample, with the column of the genes, usually `c1`, and the column of this sample, such as `c1,c7`. In many files from R, the first line has one name fewer than the others, and all names stand one column too far to the left. The name above the genes then belongs to column 2, the next one to column 3, and so on. If the line with the column names begins with `#`, as in `#KEY`, **Cut** leaves it out. Then switch off **Count tables have header** in the form. Name each result after its sample before you make the next.
- **Make a collection of single files:** Click **Select Items** (a tick in a box) at the top of the history, and tick the files (the button at the start of each item). Click the button that says how many are selected, and choose **Advanced Build List**. Choose the card **Flat List** (this needs a mouse), click **Next**, type a name and click **Build**. Don't use **Auto Build List**. It makes a pair of names such as `wt_1` and `wt_2`, and the sheet doesn't offer such a collection.

</details>

**Make the sheet in the way that fits your files:**

| Your files | Do this |
|---|---|
| Open links | As in section 3. For many samples, click "Download this as spreadsheet and fill it in outside of Galaxy." below the table, fill in every replicate, and bring the file back with "Already have a completed workbook? Upload it here." |
| Open links, in a table you already have | Paste the whole table in [step 3.3](#s3.3), copied from a spreadsheet. Its first line must be `URI`, `Element identifier`, `Condition` and `Replicate`. Without it, Galaxy leaves out your conditions and replicates, with no message. Fill in every replicate, or the import stops with "Unknown error". The table stays, so type the missing numbers and click **Import** again. Compare the names with the links, because both come from your table |
| In Galaxy, as a collection | In [step 3.2](#s3.2), choose the card **An Existing Collection** and pick yours. This needs a mouse. The last button is then called **Build** |
| On your computer | Save Excel files, and CSV files with semicolons, as tab-separated text first. CSV files with commas work as they are, unless you need **Cut** (see above). Upload the files as a collection. The guide on [sample names and collections](/guides/workbook-import/#use-your-own-data) shows how. Then go on as above |

Don't use names such as `01`, and no `#` or apostrophe in names and conditions, as in `5' end`. DESeq2 stops at them.

**Choose a gene for the check before you see any results.** You must know from the lab how it should look in each sample, and it must have plenty of reads where it is active. It can be:

- the gene you overexpressed, or deleted as a whole (after a small deletion, its RNA may still be there)
- a gene that only one of the tissues uses
- a gene of the Y chromosome, if you know the sex of each donor.

The check finds a swap only if the two samples differ in this gene. A gene of the Y chromosome can't show that a treated and an untreated man were swapped, and this swap changes the result.

Type the gene exactly as in the first column of your tables, for example `ENSG00000229807` and not *XIST*. Otherwise the report says "gene not found". If you have no such gene, leave the setting on `none`. You then learn only whether a file is there twice, not whether the labels are right.

**In the form, check four things:** the annotation, the reference level (the condition you compare against, spelled as in your sheet), the gene for the check, and **Count tables have header**. For pairs, change the design formula too. Leave the two thresholds at the values in the form, 0.05 and 1, or choose others before you see the results.

**When the run has ended, look for errors.** Galaxy counts failed jobs as complete too. If there is a tab called **Debug**, if the page says "Invocation scheduling failed", or if the number of jobs stops below 24, something went wrong. Click the name of a red item in the history to see the message.

**Then check the labels, even if the list has genes on it.** With more samples than here, a swap may only shorten the list. In made-up data with six samples in each group, swapping two labels took it from 328 genes to 44. Look at the first table of the report. Then click **Diagnostic plots from DESeq2**, which downloads a PDF file. On its first page each point is a sample, and samples that are alike lie close together. If a point lies among the other group, look up that sample in your notes. Never change a label only because of this picture. It can't show that all labels are swapped. With pairs, the two samples of one culture or patient may lie close together. That is normal, and not a sign of a swap. If you can't see the picture, go by the first table.

**If Chromosome is `NA` in every row,** the annotation has other names for the genes than your tables. This doesn't change the log2(FC) or the P values. If a gene with many reads has `NA` as its P-value, one of its samples is far from the others of its group, and DESeq2 didn't judge it.

The final task takes about 15 minutes more.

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
