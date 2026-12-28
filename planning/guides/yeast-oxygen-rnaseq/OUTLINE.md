# Is ANB1 RNA more abundant in yeast after 90 minutes under argon?

**Proposal, 2026-12-28.** For a bench scientist who has seen a Galaxy history and has just received two FASTQs per sample. Follow one library from the sequencer through mapping and counting. Decide whether its evidence belongs in a comparison with five others. Then ask if a new analysis agrees with the direction reported by the study. The [CHD1 guide](../../../content/guides/sample-sheet-rnaseq/index.md) starts later, with count tables. Link there for interpreting cutoffs and diagnosing swapped groups.

**Checked** facts below come from [the source audit](SOURCES.md). **Unverified** covers every proposed Galaxy action, result, timing and check. Nobody has run these samples through this workflow for the guide.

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

## First feasibility test, unverified

On chickenstraws, check the pinned [#1584 workflow](SOURCES.md), its Dockstore import, all tools, the STAR sacCer3 index and chromosome sizes for coverage tracks. In the 26.2 run form, try a headered table with one pair from each group. Verify identifiers, file order, metadata and keyboard access. Test read processing alone on those pairs with `rnaseq-pe` v1.8. Never fit the model on this pilot.

The GTF has 312 rows on `chrMito`. Galaxy lists `chrM`. Compare BAM sequence names and lengths with Galaxy’s genome record and check GTF chromosome names and coordinates. Verify nuclear exon assignment and restrict interpretation to nuclear genes. If the mismatch blocks processing, test a documented nuclear-only annotation and revalidate downstream results. In the intermediate [STAR table](https://github.com/alexdobin/STAR/blob/master/RELEASEnotes.md), skip the four summary rows and total gene counts in columns 3 (forward) and 4 (reverse). A large imbalance suggests a stranded library. Check which mate agrees with annotated gene direction before choosing forward or reverse. Similar totals suggest unstranded data. GEO leaves strand uncertain. Confirm consistency across all six before interpreting results. Resolve discrepancies before proceeding.

Then time the six-library run. If computing exceeds an hour, reassess the data or scope before drafting. Keep queue time separate.

## Proposed reader path, unverified

1. **Build six rows.** Match each run’s `_1` and `_2` files to forward and reverse in a `sample_sheet:paired` collection. Enter the accession, condition and replicate 1–3 within group. Leave batch fields empty. Expect six intact pairs. Ask why twelve files give six observations. Each pair reads two ends of fragments from one library. Exclude long-term argon samples.
2. **State the comparison.** Choose sacCer3, matching GTF, verified strand, featureCounts on, extra QC and both FPKM options off. Test fastp’s automatic overlap trimming without supplied adapters. Set `~ Condition`, reference `air`, target and coefficient blank. Keep thresholds 0.05 and 1. Ask what a positive change means. More RNA under argon. Replicate numbers alone give no evidence for matched cultures.
3. **Check the evidence first.** Inspect failed jobs, the six sample rows and MultiQC’s fastp, STAR and featureCounts summaries. Trace SRR5220175 across all three. Check that the report covers all six libraries. Compare library depth, unique mapping and assigned fragments with the other five. Read denominators before comparing percentages. Could good mapping coexist with poor assignment? Yes, for instance with incompatible annotation. Investigate outliers before interpreting the model. Record observed values and a text alternative during exploration.
4. **Check ANB1.** Extract YJR047C from the full annotated results using Filter (1.1.1). Compare its signed change and adjusted P value with the pattern across six normalized counts. Does omission from a filtered list establish no change? No. Inspect the estimate and uncertainty even when a cutoff excludes it.

**Your turn.** Save a separate result for HEM13 (YDR044W) from this invocation. Decide whether its direction agrees with the study. A positive estimate agrees. A negative estimate disagrees. Zero or missing estimates give no directional confirmation. Report statistical support separately. Relative RNA abundance alone cannot distinguish faster RNA synthesis from slower decay or predict long-term growth.

## Proposed state checks, unverified

Trace both saved one-gene tables through Filter to this invocation’s full results. Compare IDs, signs, values and missingness with source rows. Check six ordered mate pairs by accession and content, group labels, workflow settings, job states, QC identities and matching count tables. Derive numeric tolerances from repeat runs. Reject a crossed mate, repeated file, reversed reference, long-term substitute, swapped output or plausible table from a different history. Grade written interpretation separately.
