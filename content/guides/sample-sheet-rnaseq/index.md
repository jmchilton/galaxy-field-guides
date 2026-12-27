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
  - Choose a reference and predict the sign of a fold change
  - Say what a list of significant genes shows, and what an empty list can mean
key_points:
  - A sample sheet keeps the description of each sample attached to its data
  - Galaxy can't see that a label or a file is wrong. Check a gene you know before you read the list
  - A fold change means something only when you know the reference
  - A gene that isn't on the list may still change
requirements:
  - type: none
    title: An account on a server with Galaxy 26.2 or later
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

[Lee and others](https://doi.org/10.1093/nar/gkx321) deleted the gene *CHD1* in baker's yeast and sequenced the RNA of cells with and without it. You get the number of reads for each gene in four samples.

The computing is one workflow, which is ready for you. Your part is the one that no program can do: saying which sample is which, and noticing when that went wrong. You will do both with a sample sheet, and you can use the same sheet for your own experiment.

## 1. Meet the samples

| File | Cells | Condition | Replicate |
|---|---|---|---|
| SRR5085167 | Normal | `wt` | 1 |
| SRR5085168 | Normal | `wt` | 2 |
| SRR5085169 | *CHD1* deleted | `mut` | 1 |
| SRR5085170 | *CHD1* deleted | `mut` | 2 |

`wt` stands for wild type. The names come from the public archive ([GSE90997](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE90997)). For this training, the reads were cut down to 5% of the original, so that everything runs in minutes.

> **Question:** In the `mut` samples the gene *CHD1* is gone. How many reads of *CHD1* do you expect there? Write your answer down. You will need it in section 5.
>
> <details>
> <summary>Solution</summary>
>
> None, or very few. A gene that isn't there can't make RNA. A sample with many *CHD1* reads can't be a deletion sample, whatever its label says.
>
> </details>

> **Question:** Do `wt` 1 and `mut` 1 belong together, because both are called 1?
>
> <details>
> <summary>Solution</summary>
>
> Nothing in the archive says so. Here the replicate number only tells two samples of one group apart. It would mean more if, for example, both samples called 1 had been grown on the same day.
>
> </details>

## 2. Get the annotation and the workflow

1. <a id="s2.1"></a>Sign in to a server with Galaxy 26.2 or later, such as [usegalaxy.org](https://usegalaxy.org). The panel on the right is your history, where Galaxy keeps files and results. Click the plus sign (**Create new history**) at its top. Then click the pencil icon (**Edit**) beside the words "Unnamed history", type `CHD1 RNA-seq` and click **Save**.

2. <a id="s2.2"></a>In the bar on the left, click **Upload**, then **Paste Links/URLs**. Paste this link into the box and click **Add URLs**.

   ```text
   https://zenodo.org/records/14056162/files/Saccharomyces_cerevisiae.R64-1-1.113.gtf
   ```

   This file is the gene annotation. It says where each gene lies and what it is called.

3. <a id="s2.3"></a>In the column **Name**, type `Yeast gene annotation`. Click **Start**.

   > **Expected result:** The history has a green item with this name. Click the name to see its size: 41,879 lines.

   Don't upload the count tables here. The sample sheet will fetch them.

4. <a id="s2.4"></a>Download the workflow, [rnaseq_sample_sheet.ga](files/rnaseq_sample_sheet.ga). In the bar on the left, click **Workflows**, then **Import** at the top. Click **Upload file**, then the box below "Browse for a file". Choose the file you downloaded and click **Import**.

   > **Expected result:** The list has a workflow called "RNA-seq differential expression from a sample sheet of count tables". Galaxy adds "(imported from uploaded file)" to the name.

## 3. Describe the samples

A collection is a set of files that Galaxy handles as one item. A sample sheet is a collection with a small table attached: one row for each sample, with columns that describe it. This workflow wants the columns Condition and Replicate.

You make the sheet inside the form of the workflow. You will paste only the links, and Galaxy takes the name of each sample from its link. So a name can't stand beside the wrong file.

**With a keyboard only,** you can't reach the cards of [step 3.2](#s3.2). Make the sheet in a text editor or a spreadsheet program instead: a first row with `URI`, `Element identifier`, `Condition` and `Replicate`, then one row for each sample with its link, its name, and the values from section 1. Save it as tab-separated text (`.tsv`). In the form, go to **Create** and press Enter. Press Tab until you reach "Already have a completed workbook? Upload it here." and press Enter. Choose your file, press Tab until you reach **Import**, and press Enter. Go on at the expected result of [step 3.5](#s3.5). Your sheet is then called Sample Sheet for Workflow Input. Don't leave out the first row: Galaxy would take your first sample for it, without a message.

1. <a id="s3.1"></a>On the card of the workflow, click the triangle (**Run workflow**).

   > **Expected result:** A form with eight inputs. The first is called Sample sheet of count tables.

2. <a id="s3.2"></a>In the first input, click **Create**. A small guide opens inside the form. Click the card **Pasted Table**, then **Next**.

3. <a id="s3.3"></a>Paste these four links into the box and click **Next**. They differ in only one digit, so copy all four at once.

   ```text
   https://zenodo.org/records/14056162/files/SRR5085167.tabular
   https://zenodo.org/records/14056162/files/SRR5085168.tabular
   https://zenodo.org/records/14056162/files/SRR5085169.tabular
   https://zenodo.org/records/14056162/files/SRR5085170.tabular
   ```

   > **Expected result:** A table with four rows. The second column holds the names SRR5085167, SRR5085168, SRR5085169 and SRR5085170. If the names are cut off, pull the line at the right of the column's header.

   > **Likely mistake:** A name is longer than the others and goes on with `.tabular_2`. Then the same link is there twice.
   >
   > **Recovery:** Click **Back**, empty the box, and paste the four links again.

4. <a id="s3.4"></a>Fill in the table, one row at a time. Click the cell under Condition, type the condition from section 1, press Tab, type the number of the replicate, and press Enter. Then click the cell under Condition in the next row.

   Don't press Tab after the replicate. It leads to the name of the next sample, and what you type then replaces that name.

   > **Expected result:** All four rows have a condition and a replicate, and the names are still the four SRR names.

   ![The table in the form, with the four sample names, a condition and a replicate in each row](images/s3.4-sheet.png "The filled sheet. The links are cut off before the digit that differs, so go by the names")

5. <a id="s3.5"></a>Compare each row with the table in section 1. Galaxy knows neither your experiment nor your lab book, so nobody else will find a wrong label. Then type `CHD1 samples` under **Collection Name** and click **Import**.

   > **Expected result:** After less than a minute, the first input holds CHD1 samples. The line below it reads "Columns: Condition: wt, mut · Replicate: 1, 2".

   > **Likely mistake:** The line shows three conditions, such as wt, WT and mut, or no conditions at all. A condition is spelled in two ways, or the cells are empty. Galaxy shows a green tick all the same.
   >
   > **Recovery:** Make the sheet again from [step 3.2](#s3.2). The newest sheet is then chosen in the form.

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

1. <a id="s4.1"></a>Look at the second input, **Gene annotation**. Galaxy has filled it in.

   > **Expected result:** It holds Yeast gene annotation.

2. <a id="s4.2"></a>Fill in four settings further down. Leave the others as they are.

   - **Reference level**: `wt`
   - **Gene to check the samples with**: `YER164W`, the systematic name of *CHD1*. The count tables use these names
   - **Adjusted p-value threshold**: `0.1`
   - **log2 fold change threshold**: `0.5`

   The last two decide which genes get onto the list. They are looser than the values that the form suggests, because this small dataset has little evidence for each gene. Section 6 looks at what they do.

3. <a id="s4.3"></a>At the top of the form, click **Run Workflow**.

   > **Expected result:** A page that counts the jobs. After a few minutes it says that all jobs are complete, and none has failed. A job is one run of a tool.

   > **Likely mistake:** The page says that the run failed, and names a step called Parse parameter value. That step isn't the cause. It only waited for one that stopped.
   >
   > **Recovery:** Look for a red item in the history and click its name to read its message. "Reference level 'WT' not found" means that the reference isn't spelled as in the sheet. "Factor 'Condition' has 3 levels" means that a condition is spelled in two ways. If the red item is Sample sheet table, a condition is empty or has a space beside it. Correct the setting or the sheet and run again.

## 5. Check the samples before the genes

A mix-up of samples gives no message. Every job is green, and the report looks like any other. So check the samples first, and don't scroll down to the genes yet.

1. <a id="s5.1"></a>On the page of the run, click **Report**. Look only at the first table, below "Check the samples first".

   > **Expected result:** A table with four rows. Its columns are sample, Condition, "normalized reads of YER164W" and "same numbers as".

Normalized reads are corrected for how many reads each sample has in total, so that you can compare samples. This is why they aren't whole numbers.

> **Question:** Is there any mix-up in your table? Answer two questions. Does *CHD1* fit the condition in every row, as you predicted in section 1? And does any sample have the same numbers as another one?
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
> *CHD1* fits: some reads in `wt`, none in `mut`. No two samples are the same. You can go on to the genes.
>
> If your table is different, one of these happened:
>
> | You see | It means | The list of genes would be |
> |---|---|---|
> | 0 in one `wt` row, reads in one `mut` row | Two labels or two files are swapped | Empty |
> | 0 in both `wt` rows, reads in both `mut` rows | All labels are swapped | The right genes, with every sign wrong |
> | The name of another sample in the last column | One file is there twice, and another is missing | 13 believable genes, some of them wrong |
>
> We made each of these mistakes on purpose, and this is what we got.
>
> </details>

The two questions need each other. In the last case, *CHD1* had 15.1, 15.1, 0 and 0 reads, which fits the labels. Only the last column shows the mistake.

> **Likely mistake:** One of the two answers isn't what you expected.
>
> **Recovery:** Don't read the rest of the report. Make the sheet again from [step 3.1](#s3.1), and run the workflow again.

## 6. Read the list of genes

1. <a id="s6.1"></a>In the report, scroll down to "Significantly differentially expressed genes". The table is wider than the page, so scroll it to the right to see the last columns.

   > **Expected result:** 14 genes. The first is YML123C, with a log2(FC) of about -1.95.

You need four of the columns:

| Column | What it holds |
|---|---|
| log2(FC) | The change, `mut` compared with `wt`, on a log2 scale. 1 is twice as much, -1 is half |
| P-value | How surprising a difference like this would be if the gene didn't change at all. Small is surprising |
| P-adj | The P value, adjusted because thousands of genes were tested at once |
| Gene name | The short name. YML123C is *PHO84*, which brings phosphate into the cell |

> **Question:** Is there more *PHO84* RNA in cells without *CHD1*, or less? By how much?
>
> <details>
> <summary>Solution</summary>
>
> Less, because the sign is negative and `wt` is the reference. 2<sup>-1.95</sup> is about 0.26, so there is about a quarter as much.
>
> </details>

***CHD1* is on the list too,** with a log2(FC) of about -7.18. Don't turn this number into a ratio. You saw 0 reads in both `mut` samples, and nothing can be divided by zero. DESeq2, the tool behind this table, gives an estimate in such cases. What you can say is that there were reads in `wt` and none in `mut`.

2. <a id="s6.2"></a>Below the table, click **Results for all genes**. It opens in a new tab. Go to the twelfth gene, YHR174W (*ENO2*), and look at its log2(FC) and P-adj.

   > **Expected result:** The log2(FC) is about -0.26 and P-adj about 0.02.

> **Question:** *ENO2* has a smaller P-adj than three genes on the list. Why isn't it on the list?
>
> <details>
> <summary>Solution</summary>
>
> Its change is too small. A gene must pass both thresholds: P-adj below 0.1, and a log2(FC) above 0.5 or below -0.5. *ENO2* may well change, by about a sixth.
>
> </details>

**The two thresholds do different things.** The test asks one question: does the gene change at all? P-adj answers it. If you take all genes with a P-adj below 0.1, expect up to about 1 in 10 of them to be false alarms, on average. That doesn't mean that each gene has a chance of 1 in 10 to be one.

The 0.5 isn't part of the test. It is a filter afterwards, which leaves out genes with a small measured change. So a gene on the list hasn't been shown to change by more than 0.5. There is evidence that it changes, and its measured change is above 0.5.

> **Question:** *TEF4* is the last gene on the list, with a P-adj of 0.097. Would it be there with a threshold of 0.05? Would *TEF4* behave differently in the cell?
>
> <details>
> <summary>Solution</summary>
>
> No, twice. It would leave the list, although its reads and its P-adj stay the same. The threshold is your choice, and nothing in the cell happens at 0.05. Choose it before you look at the genes.
>
> </details>

**What if the list is empty?** Then the report has no heatmap either, and it's easy to write "no gene changes". It can mean three things:

- **Labels or files are mixed up.** The first table of the report tells you. When we swapped two labels, the list was empty.
- **No gene passes these thresholds.** With few samples or few reads, real changes often don't.
- **Hardly anything changes.** An empty list alone can't show this.

Below the list are a volcano plot and a heatmap of the same results. If your browser doesn't show them, open them from the history.

## 7. Turn the comparison round

What happens if `mut` is the reference? Predict the sign of *PHO84* first. This time, let the workflow show the reads of *PHO84*, so that you can work out its change yourself.

1. <a id="s7.1"></a>Go back to the tab with the report. At the top of the page, click **Rerun**. The form opens with all your inputs filled in. Change **Reference level** to `mut` and **Gene to check the samples with** to `YML123C`. Then click **Rerun Workflow**.

   > **Expected result:** A new page that counts the jobs, until all are complete.

2. <a id="s7.2"></a>Click **Report**. Read the first table, then the list of genes.

   > **Expected result:** The list has the same 14 genes.

> **Question:** What happened to the sign of *PHO84*, and why? And do the four numbers in the first table give the same change?
>
> <details>
> <summary>Solution</summary>
>
> It is now about +1.95. The cells are the same, and the question is another one: how much *PHO84* is there in `wt`, compared with `mut`?
>
> The samples have 210.5 and 180.4 reads in `wt`, and 48.6 and 52.4 in `mut`. The averages are about 195.4 and 50.5. The first is 3.9 times the second, and log2 of 3.9 is about 1.95.
>
> </details>

This table and the one you would get after swapping all labels by mistake are the same. The list can't tell a question from a mistake. The check with *CHD1* can.

## What you can and can't conclude

You can conclude:

- **In these samples, the cells without *CHD1* have less *PHO84* RNA,** about a quarter of the normal level. The evidence is strong: P-adj is about 8 in 100 billion.
- **The samples are labeled correctly,** as far as *CHD1* can show it. A swap of two samples within one group wouldn't show, and wouldn't change the result.

You can't conclude:

- **That Chd1 controls *PHO84* directly.** The cells may have changed something else first, which then changed *PHO84*.
- **That the genes that aren't on the list don't change.** Of the 5,734 genes with any reads, 2,963 had so few that DESeq2 gave them no P-adj. The full table shows `NA` for them.
- **How much the changes vary between cultures.** Two samples in each group say little about this. They can show changes that are large and much the same in both samples, and they miss many others. The archive doesn't say how the replicates were made. For a study of your own, plan more than two, and grow each one separately.
- **That the study found the same.** Its authors used all the reads and other methods, and their main results are about marks on the packages of DNA. We didn't compare the lists.

## Use your own data

You need a count table for each sample, with gene names in the first column and counts of reads in the second, and the annotation file that was used for counting. The counts must be whole numbers, not corrected for anything. If you have reads and no counts yet, the GTN tutorial [Reference-based RNA-Seq data analysis](https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/ref-based/tutorial.html) shows the way there.

**Make the sheet in the way that fits your files:**

| Your files | Do this |
|---|---|
| Open links | As in section 3. For many samples, click "Download this as spreadsheet and fill it in outside of Galaxy." below the table, fill in Condition and Replicate there, and bring it back with "Already have a completed workbook? Upload it here." |
| In Galaxy, as a collection | In [step 3.2](#s3.2), choose the card **An Existing Collection** and pick yours. The last button is then called **Build** |
| On your computer | Upload them as a collection first. The guide on [sample names and collections](/guides/workbook-import/#use-your-own-data) shows how. Then go on as above |

**Choose a gene for the check before you see any results.** It must be one whose answer you know from the lab, for each sample: the gene you deleted or overexpressed, a gene that only one of the tissues uses, or a gene of the Y chromosome if the donors' sex differs between the groups. If you have none, leave the setting on `none`. You then still learn whether a file is there twice, but not whether the labels are right.

**Compare your experiment with what the workflow expects:**

| The workflow expects | If yours is different |
|---|---|
| Two conditions | With three, it stops. Make a sheet for each pair you want to compare |
| Two samples or more in each group | Stop. One sample can't show how much a group varies |
| Column names in the first line of each count table | Switch off **Count tables have header** |
| No other known difference between the samples | See the next question |

> **Question:** Seven samples of fly cells: four untreated and three treated. Three were sequenced from one end (single) and four from both (paired). Both groups have single and paired samples. You care about the treatment. Which design formula fits: `~ Treatment`, `~ Library + Treatment` or `~ Treatment + Library`? And what if all treated samples were paired and all untreated ones single?
>
> <details>
> <summary>Solution</summary>
>
> `~ Library + Treatment`. It takes the difference between libraries into account, and the last name is the one that is compared. This sheet has no column for it, so use the GTN tutorial linked above, which [analyzes this very experiment](https://doi.org/10.1101/gr.108662.110).
>
> If all treated samples were paired, no formula could help. Nobody could tell whether a gene changed because of the treatment or the library. This has to be right when the experiment is planned.
>
> Our yeast samples have no such column, because the archive names no other difference. Don't make one up from the replicate numbers.
>
> </details>

> **Your turn:** A colleague has made a sample sheet for the same yeast experiment, with names and labels of their own. It's a table for the card **Pasted Table**, with a header. They ran it, and only one gene was higher without *CHD1*. There is a mistake in the sheet. Find it, correct it, and tell them which genes are higher without *CHD1*. Use the thresholds of section 4.
>
> ```text
> URI	Element identifier	Condition	Replicate
> https://zenodo.org/records/14056162/files/SRR5085170.tabular	culture_1	no_chd1	1
> https://zenodo.org/records/14056162/files/SRR5085167.tabular	culture_2	control	1
> https://zenodo.org/records/14056162/files/SRR5085169.tabular	culture_3	no_chd1	2
> https://zenodo.org/records/14056162/files/SRR5085167.tabular	culture_4	control	2
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> Two genes are higher: *BNA4* and *BAT2*. If you have only *BNA4*, the mistake is still there. If you have twelve genes, the reference is `no_chd1` instead of `control`.
>
> The first table of the report names the two samples that are one: culture_2 and culture_4. *CHD1* alone doesn't show it. The table in section 1 tells you which file is missing, SRR5085168, and that it's a normal sample. So the link of one of the two control cultures has to change.
>
> Ask your colleague which one. The file names can't tell you which culture was which. For this result it makes no difference.
>
> </details>
