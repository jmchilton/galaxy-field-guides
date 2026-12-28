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

Suppose cells from one person already have more _CRISPLD2_ RNA than cells from another. How can you separate that difference from the response to a drug?

[Himes and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC4057123/) grew human airway smooth muscle cells from four people. For each line you have a vehicle control and a culture exposed to dexamethasone, a steroid, for 18 hours. Here `untreated` means the control received no active drug. You’ll compare them within each line. Then you’ll ask Galaxy to ignore which cultures belong together. Watch what happens to the uncertainty in your estimate for one gene.

This exercise uses the same eight libraries as [Focaloop experiment E08](https://github.com/nekrut/focaloop/blob/649d2dae625c35718a387e03dc88aca73df39118/benchmarks/logan_panel/conditions/E08_human_airway_conditions.tsv). You’ll start from the [Bioconductor airway count matrix](https://bioconductor.org/packages/3.24/data/experiment/vignettes/airway/inst/doc/airway.html). That choice lets you change the model while keeping the counts fixed.

## 1. Identify the pairs

The [study record](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE52778) includes a second drug, albuterol. For a comparison of dexamethasone alone with no drug, leave out every culture exposed to albuterol, including those that received both drugs.

| Line code | Cell line | Untreated  | Dexamethasone |
| --------- | --------- | ---------- | ------------- |
| 1         | N61311    | SRR1039508 | SRR1039509    |
| 2         | N052611   | SRR1039512 | SRR1039513    |
| 3         | N080611   | SRR1039516 | SRR1039517    |
| 4         | N061011   | SRR1039520 | SRR1039521    |

1. <a id="s1.1"></a>Download [airway-counts.zip](files/airway-counts.zip) and unzip it. Match the eight `.tabular` filenames to the table by their SRR numbers. Open one in a text editor.

   > **Expected result:** The first line contains `gene_id` and `count`. Each following line gives one gene and its integer count for this sample.

   > **Question:** How many times can you compare the drug with no drug in cells of the same origin?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > Four times, once per line. The two cultures within a line share a source. The two ends of a paired sequencing fragment would both come from a single culture.
   >
   > </details>

2. <a id="s1.2"></a>Save the [Ensembl gene annotation](https://ftp.ensembl.org/pub/release-75/gtf/homo_sapiens/Homo_sapiens.GRCh37.75.gtf.gz) as `Homo_sapiens.GRCh37.75.gtf.gz` (39.3 MB). Leave it compressed. The workflow uses this file to add names to the gene IDs. Its exon records cover all 63,677 IDs in the tables.

3. <a id="s1.3"></a>Save [version 4 of the count workflow](https://raw.githubusercontent.com/jmchilton/galaxy-field-guides/49657cc6cc91ff33383c672955dda4580b42d71b/content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga) as `rnaseq_sample_sheet.ga`. If the link opens as text, use your browser’s save command.

   This is the workflow from [the CHD1 guide](/guides/sample-sheet-rnaseq/). Allow about 1 GB in Galaxy for the expanded annotation and the results, plus space for intermediate files.

4. <a id="s1.4"></a>Sign in to Galaxy 26.2. [UseGalaxy.org](https://usegalaxy.org) lists the tool versions used here. In an empty history, click the pencil (**Edit**), enter `Airway lines` in **Name** and click **Save**.

5. <a id="s1.5"></a>Open **Workflows** on the left. Choose **Import**, then **Upload file**. Click the box under **Browse for a file**, choose `rnaseq_sample_sheet.ga` and click **Import**.

   > **Expected result:** A card called **RNA-seq differential expression from a sample sheet of count tables**. Galaxy may add words about the import and call this Version 1 in your account.

## 2. Give Galaxy the line and the treatment

The workflow has a column called `Replicate`. Use it to identify which two cultures share a cell line. The formula in the next section tells Galaxy how to use that column.

1. <a id="s2.1"></a>On the left, choose **Upload**, **Upload from Computer**, then **Browse Files**. Select just the eight `.tabular` files from the unzipped folder. Leave the notes and license behind.

   > **Expected result:** Galaxy shows eight files totaling 9.4 MB.

2. <a id="s2.2"></a>Choose **Create a collection from these files**. Enter `Eight count tables` in **Collection Name** and leave **Collection Type** at **List**. Click **Start** and wait for the collection to turn green.

   > **Expected result:** The history shows a list with eight tabular datasets.

   The files each hold counts for an entire sample. A list of pairs here would tell Galaxy to expect two files for each sample.

3. <a id="s2.3"></a>Return to **Workflows**. Click the triangle (**Run workflow**) on the card you imported. Beside **Sample sheet of count tables**, click **Create**, choose **An Existing Collection**, click **Next** and select `Eight count tables` in the dialog.

   > **Warning:** The order can change. Match each **Identifier (Unique Name)** to the [study table](#s1.1) by its SRR number. Galaxy keeps the `.tabular` ending.

4. <a id="s2.4"></a>Use a mouse to double-click the first **Condition** cell. Type `dex` for a treated sample or `untreated` for its control. Press Tab to reach **Replicate**, type the line code and press Enter. Repeat for the other seven rows.

   > **Expected result:** Each number from 1 through 4 appears twice, once with each condition. Check both filenames beside each number.

   ![In this order the two files ending in 521 and 520 both have line code 4. Rows alternate between dex and untreated.](images/s2.4-lines.png 'One possible order of the eight libraries')

5. <a id="s2.5"></a>Enter `Lines and treatment` under **Collection Name** and click **Build**. Check the sample sheet on the form.

   > **Expected result:** You see both conditions and all four line codes. Your history has a sample sheet with eight tabular datasets.

6. <a id="s2.6"></a>Beside **Gene annotation**, click **Upload**, then **Browse Files**. Choose `Homo_sapiens.GRCh37.75.gtf.gz`. Check that **Type** is `gtf`. Click **Start**, wait for green and click the filename in the history.

   > **Expected result:** The filename still ends in `.gz`. You see format `gtf`, about 2.9 million lines, 9 columns and `#!genome-build GRCh37.p13` in the preview.

   > **Likely mistake:** Galaxy may say “The file 'Type' was set to 'gtf' but the file does not appear to be of that type”. This happened even with an intact copy.
   >
   > **Recovery:** Check the build, format, line count and columns above. Continue if they agree for this download. If they differ, stop and retrieve the exact release 75 file again. A newer human annotation can change the list of gene IDs.

## 3. Compare treatments within each line

The analysis tool, DESeq2, fits a model to each gene. In `~ Replicate + Condition`, the first term gives each cell line its own baseline. The last term asks for a common treatment effect across the lines. The [DESeq2 paired design](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html#can-i-do-a-paired-analysis) needs a shared code for the two cultures from each line. The codes are labels. Renumbering all four lines consistently leaves the comparison unchanged.

1. <a id="s3.1"></a>Check that **Sample sheet of count tables** holds `Lines and treatment` and **Gene annotation** holds the human file. Change **DESeq2 design formula** from `~ Condition` to `~ Replicate + Condition`. Enter `untreated` in **Reference level**.

2. <a id="s3.2"></a>Under **Gene to check the samples with**, replace `none` with `ENSG00000103196`, the gene ID for _CRISPLD2_. Leave **Adjusted p-value threshold** at `0.05`, **log2 fold change threshold** at `1` and **Count tables have header** on.

   The [study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4057123/) reported an increase in _CRISPLD2_ RNA with dexamethasone. Checking a gene with a known direction can reveal reversed labels. It can’t establish which two cultures share a line.

3. <a id="s3.3"></a>Click **Run Workflow** once. On **Invoked Workflow** open **Inputs** and check the formula, reference and gene ID. Wait for **Report** to become available. Watch the history for red jobs too.

   > **Expected result:** The workflow finishes with 14 of 14 steps scheduled and 24 of 24 jobs complete. It took about four minutes with the files already in Galaxy. Queues can add time.

4. <a id="s3.4"></a>Open **Report**. Under **Check the samples first**, match the sample names to the [four cell lines](#s1.1). Write down both counts for each line, untreated first. Check **same numbers as** for duplicates.

   DESeq2 scales each sample’s counts to allow for differences in sequencing depth and the mix of RNA molecules. The report rounds those normalized counts to one decimal place.

   > **Expected result:** Eight rows show `no other sample` in the last column. This check compares the whole count tables. It can miss two different libraries from the same material.

   ![The report gives 5,963.9 for SRR1039521.tabular and 781.9 for its control SRR1039520.tabular. Every sample has a distinct count table.](images/s3.4-samples.png 'Match by accession even when the treated sample comes first')

   > **Question:** Does every cell line show the same direction? In which line is the treated-to-control ratio smallest?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > All four rise. In line-code order the ratios are about 8.4, 6.4, 3.6 and 7.6. Line 3, N080611, goes from 753.2 to 2,689.7. The size of the response varies.
   >
   > </details>

5. <a id="s3.5"></a>In the history, note the number beside **Annotated DESeq2 results table** for this run. Click its name to expand it and click the download icon (**Download**). Open the downloaded `.tabular` file as text and find `ENSG00000103196`. Use the header to record **log2(FC)**, **StdErr** and **P-adj** from that row.

   > **Expected result:** The last column says `CRISPLD2`. The log2 fold change is about +2.63, its standard error is 0.180 and the adjusted P value is about 4.72 × 10⁻⁴⁶.

   The positive sign means more RNA in the dexamethasone group, because you made untreated the reference. The common estimate corresponds to about 6.2 times as much RNA (2<sup>2.63</sup>). The standard error measures uncertainty in the log2 estimate. A smaller standard error means a more precise estimate under the model.

## 4. Compare the two estimates

Imagine receiving the same eight tables with only the drug labels. You can reproduce that analysis by leaving the line codes in the sheet and omitting them from the formula.

1. <a id="s4.1"></a>Return to **Workflows**. Click **Run workflow** on the same card. Check that the sheet is still `Lines and treatment` and that the same GTF is selected. Leave **DESeq2 design formula** at `~ Condition`.

2. <a id="s4.2"></a>Set **Reference level** to `untreated` again. Replace `none` in **Gene to check the samples with** with `ENSG00000103196`. Keep both thresholds and the header switch as in [step 3.2](#s3.2). Click **Run Workflow**. Confirm the new formula in **Inputs**.

3. <a id="s4.3"></a>When the second run finishes, click **Report** and compare **Check the samples first** to your notes, matching by accession. Under **Settings** confirm `~ Condition` and `untreated`.

   > **Expected result:** You get the same eight normalized counts. Both models start with the same matrix and use the same sample scaling. In a downloaded counts table the order of the columns can change.

4. <a id="s4.4"></a>Find the newer **Annotated DESeq2 results table** in the history. Check that its number is higher than the one you wrote down. Expand it, click **Download** and look up `ENSG00000103196` again. Compare the three values with your first result.

   > **Expected result:** The log2 estimate is about +2.70, the standard error is 0.261 and the adjusted P value is about 2.23 × 10⁻²².

   > **Question:** Did the amount of RNA in any library change between runs? Which estimate would you report, and why?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > The data stayed the same. Leaving out the cell line changed the estimate by about 0.07 log2 units and increased its standard error by about 45%. Report the matched analysis because each line supplied both conditions. You could choose that model before seeing either P value.
   >
   > </details>

## What you can and can't conclude

In these four lines, normalized _CRISPLD2_ RNA abundance was higher after dexamethasone. Accounting for the common origin of each pair reduced the standard error for this gene. The matched model allows different baselines and estimates a common response. It can’t show that every donor responds equally. This experiment measured RNA in cultured cells. It cannot predict a patient’s response to treatment.

DESeq2 tests for a difference from zero on the log2 scale. Applying a 0.05 cutoff to the adjusted P values aims to control the expected fraction of false discoveries among the genes called significant at 5% under the model assumptions. The workflow then restricts the displayed list to estimated changes larger than one log2 unit in either direction. That second filter does not test whether the true change exceeds twofold. Keep the full table when you look up a specific gene.

## Use your own data

Start with one integer count table per biological sample. Check gene IDs, order, counting method and annotation release across all files. Set **Count tables have header** according to your first line. Use the original counts for DESeq2. Feeding it counts you already scaled changes the statistical model.

Choose the reference and the check gene for your experiment. Use a paired formula only when the study records identify a shared source. The same line must have the same code throughout. With independent groups, use `~ Condition` if no other variables need accounting for.

Check the processing dates too. If the lab processed every control on Monday and every treated sample on Tuesday, the data cannot separate the treatment effect from a day effect. Adding the day to the formula cannot fix that design. Choose the error threshold and smallest change of interest before looking at the results.

> **Your turn:** A colleague kept all eight treatment labels correct. Four of the line codes are shown below. The other four rows match the original study. Each code still occurs once per treatment. Find and repair the two errors using the [study table](#s1.1). Explain why the normalized values alone cannot settle the pairing.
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
> SRR1039513 belongs to N052611 with SRR1039512, so its code is 2. SRR1039517 belongs to N080611 with SRR1039516, so its code is 3. The study records establish the source of each sample. A drug can move a count far from its paired control, and even a perfect match in expression would not establish a common origin.
>
> </details>
