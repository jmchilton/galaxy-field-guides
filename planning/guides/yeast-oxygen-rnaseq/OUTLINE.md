# Is ANB1 RNA more abundant in yeast after 90 minutes under argon?

**Pilot, 2026-12-28.** For a bench scientist who has seen a Galaxy history and has just received two FASTQs per sample. Follow one library from the sequencer through mapping and counting. Decide whether its evidence belongs in a comparison with five others. Then ask if a new analysis agrees with the direction reported by the study. The [CHD1 guide](../../../content/guides/sample-sheet-rnaseq/index.md) starts later, with count tables. Link there for interpreting cutoffs and diagnosing swapped groups.

[Sources](SOURCES.md) and the [successful local run](../../../runs/yeast-oxygen-rnaseq/2026-12-28-explore-1/findings.md) support the reader path. An end-to-end keyboard-only route and public deployment remain untested.

## Draft metadata

```yaml
title: Is ANB1 RNA more abundant in yeast after 90 minutes under argon?
tease: Follow six pairs of read files through Galaxy and check a published result.
date: 2026-12-28
draft: true
guide_id: yeast-oxygen-rnaseq
guide_type: tutorial
topic: transcriptomics
tags: [rna-seq, sample-sheet, paired-end, multiqc, yeast]
subsites: [global]
level: Intermediate
time_estimation: 1H30M
questions:
  - Which two files describe each sample?
  - Why can a read map to the genome and still go uncounted?
  - Does the direction agree with the study?
objectives:
  - Build a paired sample sheet and check its contents
  - Compare mapping and gene assignment across libraries
  - Check a published change against a new analysis
key_points:
  - A pair of files represents one library
  - Mapping and assignment answer different questions
  - Agreement on direction can survive a change of method
requirements:
  - type: none
    title: A Galaxy account
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [ref-based]
edam_ontology: [topic_3170, topic_3308, topic_0203]
contributions: {}
maintainers: []
```

## Checked study and files

Degreif and colleagues studied yeast under oxygen limitation. From GSE94345 use only BY4742, with three biological replicates per condition. [runs.tsv](runs.tsv) gives the links, bytes and checksums. Twelve compressed MiSeq FASTQs total 658,080,647 bytes. Add the 10,588,901-byte R64-1-1.113 GTF for 668,669,548 bytes. See [sources](SOURCES.md) for reuse terms.

| GEO samples   | ENA runs in replicate order | Exposure             | Condition |
| ------------- | --------------------------- | -------------------- | --------- |
| GSM2473541–43 | SRR5220175–77               | Aerated              | `air`     |
| GSM2473544–46 | SRR5220178–80               | Argon for 90 minutes | `argon`   |

The deposited workbook gives log2 changes of +5.59466 for ANB1 and +2.83832 for HEM13. These are Cuffdiff results. Compare signs and inspect uncertainty in the new DESeq2 estimates. Do not grade equality to published numbers.

## Pilot decisions

Standalone STAR on one library per condition and STAR gene sums in all six workflow outputs supported unstranded counting. The existing GTF worked for the 16 nuclear chromosomes. Exclude mitochondrial interpretation because chrMito differs from chrM. After adding a reference to a live server, the picker updated but STAR outputs lost their build. A fresh server process with both indexes present at startup resolved 18 coverage failures. The resulting annotated DESeq2 table was identical across the two runs. The successful workflow took 9 minutes 18 seconds including local queue time.

## Reader path

1. **Build six rows.** Upload the locally verified files in name order as a list of pairs. Build the sheet from that collection. Match each run’s `_1` and `_2` files to forward and reverse in a `sample_sheet:paired` collection. Enter the accession, condition and replicate 1–3 within group. Leave batch fields empty. Expect six intact pairs. Ask why twelve files give six observations. Each pair reads two ends of fragments from one library. Exclude long-term argon samples.
2. **State the comparison.** Choose sacCer3, R64-1-1.113 GTF, unstranded, featureCounts on, extra QC and both FPKM options off. Use fastp’s automatic overlap trimming without supplied adapters. Set `~ Condition`, reference `air`, target and coefficient blank. Keep thresholds 0.05 and 1. Ask what a positive change means. More RNA under argon. Replicate numbers alone give no evidence for matched cultures.
3. **Check the evidence first.** Inspect failed jobs, the six sample rows and MultiQC’s fastp, STAR and featureCounts summaries. Trace SRR5220175 across all three. Check that the report covers all six libraries. Compare library depth, unique mapping and assigned fragments with the other five. Read denominators before comparing percentages. Could good mapping coexist with poor assignment? Yes, for instance with incompatible annotation. Investigate outliers before interpreting the model. SRR5220175 had 96.41% mapped pairs, 46.13% unique and 433,782 assigned fragments. The MultiQC stats table gives the text values.
4. **Check ANB1.** Extract YJR047C from the full annotated results using Filter (1.1.1). Filter returned a header and one row. The log2 estimate was +5.259 with adjusted P 4.16 × 10⁻²⁷. Compare its signed change and adjusted P value with the pattern across six normalized counts. Does omission from a filtered list establish no change? No. Inspect the estimate and uncertainty even when a cutoff excludes it.

**Your turn.** Save a separate result for HEM13 (YDR044W) from this invocation. Decide whether its direction agrees with the study. The local estimate of +2.745 agrees, with adjusted P 2.97 × 10⁻⁵⁰. A positive estimate agrees. A negative estimate disagrees. Zero or missing estimates give no directional confirmation. Report statistical support separately. Relative RNA abundance alone cannot distinguish faster RNA synthesis from slower decay or predict long-term growth.

## State checks

Trace both saved one-gene tables through Filter to this invocation’s full results. Compare IDs, signs, values and missingness with source rows. Check six ordered mate pairs by accession and content, group labels, workflow settings, job states, QC identities and matching count tables. Derive numeric tolerances from repeat runs. Reject a crossed mate, repeated file, reversed reference, long-term substitute, swapped output or plausible table from a different history. Grade written interpretation separately.
