# Does dexamethasone change gene expression within the same airway cell line?

**Checked 2026-12-28.** This is a plan for readers who have run a two-group analysis. The [yeast guide](../../../content/guides/sample-sheet-rnaseq/index.md) tells them how to enter pairs. Here they test why it matters, fitting the same eight samples twice and tracing one gene from four matched comparisons to a model estimate. [Sources and scope](SOURCES.md) distinguish study facts from predictions. **Unverified** throughout are all Galaxy results, timings and reader actions for this dataset.

## Draft metadata

```yaml
title: 'Does dexamethasone change gene expression within the same airway cell line?'
tease: 'Test how differences between four airway cell lines affect an estimate of the response to dexamethasone.'
date: 2026-12-28
draft: true
guide_id: airway-paired-rnaseq
guide_type: tutorial
topic: transcriptomics
tags: [rna-seq, sample-sheet, deseq2, paired-design]
subsites: [global]
level: Intermediate
time_estimation: 1H
questions:
  - Which samples form a pair?
  - What changes when the model accounts for the cell line?
objectives:
  - Match each treated culture to its untreated control by cell line
  - Compare two estimates and their uncertainty for the same gene
key_points:
  - Each of the four lines supplies both conditions
  - The study design determines which model to report
requirements:
  - type: field_guide
    guides: [sample-sheet-rnaseq]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [ref-based]
edam_ontology: [topic_3170, topic_3308, topic_0203]
contributions: {}
maintainers: []
```

## Samples and files

**Checked.** Himes and colleagues measured RNA in human airway smooth muscle cells. The archive has 16 libraries. Use the same eight as Focaloop E08 and Bioconductor `airway`. Keep untreated and dexamethasone alone, excluding albuterol alone and both drugs together. The numbers in the first column are our codes for the four cell lines.

| Replicate | Cell line | untreated  | dex        |
| --------- | --------- | ---------- | ---------- |
| 1         | N61311    | SRR1039508 | SRR1039509 |
| 2         | N052611   | SRR1039512 | SRR1039513 |
| 3         | N080611   | SRR1039516 | SRR1039517 |
| 4         | N061011   | SRR1039520 | SRR1039521 |

Use [runs.tsv](runs.tsv) for archive labels and [counts.tsv](counts.tsv) for export metadata. Prepare eight files, such as `SRR1039508.tabular`, from the complete `airway` count matrix. The exports total 9,419,531 bytes. Each has a tab-separated `gene_id`, `count` header and the same 63,677 genes in identical order. Check nonnegative integers and unique IDs. Supply the GRCh37 release 75 GTF for gene names. File provenance and remaining checks are in [SOURCES.md](SOURCES.md).

## First test in Galaxy

**Unverified.** Use the yeast guide's version 4 [companion workflow](../../../content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga) unchanged. Add Planemo cases for both designs before exploration. Check that DESeq2 treats codes 1–4 as categories by comparing against an independent fit with explicit factors. Renumber the lines in a different order and verify that the treatment estimates stay the same. Stop if the numbers act as a linear trend. Check that annotation retains the results and gives ENSG00000103196 the name CRISPLD2. Test the pasted sheet, report, heatmap size and download time on local 26.2 before promising an hour.

## What the reader does

### 1. Who belongs together?

Make a sample sheet from the eight links. Include the header `URI`, `Element identifier`, `Condition`, `Replicate`. Use the run accession as the identifier. Check that each number occurs once with each condition. Why can't two reads from opposite ends of a fragment form this pair? Both describe the same library. Here the two samples come from different treatments of one cell line. Check each row against the table even when the group totals look right.

### 2. Estimate the change within lines

Use `~ Replicate + Condition` with reference `untreated`, headers on and check gene `ENSG00000103196`. Set adjusted P below 0.05 and absolute log2 fold change above 1 for the displayed list. The second cutoff filters the estimated changes after testing. Why put Condition last? This workflow uses the last factor for the comparison.

Keep the invocation. Read the normalized CRISPLD2 values in each pair, then its log2 fold change, standard error and adjusted P in the full results. Expect a positive estimate. Independent normalized ratios were 8.44, 6.35, 3.57 and 7.63 in table order. Check the four directions separately. The model allows different baselines and estimates a common treatment effect. A positive estimate alone cannot establish that all lines respond alike.

### 3. What did pairing change?

Reuse the same sheet and GTF. Change the formula to `~ Condition` and repeat, checking every setting because a new form can restore defaults. Compare the same gene by ID in both full tables. How did its estimate and standard error change? Record both sets of values during exploration. Expect unchanged normalized counts. Omitting the line can leave baseline differences in the unexplained variation. Allow for uncertainty to move either way. Report the matched analysis regardless of which list is longer.

### Your turn

A colleague swapped the Replicate codes for SRR1039513 and SRR1039517 in a shuffled sheet. Give readers the sheet without naming the error. Have them repair it from the archive, rerun the appropriate model and explain which evidence settles the pairing. **Answer** — assign 2 to SRR1039513 and 3 to SRR1039517. Both group totals were already correct. Match the original within-line estimate after correcting the sheet.

## Checks and limits

Grade three distinct invocations, including a newly repaired sheet. Verify file hashes, accession-to-line assignments, formulas, reference, thresholds, annotation, four pairs of normalized counts and model-specific result rows with tolerances established on replay. Reject balanced but crossed pairs, duplicated files, reversed contrast and reuse of an old result. A reviewer checks the explanation.

Four lines support an estimate for these cultures. This analysis cannot predict clinical benefit, establish direct regulation or reproduce published totals from different counting pipelines.
