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

How do you check that a score comparison joins the right variants and points in the right direction? Findlay and colleagues measured BRCA1 function in human HAP1 cells. You’ll practice pairing sequence scores and calculating a ranking, then interpret the summary of a Galaxy comparison on 84 variants from that study. [Findlay et al., 2018](https://doi.org/10.1038/s41586-018-0461-z)

Work through the tables on this page with a pencil or a calculator. The practice values are fabricated. You can complete the lesson without a prior Evo2 run or a Galaxy upload. The optional [sanitized aggregate JSON](files/LIVE-QUALIFIED-AGGREGATE.json) contains summary counts, AUROCs and run details from one unpublished Galaxy API run. Per-variant scores and sequences stay private.

## 1. Match each allele to its reference

Evo2 gives a log probability to each observed sequence token. Here, a token represents one base. The workflow averages the log probabilities across each sequence window. A higher mean says the model finds that sequence less surprising. Every alternate window in this method has a matching reference window of the same length at the same location. [NVIDIA’s BRCA1 benchmark](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/zeroshot_brca1/)

A **checkpoint** is a saved model state. The starting checkpoint here appears as `Evo2 1B NeMo2 checkpoint` in the earlier lesson. The tuned checkpoint appears as `Fine-tuned Evo2 checkpoint`. The predictors use the same assay rows, genome assembly and window settings. The checkpoint is the intended difference between branches. [Evo2 fine-tuning guide](/guides/evo2-finetuning/)

For real records, use assembly, contig, one-based position, REF and ALT to identify an alternate allele. REF and ALT name the reference and alternate bases. For a reference key, omit ALT. Join separately within each checkpoint so you never subtract scores from two different models. The fabricated reference keys below stand in for those genomic identities.

1. <a id="s1.1"></a>Use the allele label to match the last two tables. Use each allele’s reference key to find its row in the first table. Copy the starting and tuned reference means next to their corresponding alternate means. The rows are in different orders.

   | Fabricated reference key | Starting mean | Tuned mean |
   | --- | ---: | ---: |
   | R1 | −1.20 | −1.15 |
   | R2 | −1.35 | −1.30 |
   | R3 | −1.10 | −1.05 |

   | Fabricated allele | Reference key | Assay class |
   | --- | --- | --- |
   | D | R3 | INT |
   | C | R2 | LOF |
   | A | R1 | LOF |
   | B | R1 | FUNC |

   | Fabricated allele | Starting alternate mean | Tuned alternate mean |
   | --- | ---: | ---: |
   | A | −1.50 | −1.40 |
   | B | −1.25 | −1.20 |
   | C | −1.55 | −1.40 |
   | D | −1.30 | −1.20 |

2. <a id="s1.2"></a>For each allele and checkpoint, calculate the change as alternate mean minus reference mean. To rank loss of function, reverse its sign. The rank score is reference mean minus alternate mean. A larger drop gives a higher rank score.

   > **Expected result:** You have a change and a rank score for each of four alleles under each of two checkpoints.

> **Question:** Which two alleles share a reference score within each checkpoint? What are the eight rank scores?
>
> <details>
> <summary>Solution</summary>
>
> A and B share R1. For A, the starting change is −1.50 − (−1.20) = −0.30. The tuned change uses the tuned reference mean, so it is −1.40 − (−1.15) = −0.25. The rank scores are +0.30 and +0.25.
>
> | Allele | Starting change | Starting rank score | Tuned change | Tuned rank score |
> | --- | ---: | ---: | ---: | ---: |
> | A | −0.30 | +0.30 | −0.25 | +0.25 |
> | B | −0.05 | +0.05 | −0.05 | +0.05 |
> | C | −0.20 | +0.20 | −0.10 | +0.10 |
> | D | −0.20 | +0.20 | −0.15 | +0.15 |
>
> </details>

> **Likely mistake:** Equal row counts can hide a duplicate allele or a missing join.
>
> **Recovery:** Match the exact allele identities and original labels between branches. Check that each allele has one alternate score and the expected reference score in each checkpoint before comparing AUROCs.

## 2. Calculate AUROC on the fabricated sample

For this comparison, `LOF` is the positive loss-of-function assay class. Pool the intermediate `INT` and functional `FUNC` classes as negative. AUROC is the fraction of positive–negative pairs in which the positive item ranks higher, giving a tie half credit.

1. <a id="s2.1"></a>For each checkpoint, compare A with B and D, then compare C with B and D. Give each positive win 1 point, each tie 0.5 and each loss 0.
2. <a id="s2.2"></a>Divide each total by four, the number of pairs. Subtract starting AUROC from tuned AUROC and write the signed change.

> **Question:** Where did you give half credit, and which checkpoint ranked the fabricated positives higher overall?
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
> C and D tie under the starting checkpoint. Starting AUROC is 3.5 ÷ 4 = 0.875. Tuned AUROC is 3 ÷ 4 = 0.750. Tuned minus starting is −0.125, so starting ranks the positives higher in this practice example.
>
> </details>

## 3. Interpret the measured report

The operator selected 84 previously measured alleles from a panel of 3,893. Compare the report dimensions with what you needed for the practice calculation.

| Saved report field | Observed value |
| --- | ---: |
| Joined allele rows | 84 |
| Distinct reference windows | 79 |
| LOF positive | 42 |
| FUNC and INT negative | 42 |
| Starting checkpoint scores, AUROC | 0.7760770975056689 |
| Tuned checkpoint scores, AUROC | 0.768140589569161 |

1. <a id="s3.1"></a>Work out how many positive–negative comparisons enter one AUROC from the two class counts. Explain why those comparisons are not the number of distinct reference windows.
2. <a id="s3.2"></a>Compute tuned minus starting with the values in the table. Round the result to six decimal places and compare it with `tuned_minus_starting_auroc` in the [saved aggregate](files/LIVE-QUALIFIED-AGGREGATE.json). Write which checkpoint ranks higher on this sample.

> **Question:** Should a colleague describe a run on the full 3,893-variant panel as an independent replication? Use what you know about which variants went into the smoke sample.
>
> <details>
> <summary>Solution</summary>
>
> There are 42 × 42 = 1,764 positive–negative comparisons per checkpoint. Some alternate alleles share a reference window. Comparisons can also reuse the same allele. That makes the pair count different from the count of reference windows and unsuitable as a count of independent observations.
>
> The signed AUROC difference rounds to −0.007937. The starting archive ranked the positive labels higher on this sample. Repeating the comparison on the full panel would reuse the 84 pilot alleles, so it would not be an independent replication.
>
> </details>

## 4. Trace the checkpoint roles

This result comes from one unpublished, isolated Galaxy `26.2.rc1` API invocation with cached jobs disabled. The draft workflow `[Draft] Evo2 paired BRCA1 retrospective smoke` was release `0.2`, imported version `0`. Both predictors used `evo2_brca1_smoke_predict` at `2.7.1+galaxy1`. Their outputs `Starting checkpoint scores` and `Tuned checkpoint scores` fed `Paired BRCA1 smoke report` through `evo2_brca1_smoke_report` at the same version. Two prediction jobs and one CPU report job succeeded. The predictor configuration recorded FP8 mixer projections and BF16 mixed precision on an NVIDIA L40S.

| Workflow input | Verified role and provenance |
| --- | --- |
| BRCA1 workbook | The pinned Findlay workbook. [Workbook source](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/41586_2018_461_MOESM3_ESM.xlsx) |
| GRCh37.p13 chromosome 17 | Forward reference `NC_000017.10`, original gzip bytes. [Reference source](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/GRCh37.p13_chr17.fna.gz) |
| Starting reader checkpoint | Converted Arc Evo2 1B archive used by the earlier S288C training job. SHA-256 `b038bbf6120afcc6afd93bb1651ef051459c6fb4424a804e2e93edd414baac89` |
| Tuned reader checkpoint | Output of the same S288C job after two capped steps. SHA-256 `5667c16cce596a1ad2156a922eb34a3c08a99ea4c9da82ce32a8f872db37d2fd` |

The starting model revision was `7217626d9f843e1830a5de1f5209c046570b6856`. The corrected probe receipt reports that the probe applied the tuned model state and records the staged archive’s SHA-256. The operator separately hashed the tuned archive and matched that digest to the receipt. The BRCA1 run evaluated the two existing archives. The operator's independent grader qualified that API export. Tool availability on a reader server, browser import and report display, keyboard access, and a reader-ready saved-state grader still need verification. [Earlier Evo2 checkpoint exercise](/guides/evo2-finetuning/)

1. <a id="s4.1"></a>Trace the two archive rows from the table to the output names in the operator record. Write each checkpoint role beside its own score output, then name the report that uses both outputs.

## What you can and can't conclude

The two checkpoints were scored on the same balanced retrospective sample. Independent checks confirmed the input roles, finite score joins and signed AUROC for that sample. The balanced classes make the pipeline check easy to inspect. The sample proportion does not estimate how common LOF is in the full panel.

The 3,893-variant panel contains the smoke sample. A run on the full panel would describe ranking within that retrospective panel. It could not serve as independent replication. The small observed difference here gives no uncertainty estimate. Shared or overlapping windows matter when designing a separate evaluation. These scores concern measured assay labels. Clinical classification requires different evidence.

## Use your own data

Plan a separate evaluation before comparing other assays or checkpoints. Freeze the assay classes and positive label, assembly and variant identities, checkpoint pair, windowing, and ranking direction before viewing scores. Verify every dated reference and each archive role, and keep the evaluation data out of model selection. For an independent comparison, use a separate held-out cohort and account for shared loci or overlapping windows when estimating uncertainty.

> **Your turn:** The tuned branch has four finite rows for A, B, C and a second copy of B. The starting branch has one row each for A, B, C and D. Decide whether to report a paired AUROC. Then write one sentence giving the direction and scope of the real 84-variant result.
>
> <details>
> <summary>Check your answer</summary>
>
> Stop the comparison. The tuned branch is missing D and has two B records. Four rows per branch do not guarantee the same allele identities. The real smoke yielded a tuned-minus-starting AUROC of about −0.00794 on the balanced 84-variant sample. The run tested the pipeline on those variants.
>
> </details>
