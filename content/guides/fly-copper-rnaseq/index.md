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

Does copper exposure change _MtnA_ RNA abundance in fly heads? A colleague finds 16 sequencing runs for eight samples, so before you compare conditions, you need to determine which runs came from the same flies.

In the original study, [Everman and Macdonald](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/) fed adult females from 96 strains of _Drosophila melanogaster_ for eight hours on food prepared with either water (control) or 50 mM copper sulfate. You'll analyze four of those strains. For each strain and condition, the researchers pooled heads from three vials into a single sample and prepared one library. Because the sequencing pool that included these eight libraries was run twice, each biological sample appears under two sequencing runs.

You'll inspect the archive records to select one run per library, build a matched sample sheet, and follow _MtnA_ through a Galaxy RNA-seq workflow. You'll need a mouse or trackpad to select the existing collection when building the sample sheet, and you should allow extra time if file transfers are slow or your server has a queue.

## 1. Choose one run per library

The European Nucleotide Archive (ENA) assigns each sequencing run an accession starting with `SRR`, while the BioSample accession identifies the biological sample used to prepare the library. Here you'll select the single run marked `_MO` for each of the eight libraries.

1. <a id="s1.1"></a>Open [BRC Analytics Custom Analysis for the fly assembly](https://brc-analytics.org/data/assemblies/GCF_000001215_4/analyze/custom). Under **Related Tracks**, choose **Continue** without adding tracks. Under **Sequencing Data**, keep **ENA** and choose **Enter Accession(s)**.

2. <a id="s1.2"></a>In **Run, experiment, sample, or study accessions**, paste these identifiers and choose **Continue**.

   ```text
   SRR25242300, SRR25242301, SRR25242302, SRR25242303, SRR25242304, SRR25242305, SRR25242306, SRR25242307
   ```

   > **Expected result:** Under Select Sequencing Runs you see “8 matching runs of 8”. The order can change.

3. <a id="s1.3"></a>Match **Run Accession** to **Sample Accession** and confirm that all eight sample accessions are distinct. Note the BioSample for `SRR25242300` for the final exercise (its last digit may wrap onto a second line). Tick the box to the left of the **Run Accession** column heading, then choose **Add 8 Sequencing Runs**.

   > **Expected result:** You see “8 Collections Selected” and “Paired-End Sequencing Data”.

   Stop before **Launch In Galaxy**. That route requires a server configured for Aspera transfers and omits both the gene annotation and the sample descriptions, so instead you'll check the file sizes locally and upload them from your computer.

   > **Tip:** If you navigate by keyboard, the first checkbox after Download TSV selects all runs. Because its focus outline can be hard to see, press Space and confirm that the button label changes from 0 to 8 runs.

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

   Compare each file's size in bytes against the table. Each row pairs the first (`_1`) and second (`_2`) reads sequenced from the opposite ends of the same DNA fragments.

   > **Expected result:** You have 16 files ending in `.fastq.gz`, totalling 379,468,409 bytes.

   > **Likely mistake:** A download stops partway through, leaving a truncated file that still has the right filename.
   >
   > **Recovery:** Resume the incomplete transfer or download that file again, keeping a single complete copy under its original name. Stop if any file size still differs from the table.

5. <a id="s1.5"></a>Outside the reads folder, save the [RefSeq gene annotation](https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz) and the [paired RNA-seq workflow](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga). If the workflow opens as text, use your browser's save link option. Keep the name `rnaseq-pe-de.ga`. Uncompress only the annotation and rename it `fly.gtf`.

   > **Expected result:** The compressed annotation has 5,139,617 bytes. The extracted `fly.gtf` has 90,825,251 bytes.

The annotation supplies gene coordinates and names for counting reads, while the [draft workflow from the Intergalactic Workflow Commission](https://github.com/galaxyproject/iwc/pull/1584) is pinned to a specific revision so every step matches this guide.

> **Tip:** Preparing a class? The [optional Python check](https://github.com/jmchilton/galaxy-field-guides/blob/main/evals/fly-copper-rnaseq/README.md) can fetch the reads, verify checksums, and compare the read identifiers in every pair.

## 2. Keep the two kinds of pairing separate

This analysis involves two different kinds of pairing that need to stay separate. First, Galaxy pairs the forward and reverse read files from each sequencing run. Later, DESeq2 pairs the control and copper-exposed samples that came from the same fly strain.

1. <a id="s2.1"></a>Sign in to Galaxy 26.2 or later ([UseGalaxy.org](https://usegalaxy.org) has the required tools and fly genome index). Start with an [empty history](https://training.galaxyproject.org/training-material/faqs/galaxy/histories_create_new.html) in the right panel, click the pencil icon (**Edit**), replace the text in **Name** with `Fly heads`, and click **Save**.

2. <a id="s2.2"></a>In the left bar, open **Workflows** → **Import** → **Upload file**. Choose `rnaseq-pe-de.ga` in the file box and click **Import**.

   > **Expected result:** A workflow card appears. Its title begins with “RNA-Seq Analysis” and includes “Paired-End Reads to Differential Expression”.

3. <a id="s2.3"></a>On that card, click the triangle icon (**Run workflow**).

   > **Warning:** Stop if the form reports missing tools or a missing linked workflow, because the server must be able to load the linked read-processing workflow from Dockstore.

   At **GTF file of annotation**, click **Upload** → **Browse Files**, choose `fly.gtf`, and click **Start**. Wait for the upload to finish.

   > **Expected result:** Your history contains `fly.gtf`, and the workflow form shows an input for a sample sheet of paired-end reads.

4. <a id="s2.4"></a>In the left bar, click **Upload** → **Upload from Computer** → **Browse Files**. Sort the reads folder by name in ascending order and select all 16 FASTQ files together.

5. <a id="s2.5"></a>Choose **Create a collection from these files**. In **Collection Name** enter `Eight fly libraries`. Set **Collection Type** to **List of Pairs**. Scroll through **Pairing Preview**. On every line, check that **Forward** ends in `_1.fastq.gz` and **Reverse** in `_2.fastq.gz` with the same run accession.

   > **Expected result:** The first pair contains both files for `SRR25242300`. The eighth contains both for `SRR25242307`.

   > **Likely mistake:** The preview says “Last file will be skipped (odd number of files)”.
   >
   > **Recovery:** If the last reverse file is missing, use Add More Files to add it and recheck every pair. If two different accessions share a line, stop before uploading and select the complete set sorted by name.

6. <a id="s2.6"></a>Click **Start**. In **Upload Progress** wait for **Collection created** and check the history.

   > **Expected result:** Under `Eight fly libraries` you see “a list with 8 fastqsanger.gz pairs”.

7. <a id="s2.7"></a>Open **Workflows** again and click the triangle icon (**Run workflow**) on the same card. Under **Sample sheet of paired-end reads**, choose **Create** → **An Existing Collection** → **Next**. Choose `Eight fly libraries`.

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

   > **Warning:** Galaxy will not catch a swapped label, such as a control sample marked `copper`. Check every accession against the table before building the sample sheet.

   The workflow provides batch columns for any grouping factor shared across related samples—in this experiment, the fly strain. Filling in every replicate number avoids leaving an empty integer cell, and only columns included in the design formula will enter the statistical model.

9. <a id="s2.9"></a>Check that each strain occurs twice, once per condition. Under **Collection Name** enter `Fly design` and click **Build**.

   > **Expected result:** Galaxy reports “Sample sheet collection successfully created!” and the form holds `Fly design`.

> **Question:** Suppose someone accidentally pairs the first read file of `SRR25242300` with the second read file of `SRR25242301`. Since both came from strain 22325, why would that matter?
>
> <details>
> <summary>Solution</summary>
>
> Those two files come from separate RNA pools exposed to different conditions, so the aligner would try to map unrelated reads as opposite ends of the same fragment, and the sample sheet could only assign a single condition to the mixed pair.
>
> </details>

## 3. Compare conditions within each strain

Because fly strains can differ in their baseline expression levels, the design formula below gives each strain its own baseline and estimates a single copper effect across all four strains.

1. <a id="s3.1"></a>Check that **GTF file of annotation** holds `fly.gtf`. For **Reference genome**, search for `GCF_000001215.4` and select the matching fly entry. Set **Strandedness** to `stranded - reverse`, because [this library protocol](https://www.ebi.ac.uk/ena/browser/view/SRX20988696) produces first reads from the strand opposite the RNA (across all eight libraries, STAR counts at least 14 times as many fragments in the reverse orientation as in the forward orientation).

   On UseGalaxy.org, this genome appears as `Drosophila melanogaster (GCF_000001215.4_Release_6_plus_ISO1_MT)`, while other servers may shorten it to `Drosophila melanogaster (GCF_000001215.4)`. Verify the assembly accession either way.

   > **Warning:** Stop if this exact genome index is missing. The older `dm6` fly index uses different chromosome names than this RefSeq annotation, so reads would align without error while featureCounts would fail to assign them to genes.

2. <a id="s3.2"></a>Replace **DESeq2 design formula** with `~ Batch_1 + Condition`. Enter `control` in **Reference level**. Turn on **Use featureCounts for generating count tables**. With the switch in focus, press Space to change it.

   - Leave **Target level**, **Model coefficient**, **Forward adapter** and **Reverse adapter** blank.
   - Keep **Adjusted p-value threshold** at `0.05` and **log2 fold change threshold** at `1.0`.
   - Leave **Generate additional QC reports**, **Compute StringTie FPKM** and **Compute Cufflinks FPKM** off.

   With `control` as the reference level, a positive log₂ fold change means higher RNA abundance under copper: +1 corresponds to a twofold increase, and −1 to a twofold decrease.

3. <a id="s3.3"></a>Click **Run Workflow** once. On **Invoked Workflow**, open **Inputs** and confirm that featureCounts is `true`, then wait for the workflow to finish. On our server, this took about 20 minutes including queue time, though a busy server may take longer.

   > **Expected result:** Expect 26 of 26 steps and 212 of 212 jobs to complete. Some jobs appear as skipped because you left the optional analyses off.

## 4. Check the comparison and read the result

1. <a id="s4.1"></a>Open **Report**. In **Runtime Report**, compare **Samples** with [your table](#s2.8) by run identifier. Check the formula and reference under **About this run**. If the labels or settings differ, stop before interpreting the result.

   > **Expected result:** Eight rows show the two conditions for each strain. The two unused batch columns are empty.

   ![The eight rows used by DESeq2. Each strain appears once under control and once under copper, with the same replicate number.](images/s4.1-samples.png 'The sample sheet used in this run')

2. <a id="s4.2"></a>In the history, click the eye icon (**View**) beside **MultiQC stats**. In **Preview**, check all eight accessions under **Sample**, then scroll across to compare `star-uniquely_mapped_percent` with `featurecounts-Assigned`. STAR aligns fragments to the genome, while featureCounts tallies how many of those fragments fall within annotated genes (reported in millions).

   > **Expected result:** Unique mapping ranges from about 92% to 96%. Each sample has about 0.74 to 1.06 million assigned fragments. For `SRR25242300`, `0.760309` means 760,309 assigned fragments.

   Because fragments can align outside annotated exons, not every uniquely mapped fragment is assigned to a gene. The separate `featurecounts-percent_assigned` column divides by all of featureCounts' status categories—including multi-mapping alignments—so it will not equal assigned fragments divided by the read pairs sent to STAR. A steep drop in gene assignment usually points to a mismatched annotation or strand setting. In addition, every base in these ENA files carries a uniform quality score of 30, so the base-quality plots cannot show variation across the original reads.

3. <a id="s4.3"></a>Click the eye icon (**View**) beside **Annotated DESeq2 results table** and locate `MtnA` near the top of the **GeneID** column. Write down **log2(FC)**, **StdErr**, and **P-adj**, which report the estimated fold change, its standard error on the log₂ scale, and the P value adjusted for multiple testing.

   > **Expected result:** The row has 13 fields, with Chromosome `NT_033777.3` and Gene name `MtnA`. Feature appears as `NA` because the RefSeq annotation lacks gene biotypes, while all numerical columns are populated.

4. <a id="s4.4"></a>In the history, click **DESeq2 Normalized Counts** to expand it, then click **Download** beside the file size. Open the full tabular file in a text editor, search for `MtnA`, match each value to its run accession in the header, and compare control against copper for each strain using [the sample table](#s2.8).

   > **Expected result:** The header begins with a blank cell followed by the eight run accessions, and the `MtnA` row holds one value per accession (Galaxy's short preview can omit this row).

DESeq2 normalizes read counts so you can compare libraries sequenced to different depths. Because the model estimates a single average copper effect across strains while letting each strain start from its own baseline, inspecting the per-strain counts checks whether the average hides a strain that responds differently.

> **Question:** Which condition shows higher _MtnA_ counts in each strain? If you cover the row with the largest count, does the same pattern still hold?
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
> S22273 has the largest copper count, yet even if you cover that row, all three remaining strains show higher _MtnA_ counts under copper than under control.
>
> </details>

## What you can and can't conclude

**You can conclude:**

- **_MtnA_ RNA is higher under copper in all four matched strains.** Under the `~ Batch_1 + Condition` model, DESeq2 estimates a log₂ fold change of +2.98 (standard error 0.16), which corresponds to about 7.9 times as much _MtnA_ RNA under copper (2<sup>2.98</sup> ≈ 7.9) with an adjusted P value of about 3.5 × 10⁻⁷². Normalized counts are also higher under copper than under control in every strain individually, and [Figure 1 of the study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/) reports the same direction across the full dataset.
- **These eight libraries give four independent strain comparisons.** Because each strain contributes one control and one copper library from pooled heads, pairing the runs by BioSample keeps the matched design intact. Adding a second sequencing run of the same library increases read depth without adding a new biological replicate or strain.

**You can't conclude:**

- **That genes missing from the filtered list stayed unchanged.** A [0.05 adjusted P threshold](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html) targets an expected false discovery rate of at most 5% among called genes, and the workflow also filters by fold-change size. A gene absent from the filtered list may still have changed—check its estimate and standard error in the full results table.
- **How copper alters expression, or how other strains and tissues respond.** This exercise follows one pre-selected gene using one sequencing run per library from four strains of pooled heads, whereas the original authors combined both runs across heads and guts from 96 strains under a different model. These four comparisons cannot establish the mechanism behind the increase, whether every individual fly responds, or whether another tissue such as the gut shows the same pattern.

## Use your own data

- **Sample sheet.** Check the sample records and library preparation notes before building your sheet, and combine repeated sequencing runs of the same library rather than treating them as separate biological replicates. Keep forward and reverse reads paired in matching order, or choose a single-end workflow if your data are not paired-end.
- **fastp.** Check read lengths and adapter sequences in your sequencing protocol, and specify the forward and reverse adapter fields if automatic overlap-based trimming misses them.
- **STAR and featureCounts.** Match the genome build, chromosome naming convention, and GTF annotation, and verify that the annotation contains exon features and the gene identifiers you expect. Set strandedness from the library protocol and confirm it against the strand counts—stop if the strand direction contradicts your counts or if gene assignment drops sharply.
- **DESeq2.** Include a blocking factor such as strain or batch only when the experimental design supports it, and use `~ Condition` for unrelated groups with no shared factor. Choose your reference level, verify that treatment and batch are not confounded, and set significance thresholds before inspecting the results.

> **Your turn:** A colleague proposes adding [SRR25242454](https://www.ebi.ac.uk/ena/browser/view/SRR25242454) as a fifth control. Compare `sample_accession` in its [ENA run report](https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR25242454&result=read_run&fields=run_accession,sample_accession,library_name) with the BioSample you noted in [step 1.3](#s1.3). Write a short reply stating whether they share an identifier, how many independent strain comparisons you have, and the direction of the _MtnA_ change.
>
> <details>
> <summary>Check your answer</summary>
>
> `SRR25242454` and `SRR25242300` share BioSample `SAMN36404422`, which means they are two sequencing runs of the same control library rather than independent samples. Keep the original eight rows: they give four independent strain comparisons, and the normalized _MtnA_ count is higher under copper in every one.
>
> </details>
