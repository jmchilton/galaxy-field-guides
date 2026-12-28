---
title: Does copper change MtnA expression in fly heads?
tease: Match paired reads to eight fly samples, compare copper with control within each strain, and check the result for one gene in Galaxy.
date: 2026-12-28
draft: true
guide_id: fly-copper-rnaseq
guide_type: tutorial
topic: transcriptomics
tags: [rna-seq, sample-sheet, deseq2, collections, drosophila]
subsites: [global]
level: Intermediate
time_estimation: 1H30M
questions:
  - Does the abundance of MtnA RNA in fly heads differ between copper and control samples?
  - How many independent comparisons do the sequencing runs give you?
objectives:
  - Check a sequencing run against its biological sample before adding it to a comparison
  - Build a paired sample sheet and compare conditions within fly strains
  - Check the direction of a fold change against normalized counts from each strain
key_points:
  - Read the two ends of a fragment together and keep the two conditions separate
  - Resequencing a library adds depth without adding a biological replicate
  - The design formula tells DESeq2 which samples belong together
requirements:
  - type: none
    title: A Galaxy 26.2 account, a mouse or trackpad, a text editor and about 500 MB for local files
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

Does copper exposure change how much _MtnA_ RNA you find in fly heads? A colleague finds 16 sequencing runs for eight samples. Before you compare them, you need to know which runs came from the same flies.

[Everman and Macdonald](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/) studied 96 strains of _Drosophila melanogaster_. The adult females spent eight hours on food prepared with water (control) or 50 mM copper sulfate. You'll use four strains. For each strain and condition, the researchers pooled heads from three vials into one sample. They prepared one library per sample. The pool of libraries that included these eight was sequenced twice.

You'll check the archive, take one run per library and follow _MtnA_ through a Galaxy workflow. You'll need a mouse or trackpad to edit the sample sheet. Allow extra time if transfers are slow or your server has a queue.

## 1. Choose one run per library

The European Nucleotide Archive (ENA) gives each sequencing run an accession starting with `SRR`. The BioSample accession identifies the material used to make the library. This selection keeps the run marked `_MO` for each of eight libraries.

1. <a id="s1.1"></a>Open [BRC Analytics Custom Analysis for the fly assembly](https://brc-analytics.org/data/assemblies/GCF_000001215_4/analyze/custom). Under **Related Tracks**, choose **Continue** without adding tracks. Under **Sequencing Data**, keep **ENA** and choose **Enter Accession(s)**.

2. <a id="s1.2"></a>In **Run, experiment, sample, or study accessions**, paste these identifiers and choose **Continue**.

   ```text
   SRR25242300, SRR25242301, SRR25242302, SRR25242303, SRR25242304, SRR25242305, SRR25242306, SRR25242307
   ```

   > **Expected result:** Under Select Sequencing Runs you see “8 matching runs of 8”. The order can change.

3. <a id="s1.3"></a>Match **Run Accession** to **Sample Accession**. Check that all eight sample accessions differ. For the final task, note the BioSample for `SRR25242300`. Its last digit may wrap onto a second line. Tick the box to the left of the column heading **Run Accession**. Choose **Add 8 Sequencing Runs**.

   > **Expected result:** You see “8 Collections Selected” and “Paired-End Sequencing Data”.

   Stop before **Launch In Galaxy**. That route needs a server that accepts Aspera transfers. It leaves out the gene annotation and the sample descriptions. You'll upload files from your computer after checking their sizes.

   > **Tip:** With a keyboard, the first checkbox after Download TSV selects all runs. Its focus can be hard to see. Press Space and check that the button changes from 0 to 8 runs.

4. <a id="s1.4"></a>Save [samples.tsv](files/samples.tsv) and open it as a tab-separated table. Use the first two columns or the links below to save both files per row in an empty folder. Keep the original names and leave the reads compressed.

   | Run         |                                                                                                 First read, bytes |                                                                                                Second read, bytes |
   | ----------- | ----------------------------------------------------------------------------------------------------------------: | ----------------------------------------------------------------------------------------------------------------: |
   | SRR25242300 | [SRR25242300 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_1.fastq.gz) · 19,663,297 | [SRR25242300 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_2.fastq.gz) · 19,794,592 |
   | SRR25242301 | [SRR25242301 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/001/SRR25242301/SRR25242301_1.fastq.gz) · 25,404,929 | [SRR25242301 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/001/SRR25242301/SRR25242301_2.fastq.gz) · 25,572,400 |
   | SRR25242302 | [SRR25242302 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/002/SRR25242302/SRR25242302_1.fastq.gz) · 24,912,288 | [SRR25242302 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/002/SRR25242302/SRR25242302_2.fastq.gz) · 25,069,232 |
   | SRR25242303 | [SRR25242303 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/003/SRR25242303/SRR25242303_1.fastq.gz) · 22,548,816 | [SRR25242303 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/003/SRR25242303/SRR25242303_2.fastq.gz) · 22,676,911 |
   | SRR25242304 | [SRR25242304 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/004/SRR25242304/SRR25242304_1.fastq.gz) · 19,148,893 | [SRR25242304 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/004/SRR25242304/SRR25242304_2.fastq.gz) · 19,273,582 |
   | SRR25242305 | [SRR25242305 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/005/SRR25242305/SRR25242305_1.fastq.gz) · 25,713,977 | [SRR25242305 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/005/SRR25242305/SRR25242305_2.fastq.gz) · 25,853,310 |
   | SRR25242306 | [SRR25242306 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/006/SRR25242306/SRR25242306_1.fastq.gz) · 27,163,776 | [SRR25242306 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/006/SRR25242306/SRR25242306_2.fastq.gz) · 27,311,672 |
   | SRR25242307 | [SRR25242307 R1](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/007/SRR25242307/SRR25242307_1.fastq.gz) · 24,595,528 | [SRR25242307 R2](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/007/SRR25242307/SRR25242307_2.fastq.gz) · 24,765,206 |

   Compare each file's size in bytes with the table. The two files in one row hold the first and second reads of the same fragments. The suffixes `_1` and `_2` tell you which end is which.

   > **Expected result:** You have 16 files ending in `.fastq.gz`, totalling 379,468,409 bytes.

   > **Likely mistake:** A transfer stops partway through. The file can still have the right name.
   >
   > **Recovery:** Resume the incomplete download or download that file again. Keep one complete copy with its original name. Stop if the sizes still differ.

5. <a id="s1.5"></a>Outside the reads folder, save the [RefSeq gene annotation](https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz) and the [paired RNA-seq workflow](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga). If the workflow opens as text, use your browser's save link option. Keep the name `rnaseq-pe-de.ga`. Uncompress only the annotation and rename it `fly.gtf`.

   > **Expected result:** The compressed annotation has 5,139,617 bytes. The extracted `fly.gtf` has 90,825,251 bytes.

The annotation gives the positions and names of genes. The workflow is a [draft from the Intergalactic Workflow Commission](https://github.com/galaxyproject/iwc/pull/1584). The link fixes the version for this exercise.

> **Tip:** Preparing a class? The [optional Python check](https://github.com/jmchilton/galaxy-field-guides/blob/main/evals/fly-copper-rnaseq/README.md) can fetch the reads, verify checksums and compare the read identifiers in every pair.

## 2. Keep the two kinds of pairing separate

Galaxy groups the two read files from one run into a pair. Later, DESeq2 will compare two samples from the same strain. One of those samples is a control and one was exposed to copper.

1. <a id="s2.1"></a>Sign in to Galaxy 26.2 or later. [UseGalaxy.org](https://usegalaxy.org) lists the required tools and fly index. Start with an [empty history](https://training.galaxyproject.org/training-material/faqs/galaxy/histories_create_new.html) in the panel on the right. Click the pencil (**Edit**), replace the text in **Name** with `Fly heads` and click **Save**.

2. <a id="s2.2"></a>In the left bar, open **Workflows** → **Import** → **Upload file**. Choose `rnaseq-pe-de.ga` in the file box and click **Import**.

   > **Expected result:** A workflow card appears. Its title begins with “RNA-Seq Analysis” and includes “Paired-End Reads to Differential Expression”.

3. <a id="s2.3"></a>On that card click the triangle (**Run workflow**).

   > **Warning:** Stop if the form reports missing tools or a missing linked workflow. The server must be able to load the linked read processing workflow from Dockstore.

   At **GTF file of annotation** click **Upload** → **Browse Files**, choose `fly.gtf` and click **Start**. Wait for it to finish.

   > **Expected result:** Your history contains `fly.gtf`. The workflow form has an input for a sample sheet of paired-end reads.

4. <a id="s2.4"></a>In the left bar, click **Upload** → **Upload from Computer** → **Browse Files**. Sort the reads folder by name in ascending order and select all 16 FASTQs together.

5. <a id="s2.5"></a>Choose **Create a collection from these files**. In **Collection Name** enter `Eight fly libraries`. Set **Collection Type** to **List of Pairs**. Scroll through **Pairing Preview**. On every line, check that **Forward** ends in `_1.fastq.gz` and **Reverse** in `_2.fastq.gz` with the same run accession.

   > **Expected result:** The first pair contains both files for `SRR25242300`. The eighth contains both for `SRR25242307`.

   > **Likely mistake:** The preview says “Last file will be skipped (odd number of files)”.
   >
   > **Recovery:** If the last reverse file is missing, use Add More Files to add it. Check every pair again. If two accessions share a line, stop before uploading and select the complete set in name order.

6. <a id="s2.6"></a>Click **Start**. In **Upload Progress** wait for **Collection created** and check the history.

   > **Expected result:** Under `Eight fly libraries` you see “a list with 8 fastqsanger.gz pairs”.

7. <a id="s2.7"></a>Open **Workflows** again and click the triangle (**Run workflow**) on the same card. Under **Sample sheet of paired-end reads**, choose **Create** → **An Existing Collection** → **Next**. Choose `Eight fly libraries`.

   > **Expected result:** A table shows eight run accessions, each once, under Identifier (Unique Name).

8. <a id="s2.8"></a>Match **Identifier (Unique Name)** to the table below. Double-click its **Condition** cell. Type the condition, press Tab, type the **Replicate** number, press Tab and type **Batch_1** including the `S`. Press Enter. Repeat for each row. Leave **Batch_2** and **Batch_3** empty.

   | Identifier  | Condition | Replicate | Batch_1  |
   | ----------- | --------- | --------: | -------- |
   | SRR25242300 | `control` |         1 | `S22325` |
   | SRR25242301 | `copper`  |         1 | `S22325` |
   | SRR25242302 | `control` |         2 | `S22318` |
   | SRR25242303 | `copper`  |         2 | `S22318` |
   | SRR25242304 | `control` |         3 | `S22273` |
   | SRR25242305 | `copper`  |         3 | `S22273` |
   | SRR25242306 | `control` |         4 | `S22255` |
   | SRR25242307 | `copper`  |         4 | `S22255` |

   > **Warning:** Galaxy can accept a control labelled `copper`. Check every accession against the table before building the sheet.

   The workflow offers a batch column for a factor shared by related samples. Here that factor is strain. Filling every replicate number avoids an empty integer cell. Only columns named in the model will enter the comparison.

9. <a id="s2.9"></a>Check that each strain occurs twice, once per condition. Under **Collection Name** enter `Fly design` and click **Build**.

   > **Expected result:** Galaxy reports “Sample sheet collection successfully created!” and the form holds `Fly design`.

> **Question:** Suppose someone pairs the first file of `SRR25242300` with the second file of `SRR25242301`. Both came from strain 22325. Why would that matter?
>
> <details>
> <summary>Solution</summary>
>
> The two files come from different pools under different conditions. The aligner would treat unrelated reads as ends of the same fragment. The sample sheet can only attach one condition to that pair.
>
> </details>

## 3. Compare conditions within each strain

Strains can differ in their usual RNA levels. The formula below lets each strain have its own baseline and estimates one copper effect across strains.

1. <a id="s3.1"></a>Check that **GTF file of annotation** holds `fly.gtf`. For **Reference genome** search for `GCF_000001215.4` and select the matching fly entry. Set **Strandedness** to `stranded - reverse`. The first read comes from the strand opposite the RNA in [this library protocol](https://www.ebi.ac.uk/ena/browser/view/SRX20988696). In the test run, STAR counted at least 14 times as many fragments in the reverse direction as in the forward direction for every library.

   The US server lists `Drosophila melanogaster (GCF_000001215.4_Release_6_plus_ISO1_MT)`. Some servers shorten this to `Drosophila melanogaster (GCF_000001215.4)`. Check the assembly code.

   > **Warning:** Stop if the exact index is missing. The fly index called `dm6` uses different chromosome names from this annotation. Reads could map successfully while the counter fails to find the genes.

2. <a id="s3.2"></a>Replace **DESeq2 design formula** with `~ Batch_1 + Condition`. Enter `control` in **Reference level**. Turn on **Use featureCounts for generating count tables**. With the switch in focus, press Space to change it.

   - Leave **Target level**, **Model coefficient**, **Forward adapter** and **Reverse adapter** blank.
   - Keep **Adjusted p-value threshold** at `0.05` and **log2 fold change threshold** at `1.0`.
   - Leave **Generate additional QC reports**, **Compute StringTie FPKM** and **Compute Cufflinks FPKM** off.

   With control as the reference, a positive log₂ fold change means more RNA under copper. A value of +1 means twice as much, and −1 means half as much.

3. <a id="s3.3"></a>Click **Run Workflow** once. On **Invoked Workflow** open **Inputs** and check that featureCounts is `true`. Wait for the workflow to finish. The test run took about 20 minutes including queue time. A busy server may take longer.

   > **Expected result:** The test server showed 26 of 26 steps and 212 of 212 jobs complete. Some jobs can be skipped because you left optional analyses off.

## 4. Check the comparison and read the result

1. <a id="s4.1"></a>Open **Report**. In **Runtime Report**, compare **Samples** with [your table](#s2.8) by run identifier. Check the formula and reference under **About this run**. If the labels or settings differ, stop before interpreting the result.

   > **Expected result:** Eight rows show the two conditions for each strain. The two unused batch columns are empty.

   ![The eight rows used by DESeq2. Each strain appears once under control and once under copper, with the same replicate number.](images/s4.1-samples.png 'The sample sheet used in this run')

2. <a id="s4.2"></a>In the history, click the eye (**View**) beside **MultiQC stats**. In **Preview**, check all eight accessions under **Sample**. Scroll across to compare `star-uniquely_mapped_percent` with `featurecounts-Assigned`. STAR places fragments on the genome. featureCounts checks which fragments it can assign to genes. The assigned column is in millions.

   > **Expected result:** Unique mapping ranges from about 92% to 96%. Each sample has about 0.74 to 1.06 million assigned fragments. For `SRR25242300`, `0.760309` means 760,309 assigned fragments.

   A fragment can map outside annotated exons. The separate `featurecounts-percent_assigned` column uses all the counter’s status categories, including multiple alignments. Dividing assigned fragments by pairs sent to STAR gives a different percentage. A large drop in assignment calls for a check of the annotation and strand setting. Also, every base in these ENA files has the same quality score, 30. The quality scores cannot show variation across the original reads.

3. <a id="s4.3"></a>Click the eye (**View**) beside **Annotated DESeq2 results table**. Find `MtnA` under **GeneID** near the top. Write down **log2(FC)**, **StdErr** and **P-adj**. These give the estimated change, its standard error on the same scale and the P value adjusted for testing many genes.

   > **Expected result:** The row has 13 fields. Chromosome is `NT_033777.3` and Gene name is `MtnA`. Feature is `NA` because the annotation lacks gene biotypes. The numerical columns are still present.

4. <a id="s4.4"></a>In the history, click the name **DESeq2 Normalized Counts** to expand it. Click **Download** beside the size. Open the complete tabular file in a text editor and search for `MtnA`. Match each value to the accession in the header. Compare control and copper for each strain using [the sample table](#s2.8).

   > **Expected result:** The first header cell is blank. Eight run accessions follow it. The `MtnA` row has one number per accession. The short preview can miss this row.

DESeq2 adjusts the counts so libraries with different sequencing depths can be compared. The model estimates a common change while allowing the strains to start at different levels. An average can hide a strain that responds differently.

> **Question:** Which condition has more _MtnA_ RNA in each strain? Cover the row with the largest count. Does the pattern still hold?
>
> <details>
> <summary>Solution</summary>
>
> Here are the normalized counts rounded to one decimal place.
>
> | Strain | Control |  Copper |
> | ------ | ------: | ------: |
> | S22325 |    98.2 |   611.5 |
> | S22318 |   125.8 | 1,363.4 |
> | S22273 |   214.5 | 2,054.1 |
> | S22255 |   119.9 |   706.1 |
>
> S22273 has the largest copper count. Even if you cover that row, the other three comparisons all show higher counts under copper.
>
> </details>

## What you can and can't conclude

For these pooled heads, DESeq2 estimates a log₂ change of +2.98 with standard error 0.16. That corresponds to about 7.9 times as much _MtnA_ RNA under copper (2<sup>2.98</sup> ≈ 7.9). The adjusted P value is about 3.5 × 10⁻⁷². Under this model, the data give strong evidence of a difference.

A [0.05 adjusted P threshold](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html) aims to keep the expected fraction of false discoveries among genes called significant at or below 5%. The workflow also filters the displayed list by the size of the change. Absence from that list alone cannot establish that a gene stayed constant. The full table retains the estimate.

[Figure 1 of the study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/) reports the same direction. The authors combined both runs of these libraries. Their study covered heads and guts from 96 strains and used a different model. We chose this gene in advance and used one run per library from four strains. This small selection cannot tell us how copper changes RNA abundance, whether every fly responds or whether another tissue responds differently.

## Use your own data

- **Sample sheet.** Check sample records and library preparation notes. Combine repeated sequencing of a library before comparing biological samples. Keep read ends in matching order. For single-end reads, choose a workflow for that layout.
- **fastp.** Check read lengths and adapter sequences from the sequencing protocol. Set the two adapters if the automatic trimming of overlapping pairs misses them.
- **STAR and featureCounts.** Match the genome build, chromosome names and annotation. Check exon features and gene identifiers. Choose strandedness from the protocol and verify it across libraries. Stop if the direction disagrees with the counts or gene assignment collapses.
- **DESeq2.** Include a blocking factor only when the study supports it. For unrelated groups with no other factors, use `~ Condition`. Choose the reference, check that treatment and batch can be separated and set thresholds before looking at the results.

> **Your turn:** A colleague proposes adding [SRR25242454](https://www.ebi.ac.uk/ena/browser/view/SRR25242454) as a fifth control. Compare `sample_accession` in its [ENA run report](https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR25242454&result=read_run&fields=run_accession,sample_accession,library_name) with the BioSample you noted in [step 1.3](#s1.3). Write a short reply giving the shared identifier if any, how many independent strain comparisons you have and the direction of the _MtnA_ change.
>
> <details>
> <summary>Check your answer</summary>
>
> SRR25242454 and SRR25242300 share `SAMN36404422`. They are two runs of the same control library. Keep the original eight rows. There are four independent strain comparisons. The normalized _MtnA_ count is higher under copper in every comparison.
>
> </details>
