---
title: Read a paired BRCA1 scoring report from Evo2
tease: Match fabricated variant and reference scores, calculate AUROC by hand, and interpret a saved Galaxy report for two Evo2 checkpoints on 84 measured BRCA1 variants.
date: 2026-12-29
draft: true
guide_id: brca1-evo2-scoring
guide_type: tutorial
uses_saved_results: true
topic: sequence-analysis
tags: [machine-learning, genomics, variant-scoring]
level: Advanced
time_estimation: 20M
questions:
  - How do I pair a variant score with its reference score?
  - What can one small AUROC comparison tell me about the two checkpoints?
objectives:
  - Trace the two checkpoint inputs to one paired Galaxy workflow.
  - Explain how paired reference and alternate scores rank loss of function.
  - Interpret the signed AUROC difference and state what the 84-variant check establishes.
key_points:
  - Compare the same alleles under the same prediction settings for both checkpoints.
  - Use reference minus alternate mean log probability for loss-of-function ranking.
  - Read the balanced retrospective sample as a check of the pipeline.
requirements:
  - type: none
    title: This page, a place to write, and a calculator if you want one
follow_up_training: []
edam_ontology: [topic_0091]
contributions: {}
maintainers: []
---

When you compare two sequence models on variant effects, how do you verify that each variant is paired with its matching reference score and ranked in the right direction? In [Findlay et al. (2018)](https://doi.org/10.1038/s41586-018-0461-z), researchers measured BRCA1 variant function in human HAP1 cells. In this guide, you will practice pairing alternate and reference scores and computing a ranking metric by hand, then interpret a saved Galaxy comparison of two Evo2 checkpoints across 84 variants from that study.

You can complete the entire exercise with a pencil and calculator, without running Evo2 or uploading data to Galaxy, because the practice tables below use fabricated values. The optional [saved aggregate JSON](files/LIVE-QUALIFIED-AGGREGATE.json) holds the summary counts and AUROC values from the paired Galaxy run, leaving out individual variant scores and sequences.

## 1. Match each allele to its reference

Following [NVIDIA's BRCA1 benchmark](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/zeroshot_brca1/), Evo2 assigns a log probability to every base (token) in a sequence window, and the scoring workflow averages those values across the window so that a higher mean indicates a sequence the model finds less surprising. Each alternate allele window is paired with a matching reference window of the same length at the same genomic location.

A **checkpoint** is a saved set of model weights. Here, the workflow compares two checkpoints from the [Evo2 fine-tuning guide](/guides/evo2-finetuning/)—the starting model (`Evo2 1B NeMo2 checkpoint`) and the fine-tuned model (`Fine-tuned Evo2 checkpoint`)—while holding the assay rows, genome assembly, and window settings identical so that the checkpoint is the only intended difference between the two branches.

On real genomic records, an alternate allele is identified by its assembly, contig, one-based position, reference base (REF), and alternate base (ALT), whereas its matching reference key omits ALT. Always join alternate and reference scores within each checkpoint separately so that you never subtract scores produced by different models. In the practice tables below, short labels (`R1` to `R3`) stand in for those genomic reference keys.

1. <a id="s1.1"></a>Match each allele across the second and third tables, noting that the rows appear in different orders. Then use each allele's reference key to look up its starting and tuned reference means in the first table, and write them beside the alternate means.

   | Fabricated reference key | Starting mean | Tuned mean |
   | --- | ---: | ---: |
   | R1 | -1.20 | -1.15 |
   | R2 | -1.35 | -1.30 |
   | R3 | -1.10 | -1.05 |

   | Fabricated allele | Reference key | Assay class |
   | --- | --- | --- |
   | D | R3 | INT |
   | C | R2 | LOF |
   | A | R1 | LOF |
   | B | R1 | FUNC |

   | Fabricated allele | Starting alternate mean | Tuned alternate mean |
   | --- | ---: | ---: |
   | A | -1.50 | -1.40 |
   | B | -1.25 | -1.20 |
   | C | -1.55 | -1.40 |
   | D | -1.30 | -1.20 |

2. <a id="s1.2"></a>For each allele and checkpoint, calculate the score change as alternate mean minus reference mean, then reverse the sign (reference mean minus alternate mean) to get the loss-of-function rank score so that a larger drop ranks higher.

   > **Expected result:** You have a change and a rank score for each of four alleles under each of two checkpoints.

> **Question:** Which two alleles share a reference score within each checkpoint, and what are the eight rank scores?
>
> <details>
> <summary>Solution</summary>
>
> Alleles A and B share reference key `R1`. For allele A, the starting change is `-1.50 - (-1.20) = -0.30`, whereas the tuned change uses the tuned reference mean and equals `-1.40 - (-1.15) = -0.25`, giving rank scores of `+0.30` and `+0.25`.
>
> | Allele | Starting change | Starting rank score | Tuned change | Tuned rank score |
> | --- | ---: | ---: | ---: | ---: |
> | A | -0.30 | +0.30 | -0.25 | +0.25 |
> | B | -0.05 | +0.05 | -0.05 | +0.05 |
> | C | -0.20 | +0.20 | -0.10 | +0.10 |
> | D | -0.20 | +0.20 | -0.15 | +0.15 |
>
> </details>

> **Likely mistake:** Equal row counts between branches can hide a duplicate allele or a missing join.
>
> **Recovery:** Match the exact allele identities and original assay labels across both branches, and verify that every allele has one alternate score paired with its matching reference score in each checkpoint before comparing AUROCs.

## 2. Calculate AUROC on the fabricated sample

In this evaluation, `LOF` (loss-of-function) is the positive assay class, while the intermediate (`INT`) and functional (`FUNC`) classes are pooled as negative. The area under the receiver operating characteristic curve (AUROC) equals the fraction of positive-negative pairs in which the positive variant scores higher than the negative one, with ties receiving half credit.

1. <a id="s2.1"></a>For each checkpoint, compare the two positive alleles (`A` and `C`) against the two negative alleles (`B` and `D`), awarding `1` point for a positive win, `0.5` for a tie, and `0` for a loss.
2. <a id="s2.2"></a>Divide each checkpoint's total by `4` (the number of positive-negative pairs), then subtract the starting AUROC from the tuned AUROC to get the signed difference.

> **Question:** Which pair received half credit, and which checkpoint ranked the fabricated positive variants higher overall?
>
> <details>
> <summary>Solution</summary>
>
> | Positive against negative | Starting credit | Tuned credit |
> | --- | ---: | ---: |
> | A against B | 1 | 1 |
> | A against D | 1 | 1 |
> | C against B | 1 | 1 |
> | C against D | 0.5 | 0 |
>
> Alleles C and D tie at `+0.20` under the starting checkpoint, giving a starting AUROC of `3.5 / 4 = 0.875`, whereas the tuned checkpoint scores `3 / 4 = 0.750` because D outranks C. The signed difference (tuned minus starting) is `-0.125`, so the starting checkpoint ranks the positive variants higher in this practice example.
>
> </details>

## 3. Interpret the measured report

The saved Galaxy report evaluates a balanced subset of 84 measured BRCA1 variants drawn from the full 3,893-variant Findlay panel. Compare the summary fields below with the inputs you needed for the practice calculation.

| Saved report field | Observed value |
| --- | ---: |
| Joined allele rows | 84 |
| Distinct reference windows | 79 |
| LOF positive | 42 |
| FUNC and INT negative | 42 |
| Starting checkpoint scores, AUROC | 0.7760770975056689 |
| Tuned checkpoint scores, AUROC | 0.768140589569161 |

1. <a id="s3.1"></a>Calculate how many positive-negative pairs enter each AUROC from the two class counts, and explain why that number differs from the 79 distinct reference windows.
2. <a id="s3.2"></a>Subtract the starting AUROC from the tuned AUROC using the table values, round the result to six decimal places, check it against `tuned_minus_starting_auroc` in the [saved aggregate](files/LIVE-QUALIFIED-AGGREGATE.json), and note which checkpoint ranks higher on this sample.

> **Question:** Should a colleague describe a run on the full 3,893-variant panel as an independent replication of this 84-variant comparison?
>
> <details>
> <summary>Solution</summary>
>
> Each AUROC summarizes `42 * 42 = 1,764` positive-negative pairs per checkpoint. Because multiple alternate alleles can share one of the 79 reference windows—and every single allele appears in 42 separate pairwise comparisons—the pair count neither matches the number of reference windows nor represents 1,764 independent observations.
>
> The signed AUROC difference (`0.768140589569161 - 0.7760770975056689`) rounds to `-0.007937`, matching `tuned_minus_starting_auroc` in the saved aggregate and showing that the starting checkpoint ranked the positive variants higher on these 84 variants (`0.7761` vs. `0.7681`). Running the workflow on the full 3,893-variant panel would not be an independent replication because that panel already contains these 84 variants.
>
> </details>

## 4. Trace the checkpoint roles

A paired comparison only holds if both branches run the same scoring tool on the same variant table and reference genome, changing nothing except the checkpoint. In the paired Galaxy workflow, both checkpoints pass through the same scoring tool (`evo2_brca1_smoke_predict`) in two separate prediction jobs, producing `Starting checkpoint scores` and `Tuned checkpoint scores`. A third job runs the report tool (`evo2_brca1_smoke_report`) to join those two score tables into one `Paired BRCA1 smoke report`, which is why the [saved aggregate JSON](files/LIVE-QUALIFIED-AGGREGATE.json) records three completed jobs (`jobs_ok: 3`) for a single workflow invocation.

| Workflow input | Role in the workflow |
| --- | --- |
| BRCA1 workbook | Measured variant table from Findlay et al. ([Workbook source](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/41586_2018_461_MOESM3_ESM.xlsx)) |
| GRCh37.p13 chromosome 17 | Forward genome reference `NC_000017.10` used to extract each sequence window ([Reference source](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/GRCh37.p13_chr17.fna.gz)) |
| Starting reader checkpoint | Base Evo2 1B checkpoint before fine-tuning in the [Evo2 fine-tuning guide](/guides/evo2-finetuning/) |
| Tuned reader checkpoint | Fine-tuned Evo2 checkpoint produced after two training steps on yeast S288C sequences in that same exercise |

This guide works from the saved aggregate report rather than a live Galaxy server because the scoring tools require a GPU-enabled Galaxy instance where they are installed.

1. <a id="s4.1"></a>Map the two checkpoint rows in the table to their score outputs (`Starting checkpoint scores` and `Tuned checkpoint scores`), then name the combined output report that joins both branches.

## What you can and can't conclude

**You can conclude:**

- **Both checkpoints ran through the same scoring pipeline on identical variants.** Two prediction jobs and one report job joined all 84 alleles (79 distinct reference windows) with finite scores across both branches, producing a starting AUROC of `0.7761` and a tuned AUROC of `0.7681`.
- **On this balanced 84-variant sample, the starting checkpoint ranked `LOF` variants higher than the fine-tuned checkpoint.** The signed difference (tuned minus starting) is `-0.007937`, so the two-step yeast fine-tuning run did not improve BRCA1 variant ranking on this check.

**You can't conclude:**

- **How common loss-of-function variants are in the full dataset.** Because the sample deliberately balances 42 `LOF` alleles against 42 `FUNC` and `INT` alleles, that 50/50 split reflects the sampling design rather than the true class frequency in the 3,893-variant panel.
- **That running the full 3,893-variant panel would independently replicate this result.** Because these 84 variants come from the 3,893-variant panel, scoring the full panel reuses the same variants rather than testing on an independent cohort.
- **Whether the `-0.007937` difference is statistically meaningful.** A single point estimate on 84 variants carries no confidence interval or uncertainty measure, and shared or overlapping sequence windows mean the 1,764 pairwise comparisons are not independent observations.
- **Clinical pathogenicity for any individual variant.** These scores reflect functional assay classes measured in HAP1 cells, whereas clinical variant classification requires separate clinical, genetic, and population evidence.

## Use your own data

Before comparing other checkpoints or functional assays in your own work, check these four points:

- **Lock the evaluation design before looking at scores.** Decide in advance which assay classes are positive and negative, which genome assembly and variant coordinates define each allele, which two checkpoints you are comparing, what window length you will score, and which direction ranks higher.
- **Verify every input and checkpoint role.** Confirm the exact reference genome version and check that each branch points to its intended model archive so starting and tuned outputs cannot be swapped.
- **Keep evaluation data separate from model selection.** Use a held-out cohort that was not used for training, tuning, or checkpoint selection when you want an independent comparison.
- **Account for shared loci when estimating uncertainty.** Stop before treating pairwise AUROC comparisons as independent observations whenever multiple alleles share a reference window or sit in overlapping sequence windows.

> **Your turn:** Suppose the tuned branch returns four finite rows for alleles A, B, C, and a duplicate copy of B, while the starting branch returns one row each for A, B, C, and D. Decide whether to report a paired AUROC, and write one sentence summarizing the direction and scope of the measured 84-variant BRCA1 result.
>
> <details>
> <summary>Check your answer</summary>
>
> Stop before reporting a paired AUROC because the tuned branch is missing allele D and contains two copies of B, showing that matching row counts do not guarantee matching allele identities. On the balanced 84-variant BRCA1 sample, the paired pipeline produced a tuned-minus-starting AUROC difference of about `-0.00794`, indicating that the starting checkpoint ranked `LOF` variants higher on this sample without establishing full-panel performance or clinical significance.
>
> </details>
