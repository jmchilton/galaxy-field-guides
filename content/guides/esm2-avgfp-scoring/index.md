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

Can a protein language model such as ESM-2 rank brighter green fluorescent protein variants ahead of dimmer ones without task-specific fine-tuning? In this lesson, you will practice calculating a masked-token score and a Spearman rank correlation on a small synthetic table, then examine a saved ESM-2 650M scoring report alongside a BLOSUM62 baseline. The report evaluates published fluorescence measurements of *Aequorea victoria* green fluorescent protein (avGFP) from the [published avGFP assay](https://doi.org/10.1038/nature17995) and its [MaveDB score set](https://www.mavedb.org/score-sets/urn:mavedb:00000080-a-2).

Because this exercise uses a saved report, you can complete it with a text viewer and a calculator and need no Galaxy account. By the end, you will be able to verify that a benchmark run covered every intended site and substitution, and separate a technically complete run from strong biological rank agreement.

## 1. Score a masked position

ESM-2 reads a protein sequence as a list of tokens—the individual input symbols the model processes—with one token per amino acid residue framed by a beginning-of-sequence token (`BOS`) and an end-of-sequence token (`EOS`). At a masked position, the model outputs a raw score called a logit for every possible symbol before converting those scores into probabilities. The sequence and scores in this section are synthetic so you can verify the arithmetic by hand.

| Token index (starts at 0) | 0     | 1         | 2         | 3      | 4         | 5     |
| ------------------------- | ----- | --------- | --------- | ------ | --------- | ----- |
| Input                     | `BOS` | Residue 1 | Residue 2 | `MASK` | Residue 4 | `EOS` |

1. <a id="s1.1"></a>Find the token index for masked residue 3, and explain why subtracting 1 from the residue number gives the wrong index.

   > **Expected result:** The mask sits at token index 3 because the beginning-of-sequence token occupies index 0, shifting every residue's 0-based index up by one.

2. <a id="s1.2"></a>At the masked position, take a reference logit of `-0.5` and an alternate logit of `+0.5`, then subtract the reference value from the alternate value.

   > **Expected result:** The substitution score is `+1`. Because the alternate and reference amino acids are evaluated at the same masked position, their log probabilities share the same normalization constant, which cancels out when you subtract the two logits.

## 2. Rank a small table

To compare model scores against measured fluorescence without assuming a linear relationship, benchmarks use Spearman rank correlation—the Pearson correlation calculated on ranked values rather than raw numbers. Assign rank 1 to the smallest value in each column, and when two or more rows share the same value, give each tied row the average of the ranks they span.

| Synthetic row | Masked score | Fluorescence |
| ------------- | -----------: | -----------: |
| A             |            1 |            2 |
| B             |           -1 |            1 |
| C             |            1 |            3 |
| D             |            3 |            4 |

1. <a id="s2.1"></a>Rank the masked score and fluorescence columns separately, writing both rank lists in the original row order from A through D.

> **Question:** What are the two rank lists, and will their Spearman correlation be positive or reach `1`?
>
> <details>
> <summary>Solution</summary>
>
> The masked score ranks are `2.5, 1, 2.5, 4` because rows A and C tie across ranks 2 and 3, while the fluorescence ranks are `2, 1, 3, 4`. Although both columns rise in nearly the same order, the tie between rows A and C prevents a perfect monotonic match, so the correlation is strongly positive (about `+0.949`) without reaching `1`. You can check the calculation with Python's standard library:
>
> ```python
> from statistics import correlation
>
> print(correlation([2.5, 1, 2.5, 4], [2, 1, 3, 4]))
> ```
>
> </details>

## 3. Check the saved run

The saved report evaluates NVIDIA's BioNeMo ESM-2 650M model (`esm2/650m:2.0`, using BioNeMo 2.7.1 and its bundled tokenizer) against published single-substitution fluorescence measurements from MaveDB (`urn:mavedb:00000080-a-2`), anchored to the exact avGFP reference construct in that record. Residue positions were partitioned into a fixed held-out set before scoring, keeping only single substitutions that had usable fluorescence values and matched the reference residue, with higher assay scores indicating brighter fluorescence. Before interpreting any correlation, check that the run covered every planned site and matched every intended measurement.

1. <a id="s3.1"></a>Open the [saved scoring report](files/esm2-heldout-result.json) in a text viewer. Under `aggregate`, compare `planned_site_count` with `validated_site_count`, compare `planned_measurements` with `measured_accessions`, and find the `score_set` and `accession_sha256` fields.

   > **Expected result:** The counts agree at 48 sites and 215 measured substitutions for `urn:mavedb:00000080-a-2`. The `accession_sha256` checksum pins the exact identity of the held-out variant set, although because the file stores aggregate summary fields rather than per-variant predictions, you cannot reconstruct individual rows from it.

2. <a id="s3.2"></a>Under `aggregate`, compare the `input_ids` and `token_logits` shapes, find `tokenizer_channels`, and explain how 48 masked inputs produced 215 substitution scores.

   > **Expected result:** Each input had shape `[1, 1024]` (batch × token) and each output had shape `[1024, 1, 128]` (token × batch × channel), where the first 33 channels belong to the tokenizer and the remaining 95 are padding. Because each masked reference sequence returns logits for every amino acid at that site in a single forward pass, matching each site's output by its returned token IDs supplied scores for all 215 measured substitutions across the 48 sites.

## 4. Compare with BLOSUM62

A simple baseline helps put a model's rank correlation in context. BLOSUM62 (here the Blocks 5.0 matrix from Biopython 1.85) scores pairs of amino acids based on evolutionary conservation, so each substitution receives the matrix entry for its reference and alternate residues, with higher values ranked higher. The report evaluates this BLOSUM62 baseline on the exact same 215 measurements as ESM-2 and breaks ties using average ranks for both methods.

1. <a id="s4.1"></a>Under `aggregate.spearman`, find the correlations for `esm2_masked_marginal` and `blosum62`, subtract BLOSUM62 from ESM-2, and compare the tie counts in `ties.esm2_masked_marginal.tied_rows`, `baseline.tied_rows`, and `ties.fluorescence.tied_rows`.

   > **Expected result:** ESM-2 had a Spearman correlation of `-0.00347`, BLOSUM62 had `+0.23661`, and the ESM-2 minus BLOSUM62 difference was `-0.24009`. The report counted 16 tied rows for ESM-2, all 215 rows tied across 7 distinct scores for BLOSUM62, and 0 tied rows for measured fluorescence.

## What you can and can't conclude

You can conclude:

- **Complete benchmark coverage:** The run scored all 48 planned masked sites and matched all 215 intended single-substitution measurements in `urn:mavedb:00000080-a-2` without missing rows.
- **Near-zero ESM-2 rank agreement on this set:** Across those 215 variants, masked-marginal ESM-2 650M scores showed almost no rank correlation with measured fluorescence (`-0.00347`), even though the scoring pass completed cleanly.
- **Higher observed correlation for BLOSUM62 here:** On the exact same 215 rows and under the same average-rank tie rule, BLOSUM62 achieved a higher Spearman correlation (`+0.23661`, a difference of `-0.24009`) despite tying all 215 rows into 7 distinct scores.

You can't conclude:

- **Statistical significance or confidence bounds:** Because the report provides point estimates without confidence intervals or resampling tests, you cannot tell how sensitive the `-0.24009` difference is to the specific 48 sites in this split.
- **Whether ESM-2 saw avGFP during pretraining:** Model pretraining exposure to avGFP or close homologs is unknown from this report, so you cannot separate generalization from memorization.
- **General performance on other proteins or assays:** These numbers describe one avGFP construct, one fluorescence assay, and one held-out split of 48 sites, so predicting how ESM-2 650M will rank variants for another protein or phenotype requires a separate benchmark on that target.

## Use your own data

When you evaluate a protein language model against a different deep mutational scanning dataset, confirm these details before comparing rank correlations:

- **Reference sequence alignment:** Check that every variant's reference amino acid matches the exact construct sequence used in the assay—rather than a canonical UniProt sequence—and account for `BOS` and `EOS` tokens when mapping residue numbers to token indices.
- **Measurement direction:** Confirm whether higher assay values represent higher or lower biological activity so you know whether a positive or negative correlation indicates agreement.
- **Held-out split:** Fix the evaluation sites or variants before inspecting model scores so the comparison tests a defined cohort rather than cherry-picked rows.
- **Matched row keys:** Join the model scores, baseline scores, and assay measurements on exact variant identifiers, and verify that planned and validated counts agree across every method you compare.
- **Consistent tie handling:** Apply the same ranking rule—such as ascending average ranks for ties—across every model and baseline, especially when a discrete substitution matrix like BLOSUM62 produces many tied values.
- **When to stop:** Stop and investigate before reporting any correlation if planned and measured counts disagree, reference residues fail to match the construct, or methods are scored on different subsets of rows.

> **Your turn:** In two sentences, explain how this run could pass all of its technical checks while ESM-2 scores show almost no agreement with measured fluorescence, citing the site and measurement counts along with both Spearman correlations.
>
> <details>
> <summary>Check your answer</summary>
>
> The run validated all 48 masked sites and matched every one of the 215 measured substitutions to a score without missing rows. On those same 215 variants, however, Spearman correlation was about `-0.0035` for ESM-2 compared with `+0.237` for BLOSUM62, showing that a technically complete scoring pass does not guarantee useful biological ranking on this assay.
>
> </details>
