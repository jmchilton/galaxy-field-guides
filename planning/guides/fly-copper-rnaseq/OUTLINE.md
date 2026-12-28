# Does copper change MtnA expression in fly heads?

A colleague has sixteen sequencing runs from eight samples. How many independent comparisons do they have? A bench scientist who has already run a Galaxy workflow follows one gene from the archive to the result table. The reader learns to distinguish two ends of a fragment, two runs of a library and two conditions measured in the same strain.

[Sources](SOURCES.md) record what was checked on 2026-12-28. The BRC picker, archive labels and reference files were checked. **Every Galaxy action, output and timing below is proposed and unverified.**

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

## Before writing, test the handoff

Start on the shared Galaxy server with the [workflow and server checks](../../rnaseq-options.md). Can the workflow form resolve the linked processing workflow, show the exact STAR index `GCF_000001215.4` and accept eight existing pairs with metadata? Test BRC Custom Analysis through import on an authorized destination. Record the history, file types, pairing, identifiers and which reference files arrived. Reject mixed chromosome names. If BRC cannot deliver usable pairs, keep the BRC selection exercise and import the sixteen ENA URLs from [runs.tsv](runs.tsv) directly. If the STAR index is missing, provision it before testing. A FASTA in the history alone cannot fill that input.

Check counting and annotation first. The GTF lacks `gene_biotype`. Confirm that MtnA survives the annotation step and that missing biotypes leave the result columns intact. Time a warm run with all eight samples against the one-hour computing goal. Check keyboard access to the picker and the paired sheet. Record failures before drafting.

## 1. Choose the eight libraries

Everman and Macdonald compared control and copper exposure across 96 fly strains. Use four strains and adult female heads only. Each sample pools material from multiple flies. Each of these eight libraries was sequenced twice. Take just the run marked `_MO` for each library to keep the exercise small. The original analysis combined both runs. Selecting four strains from one pool keeps the files small and the study of MtnA exploratory. The full paper also models tissue, resistance class and sample pooling.

| Strain | Control     | Copper      |
| ------ | ----------- | ----------- |
| 22325  | SRR25242300 | SRR25242301 |
| 22318  | SRR25242302 | SRR25242303 |
| 22273  | SRR25242304 | SRR25242305 |
| 22255  | SRR25242306 | SRR25242307 |

In [BRC Analytics](https://brc-analytics.org/data/assemblies/GCF_000001215_4), open Custom Analysis, skip related tracks and enter the eight accessions under ENA. The picker showed eight paired runs. Match by accession because the display order differs from the table. Which identifier would expose a second run of the same material? Compare BioSample accessions. Send the selection to Galaxy and check for sixteen nonempty files.

## 2. Keep the two kinds of pairing separate

Import the linked RefSeq GTF as `gtf` if absent. Supply the draft IWC workflow from [sources](SOURCES.md) separately. Build its `sample_sheet:paired` with the run ID as identifier, R1 and R2 from that run, `Condition` set to `control` or `copper`, and `Batch_1` set to the strain prefixed with S, for example `S22325`. Leave unused columns out of the pasted table if possible. If the interface includes an integer Replicate column, fill it for every row with the strain’s ordinal (1–4) to avoid the [empty-cell failure](../../../docs/galaxy-findings.md). Only Batch_1 and Condition enter the model.

Why put a strain in a batch column? This workflow offers that column for a blocking factor. Strains may differ at baseline. Verify each code occurs twice, once per condition. Pairing a control file with a copper file would mix fragments from different libraries.

## 3. Compare within strains

Use `~ Batch_1 + Condition`, reference `control`, blank target and coefficient, the exact STAR index above and provisionally `stranded - reverse`. Enable featureCounts, disable extra QC and both FPKM options, leave adapters unset and keep thresholds 0.05 and 1. Check the exported sheet, MultiQC mapping, strand evidence and assigned counts across all eight samples. If strand evidence is absent, verify independently during exploration. Why check counts after seeing good mapping? A mismatched annotation can leave mapped reads unassigned.

## 4. Read the result

Find `MtnA` in the full annotated table. Compare the sign of its log2 fold change with normalized counts within each strain. Which condition is higher? The paper suggests copper. Report what this subset shows, including uncertainty and any exceptions. A missing row from the filtered list alone cannot settle the question. Four matched comparisons cannot establish a mechanism or a difference between tissues.

## Your turn

A colleague proposes adding SRR25242454 as a fifth control. Decide whether it belongs and save a short Galaxy history annotation with the shared BioSample, the number of independent strain comparisons and the observed direction for MtnA.

**Answer.** SRR25242454 and SRR25242300 share SAMN36404422. Keep the original eight rows and four comparisons. Check the direction against this invocation.

## Evidence to save

Check identifiers, mate order, checksums, sheet cells, invocation inputs, all eight count tables, mapping and assignment summaries, and the MtnA row and counts from the same invocation. Check the saved answer. Fail planted cases with a repeated BioSample, swapped mates, swapped strain blocks, omitted block, reversed contrast, incompatible index or a result copied from another history.
