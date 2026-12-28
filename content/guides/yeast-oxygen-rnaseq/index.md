---
title: Is ANB1 RNA more abundant in yeast after 90 minutes under argon?
tease: Follow six yeast libraries from paired reads to gene counts. Work out why 96% mapping can go with 21% assignment, then check two published results.
date: 2026-12-28
draft: true
guide_id: yeast-oxygen-rnaseq
guide_type: tutorial
topic: transcriptomics
tags: [rna-seq, sample-sheet, paired-end, multiqc, yeast, deseq2]
subsites: [global]
level: Intermediate
time_estimation: 1H15M
questions:
  - How many cultures do twelve read files represent?
  - Why can a read map to the genome and still go uncounted?
  - Does the change in ANB1 agree with the published result?
objectives:
  - Build a sample sheet that keeps the two reads of each pair together
  - Trace a library through trimming, mapping and gene assignment
  - Check a gene's estimated change against normalized counts and the original study
key_points:
  - The two ends of a fragment belong to the same sample
  - A mapping percentage and an assignment percentage can use different totals
  - The sign of a change depends on the reference group
requirements:
  - type: none
    title: An account on Galaxy 26.2 or later with the sacCer3 STAR index
  - type: none
    title: A mouse for the sample sheet, a text editor and about 670 MB for downloads
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [ref-based]
  - type: field_guide
    guides: [sample-sheet-rnaseq]
edam_ontology: [topic_3170, topic_3308, topic_0203]
contributions: {}
maintainers: []
---

Does yeast have more _ANB1_ RNA after 90 minutes under argon? [Degreif and colleagues](https://pubmed.ncbi.nlm.nih.gov/28323063/) studied how yeast responds to limited oxygen. You’ll compare three cultures kept in air with three exposed to argon.

One library poses a puzzle. The software that maps reads to the genome reports 96% mapped. The software that counts fragments for genes reports 21% assigned. Would you keep that library in the comparison?

You’ll follow the same sample through both tools, check the other five and save a result for each of two genes. A workflow runs the tools in order. You decide which samples belong together and how much the evidence tells you.

## 1. Get the six libraries and the workflow

The [study records](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE94345) include longer exposures too. These six libraries cover the short comparison in strain BY4742. Each row represents one culture. The sequencer read both ends of each fragment, writing the first reads to R1 and the second to R2.

1. <a id="s1.1"></a>Save both FASTQ files in each row from the [European Nucleotide Archive](https://www.ebi.ac.uk/ena/browser/view/PRJNA369411) to one empty folder. Keep the `.fastq.gz` files compressed. Check the sizes in bytes in your file manager.

   | Run        |                                                                                                      R1, bytes |                                                                                                      R2, bytes |
   | ---------- | -------------------------------------------------------------------------------------------------------------: | -------------------------------------------------------------------------------------------------------------: |
   | SRR5220175 | [SRR5220175 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/005/SRR5220175/SRR5220175_1.fastq.gz) · 45,902,503 | [SRR5220175 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/005/SRR5220175/SRR5220175_2.fastq.gz) · 47,457,205 |
   | SRR5220176 | [SRR5220176 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/006/SRR5220176/SRR5220176_1.fastq.gz) · 47,776,385 | [SRR5220176 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/006/SRR5220176/SRR5220176_2.fastq.gz) · 49,545,888 |
   | SRR5220177 | [SRR5220177 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/007/SRR5220177/SRR5220177_1.fastq.gz) · 52,795,660 | [SRR5220177 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/007/SRR5220177/SRR5220177_2.fastq.gz) · 55,659,058 |
   | SRR5220178 | [SRR5220178 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/008/SRR5220178/SRR5220178_1.fastq.gz) · 68,590,831 | [SRR5220178 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/008/SRR5220178/SRR5220178_2.fastq.gz) · 70,308,066 |
   | SRR5220179 | [SRR5220179 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/009/SRR5220179/SRR5220179_1.fastq.gz) · 58,435,611 | [SRR5220179 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/009/SRR5220179/SRR5220179_2.fastq.gz) · 60,854,542 |
   | SRR5220180 | [SRR5220180 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/000/SRR5220180/SRR5220180_1.fastq.gz) · 49,335,795 | [SRR5220180 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR522/000/SRR5220180/SRR5220180_2.fastq.gz) · 51,419,103 |

   Save [samples.tsv](files/samples.tsv) if you want the download links and sample labels together in a tab-separated file.

   > **Expected result:** Twelve files total 658,080,647 bytes. Each run has one `_1.fastq.gz` and one `_2.fastq.gz` file.

   > **Likely mistake:** A download stopped early. A file has the right name but fewer bytes than the table shows.
   >
   > **Recovery:** Download that file again and keep the complete copy with the original name. If transfers keep stopping, the optional [Python preparation instructions](https://github.com/jmchilton/galaxy-field-guides/blob/main/evals/yeast-oxygen-rnaseq/README.md) cover resuming downloads and checking every file by its MD5 checksum. The script also gets the annotation for step 1.2.

2. <a id="s1.2"></a>In a separate folder, save the [yeast gene annotation](https://zenodo.org/records/13987631/files/Saccharomyces_cerevisiae.R64-1-1.113.gtf) as `yeast.gtf`. Check for 10,588,901 bytes. This GTF file gives the positions of the exons that belong to each gene.

3. <a id="s1.3"></a>Save the [workflow file rnaseq-pe-de.ga](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga) beside the annotation. If the link opens text, use your browser’s save command and keep the `.ga` ending.

   This is a fixed version of a [draft community workflow](https://github.com/galaxyproject/iwc/pull/1584). It calls a [second workflow](https://github.com/iwc-workflows/rnaseq-pe/blob/v1.8/rnaseq-pe.ga) to process the reads. Your server needs to be able to retrieve that version from Dockstore.

4. <a id="s1.4"></a>Sign in to Galaxy. [usegalaxy.org](https://usegalaxy.org) lists the required tools and yeast index. This guide was tested on a separate Galaxy 26.2 server. At the top of the history panel on the right, click the plus sign (**Create new history**). A new account already shows an empty history, so you may see no change. Click the pencil (**Edit**), replace the text under **Name** with `Yeast oxygen` and click **Save**.

5. <a id="s1.5"></a>In the bar on the left, open **Workflows** and click **Import**. Choose **Upload file**, click **Browse for a file**, choose `rnaseq-pe-de.ga` and click **Import**.

   > **Expected result:** A workflow card starts with “RNA-Seq Analysis: Paired-End Reads to Differential Expression”. The end of the name may be cut off.

## 2. Keep the mates together

Galaxy can carry all twelve files through the workflow as one collection. You’ll check how it pairs the files before you attach any condition labels. Step 2.5 uses a mouse to activate the cells. Tab and Enter work after the double-click. A keyboard-only route through the entire form hasn’t been verified.

1. <a id="s2.1"></a>On the workflow card, click the triangle (**Run workflow**). In **GTF file of annotation**, click **Upload**, then **Browse Files**. Choose `yeast.gtf` and click **Start**.

   > **Expected result:** When the upload finishes, the annotation input holds `yeast.gtf`. You’re still on the form.

2. <a id="s2.2"></a>In the bar on the left, click **Upload**, then **Upload from Computer**. Click **Browse Files**. Sort the read folder by name in ascending order. Select all twelve FASTQs together.

   > **Expected result:** The upload shows “12 file(s) selected” and “Total: 658.1 MB”.

3. <a id="s2.3"></a>Choose **Create a collection from these files**. In **Collection Name**, enter `Six yeast libraries`. In **Collection Type**, choose **List of Pairs**.

   > **Warning:** Galaxy says “Files will be paired consecutively”. Two files from different cultures can end up together. Check all six rows before clicking Start.

   In **Pairing Preview**, check that each row has the same run ID on both sides. Look for `Forward SRR5220175_1.fastq.gz + Reverse SRR5220175_2.fastq.gz`, then the same pattern up to `SRR5220180`. If a pair crosses runs or starts with `_2`, stop and reselect the files in name order.

4. <a id="s2.4"></a>Click **Start** and wait for **Collection created**. Check the item called `Six yeast libraries` in your history.

   > **Expected result:** The item says “a list with 6 fastqsanger.gz pairs”.

5. <a id="s2.5"></a>Go back to **Workflows** and click the triangle (**Run workflow**) on the same card. Under **Sample sheet of paired-end reads**, click **Create**, choose **An Existing Collection** and click **Next**. In the dialog under **Name**, select `Six yeast libraries`.

   In **Fill sheet**, match each **Identifier (Unique Name)** to the table below. Double-click the **Condition** cell, type `air` or `argon`, press Tab, type the **Replicate** number and press Enter. Repeat for each row. Leave all three batch columns empty.

   | Run        | Condition | Replicate |
   | ---------- | --------- | --------: |
   | SRR5220175 | air       |         1 |
   | SRR5220176 | air       |         2 |
   | SRR5220177 | air       |         3 |
   | SRR5220178 | argon     |         1 |
   | SRR5220179 | argon     |         2 |
   | SRR5220180 | argon     |         3 |

   > **Expected result:** Runs ending in 175, 176 and 177 have `air` with 1, 2 and 3. Runs ending in 178, 179 and 180 have `argon` with 1, 2 and 3.

6. <a id="s2.6"></a>Check each row once more. Galaxy can accept the right number of each label beside the wrong runs. In **Collection Name**, enter `Yeast design` and click **Build**.

   > **Expected result:** The sample sheet input holds Yeast design. Wait for “Columns: Condition: air, argon · Replicate: 1, 2, 3”.

> **Question:** A colleague wants to pair the air and argon cultures numbered 1. What evidence would you need to do that?
>
> <details>
> <summary>Solution</summary>
>
> You’d need a link in the experiment, such as two portions of one culture grown under different conditions. The sample records give three cultures per group. They provide no such link. The paired files describe two ends of a fragment within a single library.
>
> </details>

## 3. Set the comparison

STAR maps the reads to the genome. The next tool, featureCounts, counts fragments that can be assigned to genes. DESeq2 then compares counts across cultures. Its design formula names the variables to use, and its reference sets the direction of the comparison.

1. <a id="s3.1"></a>Check that **GTF file of annotation** still holds `yeast.gtf`. Under **Reference genome** search for `sacCer3` and select the matching yeast entry, even if you selected it before reopening the form. Set **Strandedness** to **unstranded**.

   The US server lists `Yeast (Saccharomyces cerevisiae): sacCer3`. Some servers shorten this to `Yeast (sacCer3)`. Check the assembly code.

   In these libraries, counting only fragments in one orientation gives about as many as counting only the other. For example, STAR counted 241,644 and 240,259 in the two directions for SRR5220175. All six libraries show this balance. The unstranded setting accepts both orientations.

   The GTF and the genome agree on the 16 nuclear chromosome names. The GTF calls the mitochondrial chromosome `chrMito` and the genome uses `chrM`. Restrict this analysis to nuclear genes. Stop if the server lacks the yeast index.

2. <a id="s3.2"></a>Set **DESeq2 design formula** to `~ Condition`. Enter `air` in **Reference level**. Leave **Target level** and **Model coefficient** empty. There are two groups, so only argon remains to compare with air.

   - Leave **Forward adapter** and **Reverse adapter** empty. The trimming tool fastp can use overlap between mates to identify adapter sequence.
   - Keep **Adjusted p-value threshold** at `0.05` and **log2 fold change threshold** at `1.0`.
   - Turn on **Use featureCounts for generating count tables**. It starts off. Space toggles the switch when it has focus.
   - Leave **Generate additional QC reports**, **Compute StringTie FPKM** and **Compute Cufflinks FPKM** off. The workflow already produces a quality summary and the gene counts DESeq2 needs.

3. <a id="s3.3"></a>Click **Run Workflow**. On **Invoked Workflow**, open **Inputs** and verify the six pairs, reference genome, formula and reference level. Wait for the jobs to finish. Allow about ten minutes on a server like the one used here, longer in a queue.

   > **Expected result:** Galaxy shows 26 of 26 steps and 170 of 170 jobs complete, with no failed jobs. Some optional tools are skipped.

   > **Warning:** A gene table can appear even when coverage jobs fail. If you see “Unspecified genome build”, stop. Ask the server team to check that STAR outputs carry the `sacCer3` build and that the chromosome sizes are available.

## 4. Account for the fragments

Before reading a gene result, check who was compared and what fraction of each library contributed to the counts.

1. <a id="s4.1"></a>Open **Report** when the run finishes. Under **Samples**, check the six run IDs and their conditions against [step 2.5](#s2.5). Each culture should appear once, with three rows for `air` and three for `argon`. If you left this page, open **Workflow Invocations** on the left and choose the run by its workflow name.

   > **Expected result:** Below the sample table are **Quality control** and **Differential expression**. The report shows a short list called **Significantly differentially expressed genes**.

2. <a id="s4.2"></a>In the history, click the eye (**View**) beside **MultiQC stats**. In **Preview**, check for seven lines and 18 columns. The first line names the measurements. Scroll sideways to column 12 and back to column 4 for `SRR5220175`.

   > **Expected result:** Column 12, `fastp-filtering_result_passed_filter_reads`, gives 2.037814 million reads. Column 4, `star-total_reads`, gives 1.018907 million pairs. Two reads make one pair.

   ![MultiQC columns 1 to 9 for six runs. SRR5220175 has 1.018907 million input pairs, 0.982327 million mapped and 0.433782 million assigned.](images/s4.2-qc.png 'The first nine columns of MultiQC stats. Read down a column to compare cultures.')

3. <a id="s4.3"></a>For each run, compare the number of pairs (column 4), percent mapped (6), percent mapped to one place (8) and number assigned (2). Counts here are in millions. Multiply by one million and round to the nearest whole number. Compare your values with this table.

   | Run        | Pairs into STAR | Mapped | Unique | Assigned |
   | ---------- | --------------: | -----: | -----: | -------: |
   | SRR5220175 |       1,018,907 | 96.41% | 46.13% |  433,782 |
   | SRR5220176 |       1,066,835 | 95.62% | 44.50% |  438,790 |
   | SRR5220177 |       1,168,539 | 93.68% | 43.83% |  475,035 |
   | SRR5220178 |       1,517,136 | 98.20% | 45.46% |  638,317 |
   | SRR5220179 |       1,288,446 | 96.17% | 44.48% |  528,998 |
   | SRR5220180 |       1,083,346 | 95.95% | 48.37% |  486,620 |

   For `SRR5220175`, STAR placed 470,022 pairs at one location and 512,305 at several. Together they make the 982,327 mapped pairs in column 5. This run of featureCounts excludes fragments that map to several places. Even a unique alignment can miss an exon or overlap two genes.

   Column 3, `featurecounts-percent_assigned`, uses the sum of all categories in the counting summary. Here that sum is 2,036,658. It includes 1,566,636 entries for multiple mappings, because a fragment can contribute several alignment records. The other five libraries also have many multiple mappings.

> **Question:** Divide 433,782 first by 2,036,658 and then by 1,018,907. Which percentage answers “What fraction of the pairs entering STAR did we assign to genes?” Does the first library stand out enough to discard?
>
> <details>
> <summary>Solution</summary>
>
> The first calculation gives the 21.30% in column 3. The second gives 42.57% of input pairs. Across the other five libraries the same second calculation gives 40.65% to 44.92%. The first library fits that range. Keep it in this comparison. The shared loss still limits how much evidence reaches individual genes, particularly genes whose sequences are hard to tell apart.
>
> </details>

## 5. Check ANB1 against the study

In the [study workbook](https://ftp.ncbi.nlm.nih.gov/geo/series/GSE94nnn/GSE94345/suppl/GSE94345_Budin_2017_processed.xlsx), column G on the first sheet gives the short exposure compared with air. For _ANB1_ (row 3579), the reported log2 fold change is +5.59. The authors used TopHat and Cuffdiff. Compare the direction with the new analysis. The methods can give different estimates.

The report’s short list has 31 genes. A gene must pass both thresholds to appear. A positive log2 change means more RNA under argon because air is the reference. A change of +1 means twice the relative abundance and −1 means half. The list requires an absolute log2 change above 1 and an adjusted P value below 0.05.

DESeq2 tests many genes, so it adjusts P values for multiple testing. A cutoff of 0.05 aims to limit the expected fraction of false discoveries among genes selected by adjusted P value to 5% under the model. The fold change cutoff further narrows the displayed list. Absence from that list alone cannot establish that a gene was unchanged.

1. <a id="s5.1"></a>Open **Tools** on the left if the tool panel is closed. In **search tools**, type `Filter` and open **Filter data on any column using simple expressions**. Check for version 1.1.1.

   > **Likely mistake:** The input can already hold Significantly differentially expressed genes. Filtering that list can silently omit the gene you want.
   >
   > **Recovery:** In the input called Filter, choose Annotated DESeq2 results table. Do this every time you open the tool.

2. <a id="s5.2"></a>Set **Filter** to **Annotated DESeq2 results table**. In **With following condition**, replace `c1=='chr22'` with `c1=='YJR047C'`. The first column contains the gene ID. The full table has 7,127 gene rows. The two equals signs ask for an exact match.

   Change **Number of header lines to skip** from `0` to `1` to keep the header out of the test. Click **Run Tool**.

3. <a id="s5.3"></a>In your history, click the eye (**View**) on the new **Filter on dataset** item. The number in its name identifies the input table. Write down `log2(FC)`, `StdErr` and `P-adj`. The standard error describes uncertainty in the estimated log2 change.

   > **Expected result:** The preview has two lines and 13 columns. Under the header, the row begins with `YJR047C` and ends with `ANB1`.

4. <a id="s5.4"></a>In the history, click the name **DESeq2 Normalized Counts** to expand it. Click the disk icon (**Download**) and open the tab-separated file in a text editor. Find `YJR047C` and use the first line to match counts to run IDs. Keep the file open for the last task.

   Normalization puts libraries on a comparable scale to account for differences in sequencing depth and composition. Normalized counts can be fractional. Look at each of the three cultures in each group before trusting a single fold change.

> **Question:** Do all three argon cultures support the direction of the study’s estimate? How much confidence would you put in the exact fold change?
>
> <details>
> <summary>Solution</summary>
>
> The normalized counts in air are about 3.26, 1.09 and 8.10. Under argon they are 180.82, 132.17 and 173.93. Every argon value exceeds every air value. The DESeq2 log2 change of +5.26 agrees in direction with +5.59 in the study.
>
> The adjusted P value of about 4.16 × 10⁻²⁷ gives strong evidence against no change under this model. The standard error is about 0.46 on the log2 scale. With three cultures per group and counts near zero in air, a small change in the baseline can shift the estimated ratio considerably.
>
> </details>

## What you can and can't conclude

The _ANB1_ estimate rests on a consistent difference across three cultures per group. A separate check counted the first 31 bases of each R1 read when they matched the gene at exactly one position in the genome. That simpler measure also supported the direction of the estimate. It uses the same samples, so it adds no biological replicates. The comparison concerns relative RNA abundance in this strain at 90 minutes. It cannot tell you whether cells made RNA faster or broke it down more slowly. It also cannot predict how the cultures grew under prolonged exposure.

The percentages in the quality summary describe different stages. Mapping asks where a pair can align. Assignment asks whether a fragment can be credited to a gene under the counting rules. Neither check can reveal a swapped culture label. For practice diagnosing a label swap, see [the CHD1 sample sheet guide](/guides/sample-sheet-rnaseq/).

## Use your own data

- For fastp, verify that each R1 file has the same fragments as R2 in the same order. Supply forward and reverse adapter sequences if your protocol needs them. This workflow expects paired reads.
- For STAR, choose the genome build used for your annotation. Check chromosome names, coordinates and availability of the index and chromosome sizes. Stop if they disagree for the genes you need.
- For featureCounts, check the library protocol for strand direction. Verify that the GTF has `exon` rows with a `gene_id` attribute. Investigate unusually low assignment before fitting the model.
- For DESeq2, identify independent biological replicates and any true matching or batches. Choose the formula and reference for your question. If every treatment sample came from a different batch than every control, the data may not separate treatment from batch. Resolve that before interpreting a contrast. Choose your cutoffs before looking at the gene list. The [DESeq2 guide](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html) explains more complex designs.

> **Your turn:** Keep the _ANB1_ result and save a separate two-line Filter result for _HEM13_ (`YDR044W`). Use the same full annotated table, one header line and an exact match in column 1. The tool may offer your first extract as input. Both results will have the same name, so check the gene ID in the newest one.
>
> Does the direction agree with the published log2 change of +2.84 in row 1112, column G? Check all six normalized counts. Give the adjusted P value and decide which of the two log2 estimates has the smaller standard error.
>
> <details>
> <summary>Check your answer</summary>
>
> With `c1=='YDR044W'` the row ends in `HEM13`. Its estimated log2 change is +2.75. The normalized counts in air are about 63.10, 61.01 and 44.53. Under argon they are 377.64, 365.05 and 384.82. The direction agrees with the study.
>
> The adjusted P value is about 2.97 × 10⁻⁵⁰. The standard error of 0.18 is smaller than the 0.46 for _ANB1_. Here the smaller estimated change is also the more precise one.
>
> </details>
