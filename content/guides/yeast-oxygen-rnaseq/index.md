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

Does yeast have more _ANB1_ RNA after 90 minutes under argon? To check, you’ll analyze paired-end RNA-seq data from [Degreif and colleagues](https://pubmed.ncbi.nlm.nih.gov/28323063/), who studied how yeast responds to limited oxygen, comparing three cultures kept in air with three exposed to argon.

Along the way, one library poses a puzzle: the mapper reports 96% of its read pairs aligned to the genome, yet the counting tool reports only 21% assigned to genes. Would you keep that library in the comparison, or drop it?

You’ll use a Galaxy workflow to run the processing and differential expression tools in order, trace that library through both tools to reconcile the two numbers, and save differential expression results for two genes to check against the published study. Although the workflow automates the pipeline, you decide how the samples pair up and how much the evidence can support.

## 1. Get the six libraries and the workflow

Although the [study records](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE94345) include longer exposures as well, these six libraries cover the 90-minute comparison in strain BY4742. Each row below represents one culture sequenced from both ends of every fragment, with the forward reads in R1 (`_1.fastq.gz`) and the reverse reads in R2 (`_2.fastq.gz`).

1. <a id="s1.1"></a>Save both FASTQ files in each row from the [European Nucleotide Archive](https://www.ebi.ac.uk/ena/browser/view/PRJNA369411) to one empty folder. Keep the `.fastq.gz` files compressed, and check their sizes in bytes in your file manager.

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

   > **Likely mistake:** A download stopped early, leaving a file with the right name but fewer bytes than the table shows.
   >
   > **Recovery:** Download that file again and keep the complete copy under the original name. If transfers keep stopping, the optional [Python preparation instructions](https://github.com/jmchilton/galaxy-field-guides/blob/main/evals/yeast-oxygen-rnaseq/README.md) cover resuming downloads, checking MD5 checksums, and downloading the annotation for [step 1.2](#s1.2).

2. <a id="s1.2"></a>In a separate folder, save the [yeast gene annotation](https://zenodo.org/records/13987631/files/Saccharomyces_cerevisiae.R64-1-1.113.gtf) as `yeast.gtf` and verify that it is 10,588,901 bytes. This GTF file lists the exon coordinates for each gene.

3. <a id="s1.3"></a>Save the [workflow file rnaseq-pe-de.ga](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga) in the same folder as `yeast.gtf`. If the link opens as text in your browser, save the page and keep the `.ga` extension.

   This pinned revision of a [draft community workflow](https://github.com/galaxyproject/iwc/pull/1584) calls a [second workflow](https://github.com/iwc-workflows/rnaseq-pe/blob/v1.8/rnaseq-pe.ga) to process the reads, so your Galaxy server must be able to fetch that subworkflow from Dockstore.

4. <a id="s1.4"></a>Sign in to a Galaxy 26.2 or later server that has the `sacCer3` STAR index, such as [usegalaxy.org](https://usegalaxy.org). At the top of the history panel on the right, click the plus sign (**Create new history**). If you are using a new account, an empty history is already open, so you may see no change. Click the pencil icon (**Edit**), replace the text under **Name** with `Yeast oxygen`, and click **Save**.

5. <a id="s1.5"></a>In the bar on the left, open **Workflows** and click **Import**. Choose **Upload file**, click **Browse for a file**, choose `rnaseq-pe-de.ga`, and click **Import**.

   > **Expected result:** A workflow card starts with “RNA-Seq Analysis: Paired-End Reads to Differential Expression”. The end of the name may be cut off.

## 2. Keep the mates together

Galaxy can carry all twelve FASTQ files through the workflow as a single collection, so you’ll verify that it pairs each culture’s R1 and R2 files before attaching condition labels. In [step 2.5](#s2.5), choosing **An Existing Collection** and selecting the collection from the dialog require a mouse or touch screen in Galaxy 26.2.

1. <a id="s2.1"></a>On the workflow card, click the triangle (**Run workflow**). In **GTF file of annotation**, click **Upload**, then **Browse Files**. Choose `yeast.gtf` and click **Start**.

   > **Expected result:** When the upload finishes, the annotation input holds `yeast.gtf`. You’re still on the form.

2. <a id="s2.2"></a>In the bar on the left, click **Upload**, then **Upload from Computer**. Click **Browse Files**. Sort the read folder by name in ascending order and select all twelve FASTQ files together.

   > **Expected result:** The upload shows “12 file(s) selected” and “Total: 658.1 MB”.

3. <a id="s2.3"></a>Choose **Create a collection from these files**. In **Collection Name**, enter `Six yeast libraries`. In **Collection Type**, choose **List of Pairs**.

   > **Warning:** Galaxy says “Files will be paired consecutively”, which means files from different cultures can end up paired together if the list is out of order. Check all six rows before clicking Start.

   In **Pairing Preview**, check that each row has the same run ID on both sides. Look for `Forward SRR5220175_1.fastq.gz + Reverse SRR5220175_2.fastq.gz`, then the same pattern up to `SRR5220180`. If a pair crosses runs or starts with `_2`, stop and reselect the files in name order.

4. <a id="s2.4"></a>Click **Start** and wait for **Collection created**. Check the item called `Six yeast libraries` in your history.

   > **Expected result:** The item says “a list with 6 fastqsanger.gz pairs”.

5. <a id="s2.5"></a>Go back to **Workflows** and click the triangle (**Run workflow**) on the same card. Under **Sample sheet of paired-end reads**, click **Create**, choose **An Existing Collection**, and click **Next**. In the dialog under **Name**, select `Six yeast libraries`.

   In **Fill sheet**, match each **Identifier (Unique Name)** to the table below. Double-click the **Condition** cell, type `air` or `argon`, press Tab, type the **Replicate** number, and press Enter. Repeat for each row, leaving all three batch columns empty.

   | Run        | Condition | Replicate |
   | ---------- | --------- | --------: |
   | SRR5220175 | air       |         1 |
   | SRR5220176 | air       |         2 |
   | SRR5220177 | air       |         3 |
   | SRR5220178 | argon     |         1 |
   | SRR5220179 | argon     |         2 |
   | SRR5220180 | argon     |         3 |

   > **Expected result:** Runs ending in 175, 176 and 177 have `air` with 1, 2 and 3. Runs ending in 178, 179 and 180 have `argon` with 1, 2 and 3.

6. <a id="s2.6"></a>Check each row once more, because Galaxy will accept the right count of `air` and `argon` labels even if they sit beside the wrong runs. In **Collection Name**, enter `Yeast design` and click **Build**.

   > **Expected result:** The sample sheet input holds Yeast design. Wait for “Columns: Condition: air, argon · Replicate: 1, 2, 3”.

> **Question:** A colleague wants to treat air replicate 1 and argon replicate 1 as a matched pair in the statistical model. What evidence would you need to do that?
>
> <details>
> <summary>Solution</summary>
>
> You would need an experimental link between those two cultures, such as splitting a single parent culture into two flasks before applying the two treatments. Here, the sample records list three independent cultures per group with no such link, while “paired” in the file names only means the two ends of each fragment within one library.
>
> </details>

## 3. Set the comparison

The workflow passes your libraries through three main stages: STAR aligns the trimmed reads to the yeast genome, featureCounts assigns aligned fragments to annotated genes, and DESeq2 compares those gene counts across cultures. In DESeq2, the design formula specifies which sample-sheet columns to model, and the reference level sets the baseline that defines the sign of each fold change.

1. <a id="s3.1"></a>Check that **GTF file of annotation** still holds `yeast.gtf`. Under **Reference genome**, search for `sacCer3` and select the matching yeast entry, even if you chose it before reopening the form. If your server does not list a `sacCer3` index, stop here and switch to one that does. Set **Strandedness** to **unstranded**.

   Different servers format the genome label differently (for example, `Yeast (Saccharomyces cerevisiae): sacCer3` on usegalaxy.org or `Yeast (sacCer3)` elsewhere), so match on the `sacCer3` assembly code.

   All six libraries are unstranded: counting fragments in only the forward orientation yields nearly the same total as counting only the reverse orientation (241,644 versus 240,259 for `SRR5220175` in STAR). Choosing the unstranded setting counts fragments in both orientations.

   Note that while the GTF and the `sacCer3` genome agree on all 16 nuclear chromosome names, the GTF names the mitochondrial chromosome `chrMito` whereas the genome uses `chrM`, so this analysis covers nuclear genes only.

2. <a id="s3.2"></a>Set **DESeq2 design formula** to `~ Condition` and enter `air` in **Reference level**. Leave **Target level** and **Model coefficient** empty, because with only two groups (`air` and `argon`) the remaining level is compared against `air` automatically.

   - Leave **Forward adapter** and **Reverse adapter** empty, because fastp detects adapter sequence from the overlap between paired mates.
   - Keep **Adjusted p-value threshold** at `0.05` and **log2 fold change threshold** at `1.0`.
   - Turn on **Use featureCounts for generating count tables**, which starts off (press Space to toggle the switch when it has focus).
   - Leave **Generate additional QC reports**, **Compute StringTie FPKM**, and **Compute Cufflinks FPKM** off, because the workflow already produces a MultiQC summary and the gene counts DESeq2 needs.

3. <a id="s3.3"></a>Click **Run Workflow**. On **Invoked Workflow**, open **Inputs** and verify the six pairs, reference genome, formula, and reference level. Wait for the jobs to finish, which takes about ten minutes once they start, or longer if the server queue is busy.

   > **Expected result:** Galaxy shows 26 of 26 steps and 170 of 170 jobs complete, with no failed jobs. Some optional tools are skipped.

   > **Warning:** A gene table can appear even when coverage jobs fail. If any job fails with “Unspecified genome build”, stop and ask the server team to check that STAR outputs carry the `sacCer3` build and that its chromosome sizes are available.

## 4. Account for the fragments

Before looking at individual gene results, verify which samples were compared and check what fraction of each library actually contributed to the gene counts.

1. <a id="s4.1"></a>Open **Report** when the run finishes. Under **Samples**, check the six run IDs and their conditions against [step 2.5](#s2.5). Each culture should appear once, with three rows for `air` and three for `argon`. If you left this page, open **Workflow Invocations** on the left and choose the run by its workflow name.

   > **Expected result:** Below the sample table are **Quality control** and **Differential expression**. The report shows a short list called **Significantly differentially expressed genes**.

2. <a id="s4.2"></a>In the history, click the eye icon (**View**) beside **MultiQC stats**. In **Preview**, check for seven lines (one header line naming the measurements, plus six libraries) and 18 columns, then scroll sideways to column 12 and back to column 4 for `SRR5220175`.

   > **Expected result:** Column 12, `fastp-filtering_result_passed_filter_reads`, gives 2.037814 million reads. Column 4, `star-total_reads`, gives 1.018907 million pairs. Two reads make one pair.

   ![MultiQC columns 1 to 9 for six runs. SRR5220175 has 1.018907 million input pairs, 0.982327 million mapped and 0.433782 million assigned.](images/s4.2-qc.png 'The first nine columns of MultiQC stats. Read down a column to compare cultures.')

3. <a id="s4.3"></a>For each run, compare the number of input pairs (column 4), percent mapped (column 6), percent uniquely mapped (column 8), and number assigned (column 2) against the table below. Because MultiQC reports counts in millions, multiply each count by one million and round to the nearest whole number.

   | Run        | Pairs into STAR | Mapped | Unique | Assigned |
   | ---------- | --------------: | -----: | -----: | -------: |
   | SRR5220175 |       1,018,907 | 96.41% | 46.13% |  433,782 |
   | SRR5220176 |       1,066,835 | 95.62% | 44.50% |  438,790 |
   | SRR5220177 |       1,168,539 | 93.68% | 43.83% |  475,035 |
   | SRR5220178 |       1,517,136 | 98.20% | 45.46% |  638,317 |
   | SRR5220179 |       1,288,446 | 96.17% | 44.48% |  528,998 |
   | SRR5220180 |       1,083,346 | 95.95% | 48.37% |  486,620 |

   For `SRR5220175`, STAR placed 470,022 pairs at a single genomic location and 512,305 at multiple locations, giving the 982,327 mapped pairs in column 5. By default in this workflow, featureCounts excludes multi-mapping fragments, and even a uniquely mapped pair goes uncounted if it falls outside an annotated exon or overlaps two genes.

   Column 3 (`featurecounts-percent_assigned`) divides the 433,782 assigned fragments by the sum of all categories in the featureCounts summary (2,036,658 for `SRR5220175`) rather than by input pairs. That denominator is nearly double the input pair count because it includes 1,566,636 multi-mapping entries, as one fragment can contribute several alignment records. The other five libraries follow the same pattern, with 93.68% to 98.20% of pairs mapped overall but only 43.83% to 48.37% mapped uniquely.

> **Question:** Divide 433,782 first by 2,036,658 and then by 1,018,907. Which percentage answers “What fraction of the pairs entering STAR did we assign to genes?” Does the first library stand out enough to discard?
>
> <details>
> <summary>Solution</summary>
>
> Dividing by 2,036,658 reproduces the 21.30% in column 3, whereas dividing by 1,018,907 gives the answer to the question: 42.57% of input pairs were assigned to genes. Because the other five libraries fall between 40.65% and 44.92% on the same measure, `SRR5220175` sits right in the middle of the group and should stay in the comparison. Even so, losing more than half of the input pairs before gene counting limits read depth for individual genes, especially closely related gene families whose reads map to multiple loci.
>
> </details>

## 5. Check ANB1 against the study

In the [study workbook](https://ftp.ncbi.nlm.nih.gov/geo/series/GSE94nnn/GSE94345/suppl/GSE94345_Budin_2017_processed.xlsx), column G on the first sheet reports the 90-minute argon exposure compared with air, giving a log2 fold change of +5.59 for _ANB1_ (row 3579). Because the authors used TopHat and Cuffdiff rather than STAR, featureCounts, and DESeq2, exact estimates can differ between pipelines, so start by checking whether the direction of change agrees.

The workflow report’s short list contains 31 genes that pass both thresholds: an absolute log2 fold change above 1 and an adjusted P value below 0.05. Because `air` is the reference level, a positive log2 fold change means higher relative RNA abundance under argon—a change of +1 corresponds to twice the relative abundance, while -1 corresponds to half.

Because DESeq2 tests thousands of genes in parallel, it adjusts P values for multiple testing so that a 0.05 cutoff aims to keep the expected false discovery rate among selected genes at 5% under the model. Adding the fold change threshold narrows the report’s table further, which means absence from that short list cannot on its own show that a gene was unchanged.

1. <a id="s5.1"></a>Open **Tools** on the left if the tool panel is closed. In **search tools**, type `Filter` and open **Filter data on any column using simple expressions**. Check for version 1.1.1.

   > **Likely mistake:** The input field often defaults to Significantly differentially expressed genes, so filtering it can silently omit genes that did not make the short list.
   >
   > **Recovery:** In the input called Filter, choose Annotated DESeq2 results table every time you open the tool.

2. <a id="s5.2"></a>Set **Filter** to **Annotated DESeq2 results table** (the full 7,127-gene table). In **With following condition**, replace `c1=='chr22'` with `c1=='YJR047C'`, where `c1` is the gene ID column and `==` checks for an exact match.

   Change **Number of header lines to skip** from `0` to `1` so the header row stays untouched, then click **Run Tool**.

3. <a id="s5.3"></a>In your history, click the eye icon (**View**) on the new **Filter on dataset** item (the number in its name identifies the input table). Record `log2(FC)`, `StdErr` (the standard error of the estimated log2 fold change), and `P-adj`.

   > **Expected result:** The preview has two lines and 13 columns. Under the header, the row begins with `YJR047C` and ends with `ANB1`.

4. <a id="s5.4"></a>In your history, click **DESeq2 Normalized Counts** to expand the item, then click the disk icon (**Download**) and open the tab-separated file in a text editor. Find `YJR047C` and use the header row to match each count to its run ID, keeping the file open for the final task.

   Normalization scales libraries to account for differences in sequencing depth and RNA composition, which is why normalized counts can be fractional. Checking all three replicates in each group shows whether a fold change reflects every culture or a single outlier.

> **Question:** Do all three argon cultures support the direction of the study’s estimate, and how much confidence would you place in the exact fold change?
>
> <details>
> <summary>Solution</summary>
>
> Yes. Normalized counts in air are about 3.26, 1.09, and 8.10, whereas under argon they rise to 180.82, 132.17, and 173.93, so every argon culture exceeds every air culture. The DESeq2 log2 fold change of +5.26 agrees in direction with the published value of +5.59.
>
> Although the adjusted P value of about 4.16 × 10⁻²⁷ provides strong evidence against zero change under this model, the standard error is about 0.46 on the log2 scale. Because there are only three cultures per group and the air counts sit near zero, even a small shift in the baseline changes the estimated ratio substantially.
>
> </details>

## What you can and can't conclude

**You can conclude:**

- **Higher relative _ANB1_ RNA under argon:** All three argon cultures have substantially higher normalized _ANB1_ counts than all three air cultures (132.17 to 180.82 versus 1.09 to 8.10), matching the direction of the published TopHat and Cuffdiff estimate in strain BY4742 at 90 minutes.
- **Different denominators explain the 96% versus 21% gap:** STAR’s mapping percentage counts input read pairs that align anywhere in the genome, whereas featureCounts’ assignment percentage divides uniquely assigned fragments by the sum of all alignment entries in its summary, including multiple records per multi-mapping fragment. Expressed as a share of input pairs, `SRR5220175` assigns 42.57%, within the 40.65% to 44.92% range of the other five libraries.

**You can't conclude:**

- **Synthesis versus degradation rates:** Bulk RNA-seq measures relative RNA abundance at one time point, so it cannot tell you whether cells transcribed _ANB1_ faster or broke down its RNA more slowly.
- **Effects beyond this strain and exposure:** These six libraries capture strain BY4742 after 90 minutes under argon and cannot predict gene expression or culture growth under prolonged exposure or in other strains.
- **Exact fold changes from near-zero baselines:** With three cultures per group and air counts near zero for _ANB1_, small shifts in the baseline move the estimated ratio noticeably (standard error 0.46 on the log2 scale). Re-counting the same libraries with a simpler method checks the pipeline, not biological replication, because it reuses the same six cultures.
- **Mitochondrial expression or sample identity:** Because the GTF names the mitochondrial chromosome `chrMito` while `sacCer3` uses `chrM`, mitochondrial genes are excluded from this comparison. Neither mapping nor assignment summaries can detect a swapped culture label. For practice diagnosing a label swap, see [the CHD1 sample sheet guide](/guides/sample-sheet-rnaseq/).

## Use your own data

- **Paired reads and trimming (fastp):** This workflow expects paired-end libraries, so confirm that each R1 file holds the same fragments as its matching R2 file in the same order, and supply forward and reverse adapter sequences if your protocol requires explicit trimming instead of overlap detection.
- **Genome and annotation match (STAR):** Pick the exact genome build that matches your GTF annotation, and confirm that the server has both the STAR index and chromosome sizes for that build. Stop before running differential expression if chromosome names or coordinates disagree for the genes you care about.
- **Strandedness and gene features (featureCounts):** Set strandedness to match your library preparation protocol rather than leaving it unstranded by default, and check that your GTF contains `exon` rows with a `gene_id` attribute. If assignment rates drop unusually low in one or more libraries, investigate why before fitting the statistical model.
- **Experimental design and thresholds (DESeq2):** Include independent biological replicates along with any genuine pairing or batch variables in your design formula, and set the reference level and significance cutoffs before inspecting the gene list. If every treated sample comes from a different batch than every control, the design confounds treatment with batch and cannot separate the two effects cleanly. The [DESeq2 guide](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html) covers multifactor and paired designs.

> **Your turn:** Keeping your _ANB1_ result in the history, save a separate two-line Filter output for _HEM13_ (`YDR044W`) using the full annotated DESeq2 table, one skipped header line, and an exact match on column 1. Watch the input selector, because the tool may default to your first extract instead of the full table, and check the gene ID in the newest output since both results share the same dataset name.
>
> Does the direction of change agree with the published log2 fold change of +2.84 (row 1112, column G)? Inspect all six normalized counts, note the adjusted P value, and decide whether _ANB1_ or _HEM13_ has the smaller standard error.
>
> <details>
> <summary>Check your answer</summary>
>
> Filtering with `c1=='YDR044W'` returns a row ending in `HEM13` with an estimated log2 fold change of +2.75, agreeing in direction with the published +2.84. Normalized counts rise from about 63.10, 61.01, and 44.53 in air to 377.64, 365.05, and 384.82 under argon.
>
> The adjusted P value is about 2.97 × 10⁻⁵⁰, and the standard error of 0.18 is smaller than the 0.46 for _ANB1_, so the smaller fold change here is also the more precise estimate.
>
> </details>
