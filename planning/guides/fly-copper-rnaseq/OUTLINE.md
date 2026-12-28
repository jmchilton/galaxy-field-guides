# Does copper change MtnA expression in fly heads?

A colleague has sixteen sequencing runs from eight samples. How many independent comparisons do they have? A bench scientist who has already run a Galaxy workflow follows one gene from the archive to the result table. The reader learns to distinguish two ends of a fragment, two runs of a library and two conditions measured in the same strain.

[Sources](SOURCES.md) and [the local Galaxy run](../../../runs/fly-copper-rnaseq/2026-12-28-explore-1/findings.md) support this guide. The workflow completed in 20 minutes on Galaxy 26.2.rc1. The public deployment and an end-to-end keyboard-only route remain untested.

## Draft metadata

```yaml
title: Does copper change MtnA expression in fly heads?
tease: Follow paired reads from BRC Analytics into Galaxy and work out how many independent comparisons eight samples give you.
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
  - Does MtnA expression differ between copper and control samples?
  - Which samples belong together?
objectives:
  - Check runs against biological samples before importing reads
  - Compare conditions within fly strains using a paired sample sheet and a design formula
  - Check a gene's direction of change against normalized counts
key_points:
  - Sequencing one library twice adds depth
  - A strain measured under both conditions provides a matched comparison
requirements:
  - type: none
    title: An account on a compatible Galaxy server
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

## Decisions from the pilot

The BRC picker works. The local server rejected Aspera URLs. Even ENA HTTPS transfers broke partway through a file. Stop in BRC at sample selection and upload verified files. Build a list of pairs in filename order, then the workflow sheet from that collection. The mounted STAR index and uncompressed UCSC RefSeq GTF worked. All eight libraries had at least 14 times as many reverse as forward STAR assignments. The uniform archived Q30 scores cannot establish original read quality.

## 1. Choose the eight libraries

Everman and Macdonald compared control and copper exposure across 96 fly strains. Use four strains and adult female heads only. Each sample pools material from multiple flies. Each of these eight libraries was sequenced twice. Take just the run marked `_MO` for each library to keep the exercise small. The original analysis combined both runs. Selecting four strains from one pool keeps the files small and the study of MtnA exploratory. The full paper also models tissue, resistance class and sample pooling.

| Strain | Control     | Copper      |
| ------ | ----------- | ----------- |
| 22325  | SRR25242300 | SRR25242301 |
| 22318  | SRR25242302 | SRR25242303 |
| 22273  | SRR25242304 | SRR25242305 |
| 22255  | SRR25242306 | SRR25242307 |

In [BRC Analytics](https://brc-analytics.org/data/assemblies/GCF_000001215_4), open Custom Analysis, skip related tracks and enter the eight accessions under ENA. The picker showed eight paired runs. Match by accession because the display order differs from the table. Which identifier would expose a second run of the same material? Compare BioSample accessions. Keep the accession list, download the sixteen files from ENA, then check every pairing in the upload preview.

## 2. Keep the two kinds of pairing separate

Import the linked RefSeq GTF as `gtf` after decompression. Supply the draft IWC workflow from [sources](SOURCES.md) separately. Build its `sample_sheet:paired` with the run ID as identifier, R1 and R2 from that run, `Condition` set to `control` or `copper`, and `Batch_1` set to the strain prefixed with S, for example `S22325`. Leave the last two columns empty. Fill Replicate for every row with the strain’s ordinal (1–4) to avoid the [empty-cell failure](../../../docs/galaxy-findings.md). Only Batch_1 and Condition enter the model.

Why put a strain in a batch column? This workflow offers that column for a blocking factor. Strains may differ at baseline. Verify each code occurs twice, once per condition. Pairing a control file with a copper file would mix fragments from different libraries.

## 3. Compare within strains

Use `~ Batch_1 + Condition`, reference `control`, blank target and coefficient, the exact STAR index above and `stranded - reverse`. Enable featureCounts, disable extra QC and both FPKM options, leave adapters unset and keep thresholds 0.05 and 1. Check the exported sheet, MultiQC mapping, strand evidence and assigned counts across all eight samples. If strand evidence is absent, verify independently during exploration. Why check counts after seeing good mapping? A mismatched annotation can leave mapped reads unassigned.

## 4. Read the result

Find `MtnA` in the full annotated table. Compare the sign of its log2 fold change with normalized counts within each strain. Which condition is higher? In the pilot the full annotated table retained MtnA with Feature NA. It showed log2 change +2.9829, standard error 0.1619 and adjusted P 3.48 × 10⁻⁷². Every strain had higher normalized counts under copper. A missing row from the filtered list alone cannot settle the question. Four matched comparisons cannot establish a mechanism or a difference between tissues.

## Your turn

A colleague proposes adding SRR25242454 as a fifth control. Decide whether it belongs and write a short explanation with the shared BioSample, the number of independent strain comparisons and the observed direction for MtnA.

**Answer.** SRR25242454 and SRR25242300 share SAMN36404422. Keep the original eight rows and four comparisons. MtnA increased under copper in all four.

## Evidence to save

Check identifiers, mate order, checksums, sheet cells, invocation inputs, all eight count tables, mapping and assignment summaries, and the MtnA row and counts from the same invocation. Grade the written answer separately. Fail planted cases with a repeated BioSample, swapped mates, swapped strain blocks, omitted block, reversed contrast, incompatible index or a result copied from another history.
