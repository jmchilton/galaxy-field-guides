---
title: Check ESM-2 scores against measured avGFP fluorescence
tease: Calculate a masked-token score on a toy example, then compare the saved ESM-2 and BLOSUM62 rankings with published fluorescence measurements.
date: 2026-12-30
draft: true
guide_id: esm2-avgfp-scoring
guide_type: tutorial
uses_saved_results: true
topic: sequence-analysis
tags: [machine-learning, proteins, variant-scoring]
level: Intermediate
time_estimation: 20M
questions:
  - How does a single masked position give a substitution score?
  - How well did those scores rank the measured fluorescence in this benchmark?
objectives:
  - Locate a masked token and calculate an alternate-minus-reference score.
  - Check that the saved report covers the frozen set of measured variants.
  - Interpret Spearman correlation and ties in the comparison with BLOSUM62.
key_points:
  - One masked model input can supply scores for several measured substitutions at the same site.
  - Both rankings must use the same measured rows and handle ties consistently.
  - Complete scoring and agreement with measurements are separate questions.
requirements: []
follow_up_training: []
edam_ontology: [topic_0091]
contributions: {}
maintainers: []
---

Does an ESM-2 score rank brighter green fluorescent protein variants higher? You’ll first calculate a score with made-up numbers, then check a saved report from one standalone run of ESM-2 650M. The run used published measurements of _Aequorea victoria_ green fluorescent protein (avGFP). You can complete the exercise with a text viewer and a calculator. A Galaxy workflow and interface for this lesson are still unverified. [Published avGFP assay](https://doi.org/10.1038/nature17995) · [MaveDB score set](https://www.mavedb.org/score-sets/urn:mavedb:00000080-a-2)

## 1. Score a masked position

A token is a model input symbol. The example below has one token per residue, a beginning-of-sequence token (`BOS`), and an end-of-sequence token (`EOS`). A logit is a model score before probabilities are calculated. All values in this section are fabricated.

| Token index (starts at 0) | 0     | 1         | 2         | 3      | 4         | 5     |
| ------------------------- | ----- | --------- | --------- | ------ | --------- | ----- |
| Input                     | `BOS` | Residue 1 | Residue 2 | `MASK` | Residue 4 | `EOS` |

1. <a id="s1.1"></a>Find the token index for masked residue 3. Explain why subtracting one from the residue number would give the wrong index here.

   > **Expected result:** The mask is at token index 3. The beginning-of-sequence token occupies index 0.

2. <a id="s1.2"></a>At the mask, use the reference logit `−0.5` and alternate logit `+0.5`. Subtract the reference value from the alternate value.

   > **Expected result:** The score is `+1`. The alternate and reference use the same mask, so their log probabilities subtract to the same difference as their logits. The shared normalization cancels.

## 2. Rank a small table

Spearman correlation is the Pearson correlation of two columns of ranks. Give the smallest value rank 1. Tied values get the average of the ranks they occupy.

| Made-up row | Masked score | Fluorescence |
| ----------- | -----------: | -----------: |
| A           |            1 |            2 |
| B           |           −1 |            1 |
| C           |            1 |            3 |
| D           |            3 |            4 |

1. <a id="s2.1"></a>Rank each column separately. Write both rank lists in the original row order, A through D. Predict whether the correlation is positive and whether it reaches 1.

<details>
<summary>Check your answer</summary>

The score ranks are `2.5, 1, 2.5, 4`. Rows A and C share ranks 2 and 3. The fluorescence ranks are `2, 1, 3, 4`. The correlation is about `+0.949`. You can check it using Python’s standard library:

```python
from statistics import correlation

print(correlation([2.5, 1, 2.5, 4], [2, 1, 3, 4]))
```

</details>

## 3. Check the saved run

The held-out set was fixed by position before model scoring. The comparison uses published single substitutions with usable fluorescence measurements and a matching reference residue. Higher assay scores mean brighter fluorescence.

1. <a id="s3.1"></a>Open the [saved standalone report](files/esm2-heldout-result.json) in a text viewer. Under `aggregate`, compare `planned_site_count` with `validated_site_count`, and `planned_measurements` with `measured_accessions`. Find the exact score-set identifier and the `accession_sha256` field.

   > **Expected result:** The counts agree at 48 sites and 215 measured substitutions for `urn:mavedb:00000080-a-2`. The accession checksum records the identity of the frozen set. The report contains aggregate evidence, so it cannot be used to reconstruct the individual rows.

2. <a id="s3.2"></a>Compare the `input_ids` and `token_logits` shapes, then find `tokenizer_channels`. Explain how 48 checked mask inputs supplied 215 scores.

   > **Expected result:** Each input had shape `[1, 1024]` (batch × token) and each output had shape `[1024, 1, 128]` (token × batch × channel). The first 33 channels belonged to the tokenizer. The remaining 95 were padding. The checker matched each shard to its site by the returned token IDs. One masked reference input supplied a score for each measured alternate at that site.

## 4. Compare with BLOSUM62

BLOSUM62 assigns scores to pairs of amino acids. Here, its reference–alternate entry ranks each measured substitution, with higher entries ranked higher. The report carries the previously calculated BLOSUM62 baseline for the same 215 measurements as ESM-2. Both methods use average ranks for ties.

1. <a id="s4.1"></a>Find both correlations under `aggregate.spearman`. Subtract BLOSUM62 from ESM-2. Compare `ties.esm2_masked_marginal.tied_rows`, `baseline.tied_rows`, and `ties.fluorescence.tied_rows`.

   > **Expected result:** ESM-2 had Spearman `−0.00347`, BLOSUM62 had `+0.23661`, and the difference was `−0.24009`. The report counted 16 tied ESM-2 rows, 215 tied BLOSUM62 rows across seven distinct scores, and zero tied fluorescence rows.

## Recorded standalone setup

The checked run used `esm2/650m:2.0` (the `esm2_650M_nemo2.tar.gz` archive), the versioned BioNeMo 2.7.1 image, and its bundled tokenizer. The report records the archive and image digests, assay export and reference digests, the frozen split and accession digests, and the BLOSUM62 revision. The exact measured construct comes from the pinned MaveDB metadata. Use that reference if checking the same cohort.

The standalone run requested token IDs and logits in per-batch shards at micro-batch 1 with BF16 mixed precision, on one NVIDIA L40S. The warm run took about 54 seconds including staging and checks. The report was retained after the staged archive and per-row outputs were cleared. A full rerun requires the project-held launcher bundle alongside the pinned scoring adapter. The readiness record identifies the input files and how to verify the frozen position split. The reader exercise uses the saved result and requires no runtime setup. [Pinned checkpoint files](https://api.ngc.nvidia.com/v2/models/nvidia/clara/esm2nv650m/versions/2.0/files) · [Pinned BioNeMo inference example](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-esm2/examples/inference.ipynb) · [Pinned scoring adapter](https://github.com/jmchilton/galaxy-field-guides/blob/11fcfb86b9b4b723bd459404f3ea19381b335bbd/planning/model-tuning/esm2_avgfp.py) · [Input and cohort verification](https://github.com/jmchilton/galaxy-field-guides/blob/171d5ddc41972fd882a5cbd7914cb62b17231e3a/planning/model-tuning/esm2-readiness.md)

## What you can and can't conclude

The inference check covered the intended 48 sites and joined all 215 intended measurements. Agreement with fluorescence was near zero for ESM-2 on this fixed set. BLOSUM62 had the higher observed correlation despite its many ties. The report contains no uncertainty interval. Whether ESM-2 saw avGFP in pretraining is unknown. The difference describes this construct, assay and held-out set. Applying the result to another protein or assay would require its own comparison.

## Use your own data

Apply the report checklist to an existing measured benchmark by identifying its exact reference, measurement direction, held-out membership, row keys and tie rule before comparing rankings. For this exercise, keep the avGFP report and its frozen cohort fixed.

> **Your turn:** In two sentences, explain how the run could pass its technical checks while its scores show almost no agreement with measured fluorescence. Cite the counts and both correlations.
> <details>
> <summary>Check your answer</summary>
>
> The checks found the intended 48 masks and matched every one of the 215 measured rows to a score. On those same rows, Spearman was about −0.0035 for ESM-2 and +0.237 for BLOSUM62, so completing the scoring produced little rank agreement for ESM-2 in this assay.
>
> </details>
