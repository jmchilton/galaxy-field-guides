---
title: How does matching airway cells change the estimate for CRISPLD2?
tease: Use four cell lines to measure the response to dexamethasone, then see how pairing changes the precision of the estimate.
date: 2026-12-28
draft: true
guide_id: airway-paired-rnaseq
guide_type: tutorial
topic: transcriptomics
tags: [rna-seq, sample-sheet, deseq2, paired-design]
level: Intermediate
time_estimation: 1H
questions:
  - How does CRISPLD2 RNA abundance differ between treated and untreated cells from the same line?
  - What happens to the estimate and its uncertainty when you leave out the cell line?
objectives:
  - Match a treated culture to its untreated control using the study records
  - Fit two models to the same sample sheet and compare their standard errors
  - Find a pairing mistake that leaves the group sizes unchanged
key_points:
  - Each of the four cell lines supplies both conditions
  - The design of the study determines which comparison to report
requirements:
  - type: none
    title: A mouse or touch screen to select the existing collection in step 2.3
  - type: field_guide
    guides: [sample-sheet-rnaseq]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [rna-seq-counts-to-genes]
edam_ontology: [topic_3170, topic_3308, topic_0203]
contributions: {}
maintainers: []
---

Suppose airway cells from one donor already express more _CRISPLD2_ RNA than cells from another. How can you separate that baseline difference from the effect of a drug?

[Himes and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC4057123/) grew human airway smooth muscle cells from four donors, pairing a vehicle control (`untreated`, meaning no active drug) with a culture exposed to the steroid dexamethasone for 18 hours in each cell line. First, you will compare treated and control cultures within each line. Then you will refit the same counts while asking Galaxy to ignore which cultures share a donor, so you can see how pairing changes the uncertainty of the _CRISPLD2_ estimate.

This exercise uses the same eight libraries as [Focaloop experiment E08](https://github.com/nekrut/focaloop/blob/649d2dae625c35718a387e03dc88aca73df39118/benchmarks/logan_panel/conditions/E08_human_airway_conditions.tsv), starting from the [Bioconductor airway count matrix](https://bioconductor.org/packages/3.24/data/experiment/vignettes/airway/inst/doc/airway.html) so you can change the statistical model while keeping the gene counts fixed.

## 1. Identify the pairs

The [study record](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE52778) also includes a second drug, albuterol. Because you are comparing dexamethasone alone against no drug, leave out every culture exposed to albuterol, including those that received both drugs.

| Line code | Cell line | Untreated  | Dexamethasone |
| --------- | --------- | ---------- | ------------- |
| 1         | N61311    | SRR1039508 | SRR1039509    |
| 2         | N052611   | SRR1039512 | SRR1039513    |
| 3         | N080611   | SRR1039516 | SRR1039517    |
| 4         | N061011   | SRR1039520 | SRR1039521    |

1. <a id="s1.1"></a>Download [airway-counts.zip](files/airway-counts.zip) and unzip it. Match the eight `.tabular` filenames to the table by their SRR numbers, then open one in a text editor.

   > **Expected result:** The first line contains `gene_id` and `count`, and each following line gives one gene and its integer count for that sample.

   > **Question:** How many times can you compare the drug with no drug in cells of the same origin?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > Four times, once per cell line. Here, pairing means that a treated culture and its control come from the same donor line, rather than paired-end sequencing reads coming from a single culture.
   >
   > </details>

2. <a id="s1.2"></a>Save the [Ensembl gene annotation](https://ftp.ensembl.org/pub/release-75/gtf/homo_sapiens/Homo_sapiens.GRCh37.75.gtf.gz) as `Homo_sapiens.GRCh37.75.gtf.gz` (39.3 MB) and leave it compressed. The workflow uses this file to map Ensembl gene IDs to gene symbols, and its exon records cover all 63,677 IDs in the count tables.

3. <a id="s1.3"></a>Save [version 4 of the count workflow](https://raw.githubusercontent.com/jmchilton/galaxy-field-guides/49657cc6cc91ff33383c672955dda4580b42d71b/content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga) as `rnaseq_sample_sheet.ga`. If the link opens as text, use your browser’s save command.

   This is the same workflow used in [the CHD1 guide](/guides/sample-sheet-rnaseq/). Plan for about 1 GB of Galaxy storage for the uncompressed annotation, intermediate datasets, and results.

4. <a id="s1.4"></a>Sign in to a Galaxy 26.2 server such as [UseGalaxy.org](https://usegalaxy.org), which provides the tool versions used here. In an empty history, click the pencil icon (**Edit**), enter `Airway lines` in **Name**, and click **Save**.

5. <a id="s1.5"></a>On the left, open **Workflows**, then choose **Import** and **Upload file**. Click the box under **Browse for a file**, select `rnaseq_sample_sheet.ga`, and click **Import**.

   > **Expected result:** A workflow card called **RNA-seq differential expression from a sample sheet of count tables** appears. Galaxy may add a note about the import and label this Version 1 in your account.

## 2. Give Galaxy the line and the treatment

The workflow’s sample sheet includes a column called `Replicate`, which you will use to mark which two cultures share a cell line. In the next section, the design formula tells DESeq2 how to account for that column. In [step 2.3](#s2.3), choosing **An Existing Collection** and selecting the collection from the dialog require a mouse or touch screen in Galaxy 26.2.

1. <a id="s2.1"></a>On the left, choose **Upload**, **Upload from Computer**, then **Browse Files**. Select only the eight `.tabular` files from the unzipped folder, leaving out the notes and license files.

   > **Expected result:** Galaxy shows eight files totaling 9.4 MB.

2. <a id="s2.2"></a>Choose **Create a collection from these files**, enter `Eight count tables` in **Collection Name**, and leave **Collection Type** set to **List**. Click **Start** and wait for the collection to turn green.

   > **Expected result:** The history shows a list with eight tabular datasets.

   Because each file holds counts for an entire sample, use a flat list rather than a list of pairs, which tells Galaxy to expect two files per sample (such as forward and reverse sequencing reads).

3. <a id="s2.3"></a>Return to **Workflows**, and click the triangle icon (**Run workflow**) on the imported workflow card. Beside **Sample sheet of count tables**, click **Create**, choose **An Existing Collection**, click **Next**, and select `Eight count tables` in the dialog.

   > **Warning:** Galaxy does not preserve the row order from the table above, so match each **Identifier (Unique Name)** to the [study table](#s1.1) by its SRR number (Galaxy keeps the `.tabular` ending).

4. <a id="s2.4"></a>Double-click the first **Condition** cell, then type `dex` for a treated sample or `untreated` for its control. Press Tab to move to **Replicate**, type the line code, and press Enter. Repeat for the remaining seven rows.

   > **Expected result:** Each line code from 1 through 4 appears twice, once with `dex` and once with `untreated`. Check that both filenames beside each number belong to the same cell line.

   ![In this order the two files ending in 521 and 520 both have line code 4. Rows alternate between dex and untreated.](images/s2.4-lines.png 'One possible order of the eight libraries')

5. <a id="s2.5"></a>Enter `Lines and treatment` under **Collection Name**, click **Build**, and review the sample sheet on the workflow form.

   > **Expected result:** The preview shows both conditions and all four line codes, and your history gains a sample sheet holding eight tabular datasets.

6. <a id="s2.6"></a>Beside **Gene annotation**, click **Upload**, then **Browse Files**, and choose `Homo_sapiens.GRCh37.75.gtf.gz`. Check that **Type** is `gtf`, click **Start**, wait for the upload to turn green, and click the filename in your history.

   > **Expected result:** The filename still ends in `.gz`, and the preview shows format `gtf`, about 2.9 million lines, 9 columns, and `#!genome-build GRCh37.p13`.

   > **Likely mistake:** Galaxy may report “The file 'Type' was set to 'gtf' but the file does not appear to be of that type”. This warning can appear even for an intact file.
   >
   > **Recovery:** Check the genome build, format, line count, and column count listed above, and continue if they match. If they differ, stop and download the exact release 75 file again, because a newer human annotation can change the set of gene IDs.

## 3. Compare treatments within each line

DESeq2 fits a statistical model to each gene. In the formula `~ Replicate + Condition`, `Replicate` gives each cell line its own baseline expression level, while `Condition` estimates a common treatment effect across all four lines. Because a [DESeq2 paired design](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html#can-i-do-a-paired-analysis) treats the line codes purely as categorical labels linking two cultures from the same donor, renumbering all four lines consistently leaves the comparison unchanged.

1. <a id="s3.1"></a>Check that **Sample sheet of count tables** is set to `Lines and treatment` and **Gene annotation** is set to the human GTF file. Change **DESeq2 design formula** from `~ Condition` to `~ Replicate + Condition`, and enter `untreated` in **Reference level**.

2. <a id="s3.2"></a>Under **Gene to check the samples with**, replace `none` with `ENSG00000103196`, the Ensembl gene ID for _CRISPLD2_. Leave **Adjusted p-value threshold** at `0.05`, **log2 fold change threshold** at `1`, and **Count tables have header** turned on.

   Because the [study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4057123/) reported higher _CRISPLD2_ RNA levels after dexamethasone treatment, checking a gene with a known direction can catch reversed treatment labels, although it cannot verify which two cultures share a cell line.

3. <a id="s3.3"></a>Click **Run Workflow** once. On **Invoked Workflow**, open **Inputs** to confirm the formula, reference level, and check gene, then wait for **Report** to become available while watching the history for any red failed jobs.

   > **Expected result:** The workflow finishes with 14 of 14 steps scheduled and 24 of 24 jobs complete. Once the files are in Galaxy, this takes about four minutes, though busy queues can add time.

4. <a id="s3.4"></a>Open **Report**. Under **Check the samples first**, match the sample names to the [four cell lines](#s1.1), write down both counts for each line (untreated first), and check **same numbers as** for duplicate tables.

   DESeq2 scales each sample’s counts to account for differences in sequencing depth and RNA composition, and the report rounds those normalized counts to one decimal place.

   > **Expected result:** All eight rows show `no other sample` in the last column. Because this check compares full count tables for exact duplicates, it cannot detect two separately sequenced libraries made from the same sample.

   ![The report gives 5,963.9 for SRR1039521.tabular and 781.9 for its control SRR1039520.tabular. Every sample has a distinct count table.](images/s3.4-samples.png 'Match by accession even when the treated sample comes first')

   > **Question:** Does every cell line change in the same direction, and which line shows the smallest treated-to-control ratio?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > All four lines increase after dexamethasone, although the size of the response varies. In line-code order, the treated-to-control ratios are about 8.4, 6.4, 3.6, and 7.6, with line 3 (N080611) showing the smallest ratio as it rises from 753.2 to 2,689.7.
   >
   > </details>

5. <a id="s3.5"></a>In the history, note the dataset number beside **Annotated DESeq2 results table** for this run. Click its name to expand it, click the download icon (**Download**), and open the `.tabular` file as text. Find `ENSG00000103196` and use the column header to record **log2(FC)**, **StdErr**, and **P-adj** from that row.

   > **Expected result:** The last column says `CRISPLD2`. The log2 fold change is about +2.63, its standard error is 0.180, and the adjusted P value is about 4.72 × 10⁻⁴⁶.

   Because you set `untreated` as the reference level, the positive sign indicates higher _CRISPLD2_ RNA in the dexamethasone group—roughly a 6.2-fold increase (2<sup>2.63</sup>). The standard error measures uncertainty in that log2 fold-change estimate, so a smaller standard error indicates a more precise estimate under the model.

## 4. Compare the two estimates

Now imagine receiving the same eight count tables with only the treatment labels and no information about which cultures share a cell line. You can reproduce that unmatched analysis by keeping the line codes in the sample sheet while leaving `Replicate` out of the design formula.

1. <a id="s4.1"></a>Return to **Workflows** and click the triangle icon (**Run workflow**) on the same workflow card. Confirm that the sample sheet is still `Lines and treatment` and the same GTF file is selected, then leave **DESeq2 design formula** at `~ Condition`.

2. <a id="s4.2"></a>Set **Reference level** to `untreated` again, and replace `none` in **Gene to check the samples with** with `ENSG00000103196`. Leave both thresholds and the header switch as in [step 3.2](#s3.2), then click **Run Workflow** and confirm the new formula under **Inputs**.

3. <a id="s4.3"></a>When the second run finishes, click **Report** and compare **Check the samples first** against your notes by accession. Under **Settings**, confirm that the formula is `~ Condition` and the reference level is `untreated`.

   > **Expected result:** You see the exact same eight normalized counts, because both models start from the same count matrix and apply the same sample scaling. If you download the full normalized counts table, the column order may differ.

4. <a id="s4.4"></a>Find the newer **Annotated DESeq2 results table** in the history and check that its dataset number is higher than the first one you noted. Expand it, click the download icon (**Download**), look up `ENSG00000103196` again, and compare all three values with your paired result.

   > **Expected result:** The log2 fold change is about +2.70, the standard error is 0.261, and the adjusted P value is about 2.23 × 10⁻²².

   > **Question:** Did the RNA counts in any library change between runs? Which estimate should you report, and why?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > The underlying counts did not change at all, yet leaving cell line out of the model shifted the log2 estimate by about 0.07 units and increased its standard error by about 45% (from 0.180 to 0.261). You should report the paired analysis because the experimental design—each donor line supplying both treated and untreated cultures—determines the appropriate model before you ever look at a P value.
   >
   > </details>

## What you can and can't conclude

**You can conclude:**

- **_CRISPLD2_ RNA increased in all four cell lines.** Normalized _CRISPLD2_ counts rose after 18 hours of dexamethasone exposure in every donor line, with treated-to-control ratios ranging from 3.6 to 8.4 and a paired model estimate of +2.63 log2 fold change (roughly 6.2-fold).
- **Accounting for donor pairing sharpened the estimate.** Including `Replicate` in the formula removed baseline variation between cell lines and lowered the _CRISPLD2_ standard error from 0.261 to 0.180 on the exact same count matrix.
- **Adjusted P values control false discoveries under the model.** DESeq2 tests whether each gene’s true log2 fold change differs from zero, so filtering at an adjusted P value of 0.05 aims to hold the expected false discovery rate at 5% among the genes called significant, provided the model assumptions hold.

**You can't conclude:**

- **That every donor responds equally.** The paired formula `~ Replicate + Condition` gives each cell line its own baseline while estimating a single shared treatment effect, rather than proving that all four lines have identical fold changes.
- **How a patient will respond clinically.** Because this experiment measured RNA abundance in cultured airway smooth muscle cells over 18 hours, it cannot predict clinical outcomes in patients taking steroids.
- **That every listed gene truly changes by more than twofold.** After significance testing, the workflow restricts its filtered list to genes whose estimated log2 fold change exceeds 1 in either direction, which is a post-hoc display filter rather than a formal test that the true change exceeds twofold. Always use the full **Annotated DESeq2 results table** when looking up a specific gene.

## Use your own data

Before adapting this workflow to your own count tables, check how your files were generated and how your samples are structured:

- **Input count tables:** Provide one raw integer count table per biological sample, generated with the same counting method, annotation release, gene IDs, and row order across all files. Always give DESeq2 unscaled counts, because feeding it pre-normalized values changes the statistical model, and set **Count tables have header** to match whether your files include a header row.
- **Reference level and check gene:** Set **Reference level** to your control condition, and pick a check gene whose expected direction you know in advance so you can catch swapped labels early.
- **Paired versus unpaired design:** Use `~ Replicate + Condition` only when study records confirm that paired samples share a common source—such as the same donor, subject, or cell line—and assign that source the same code in every row. When treatment groups come from independent subjects with no additional blocking factors, use `~ Condition` instead.
- **Confounded batches:** Check sample-processing dates and library preparation records before fitting a model. If every control was processed on Monday and every treated sample on Tuesday, treatment is completely confounded with day, and adding day to the formula cannot separate the two effects.
- **Pre-specified cutoffs:** Choose your adjusted P-value threshold and minimum effect size of interest before inspecting the results, rather than adjusting cutoffs after seeing which genes appear.

> **Your turn:** A colleague entered all eight treatment labels correctly, and the four rows not shown below match the original study. Although every line code still appears once per treatment, two of the four rows below have swapped line codes. Using the [study table](#s1.1), find and repair both errors, and explain why comparing normalized counts alone cannot settle which cultures belong to the same cell line.
>
> | Sample     | Condition | Replicate |
> | ---------- | --------- | --------: |
> | SRR1039517 | dex       |         2 |
> | SRR1039512 | untreated |         2 |
> | SRR1039513 | dex       |         3 |
> | SRR1039516 | untreated |         3 |
>
> <details>
> <summary>Check your answer</summary>
>
> `SRR1039513` comes from cell line N052611 alongside `SRR1039512`, so its line code should be `2`, whereas `SRR1039517` comes from cell line N080611 alongside `SRR1039516`, so its line code should be `3`. Only the study records establish which cultures share a biological origin, because drug exposure can shift expression far away from a paired control, and two unrelated samples can still show similar normalized counts by chance.
>
> </details>
