---
title: "Test a cell-type baseline on held-out donors"
tease: "Choose a donor split, calculate accuracy and F1 from a measured AIDA cell-type baseline, and define a fair follow-up comparison with Geneformer."
date: 2026-12-30
draft: true
guide_id: geneformer-cell-type-baseline
guide_type: tutorial
uses_saved_results: true
topic: transcriptomics
tags: [single-cell, machine-learning, geneformer]
level: Introductory
time_estimation: 20M
questions:
  - How can you tell whether a cell-type classifier transfers to donors held out of training?
  - What can overall accuracy miss about a single cell-type label?
objectives:
  - Choose test folds that keep whole donors together and retain both labels.
  - Recover accuracy and a label-level F1 from an aggregate confusion matrix.
  - Specify a fair follow-up comparison using the same donor folds and labels.
key_points:
  - Keep every cell from a donor on the same side of each train and test split.
  - Read a confusion matrix in both directions to find missed labels and overcalls.
  - Hold the evaluation design fixed when you compare counts with embeddings.
requirements:
  - type: none
    title: A calculator or Python 3 with its standard library
follow_up_training: []
edam_ontology: [topic_3308]
contributions: {}
maintainers: []
---

How well does a cell-type classifier agree with a study's annotations when tested on blood donors it never saw during training? Because cells from the same donor share biological and technical signals, splitting one donor's cells across training and testing makes the evaluation artificially optimistic.

In this exercise, you will design a donor-level split on a small fabricated dataset and then inspect a measured baseline from healthy donors in the Asian Immune Diversity Atlas (AIDA). Using a table of prediction counts alongside a calculator or Python, you will recover overall accuracy and per-label F1 before defining what must stay fixed in a future Geneformer comparison. This guide covers the counts-based baseline only and does not include results from a Geneformer run.

## 1. Keep each donor in one fold

In cross-validation, a test fold is a subset held out for evaluation while you train the classifier on the remaining folds. With five folds, you fit the model five times so that every group takes one turn as the held-out test set.

Practice this grouping with the fabricated table below, where each letter stands for a whole donor and the numbers count cells by reference label.

| Donor | T cell | Monocyte |
| --- | ---: | ---: |
| A | 6 | 0 |
| B | 3 | 3 |
| C | 0 | 6 |
| D | 0 | 6 |
| E | 4 | 2 |
| F | 2 | 4 |

1. <a id="s1.1"></a>Choose two donors for one test fold and set the remaining four aside for training, keeping all cells from each donor on the same side.
2. <a id="s1.2"></a>Sum the T cells and monocytes separately for training and testing. Verify that both labels appear on each side so the classifier can learn them and you can score both.

> **Question:** Which two donors did you choose? Why would moving a T cell from a training donor to the test fold weaken the test?
>
> <details>
> <summary>Solution</summary>
>
> One valid choice is donors A and D, which puts six T cells and six monocytes in the test fold while leaving nine T cells and fifteen monocytes from the other four donors for training, though other pairs satisfy the same rule. Moving even one cell from a training donor into the test fold breaks donor separation because the model has already seen other cells from that same person during training.
>
> </details>

The measured baseline applies the same donor-level design across five folds, holding out six donors in each fold. Starting from primary cells with published annotations in the AIDA v1 Census release `2023-12-15` (excluding common controls), the benchmark sampled 7,680 cells from 30 healthy donors. Because three sampled labels had too little support to appear in every fold, the final matrix covers 7,674 cells across 28 published Cell Ontology labels, with each retained label represented on both sides of every fold. [AIDA study](https://doi.org/10.1016/j.cell.2025.02.017) · [AIDA v1 release](https://prabhakarlab.github.io/AIDA.html#aida-phase-1-data-freeze-v1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## 2. Recover a score from held-out predictions

The [aggregate confusion matrix](files/aida-v1-confusion.tsv) pools held-out prediction counts across all five test folds, with the study's reference annotations in rows and the classifier's predictions in columns. Entries along the diagonal—where the row and column labels match—count correct predictions, whereas off-diagonal entries show where one cell type was mistaken for another.

1. <a id="s2.1"></a>Divide the sum of the diagonal entries by the total number of evaluated cells to recover the pooled accuracy, using the totals summarized below from the full matrix.

   | Count across all 28 labels | Cells |
   | --- | ---: |
   | Matching row and column labels | 5,817 |
   | All evaluated cells | 7,674 |

2. <a id="s2.2"></a>Inspect the row and column for `CL:0000895` (naive thymus-derived CD4-positive, alpha-beta T cells) to compute its F1 score, which combines overcalls and missed cells for one label into a single value between 0 and 1. For this label, true positives (TP) are matching cells on the diagonal, false positives (FP) are other reference labels predicted as `CL:0000895`, and false negatives (FN) are true `CL:0000895` cells given other predictions.

   | Entry for CL:0000895 | Cells |
   | --- | ---: |
   | Matching entry | 640 |
   | Reference row total | 803 |
   | Prediction column total | 937 |

   Subtract the matching entry from the prediction column total to find FP, subtract it from the reference row total to find FN, and compute `F1 = 2 * TP / (2 * TP + FP + FN)`.

> **Question:** What are your accuracy and F1? Why can overall accuracy and one label's F1 differ?
>
> <details>
> <summary>Solution</summary>
>
> Pooled accuracy is 5,817 divided by 7,674, or 0.7580. For `CL:0000895`, TP is 640, FP is 297 (937 minus 640), and FN is 163 (803 minus 640), which gives an F1 of 1,280 divided by 1,740, or 0.7356.
>
> Overall accuracy weights every cell equally across all 28 labels, so abundant, well-separated populations dominate the total. A single label's F1 focuses strictly on that cell type's matches, overcalls (FP), and misses (FN).
>
> </details>

3. <a id="s2.3"></a>To verify these numbers directly from the full matrix, save the [aggregate confusion matrix](files/aida-v1-confusion.tsv) and [Python scorer](files/score-confusion.py) in the same folder and run the command below in a terminal. The script needs only the Python standard library, and if you are working with a calculator you can carry your two answers forward.

   ```sh
   python3 score-confusion.py aida-v1-confusion.tsv --label CL:0000895
   ```

   > **Expected result:** The report gives 28 labels and one count each for true positives, false positives, and false negatives.

Because each label's F1 uses counts pooled across all five folds, the script averages all 28 per-label F1 scores to compute **macro F1**, a summary that gives rare cell types the same weight as abundant ones. On this baseline, pooled macro F1 is 0.5542—lower than both overall accuracy (0.7580) and the F1 for `CL:0000895` (0.7356)—showing that a strong score on one common label can mask weak performance on smaller classes.

## 3. Decide what the comparison must keep

To turn raw transcript counts into classifier features, the baseline normalized each cell's counts to 10,000 and applied `log1p` (taking the natural log after adding one so extreme expression values are compressed while zeros stay at zero). Within each fold, the pipeline used only the training donors to select 2,000 variable genes, standardize their expression, and compress them with principal component analysis (PCA)—a method that summarizes correlated genes into ten axes capturing the largest patterns of variation across cells. A random forest of 300 trees then learned the cell-type labels from those ten components, and the held-out donors were projected through the exact same training-derived transforms before prediction so test data never influenced preprocessing.

1. <a id="s3.1"></a>List the parts of this evaluation design that must stay fixed when you compare the counts-based baseline with an embedding-based classifier. In a Geneformer comparison, the pretrained encoder represents each cell as a numeric vector (an embedding) instead of PCA features.

> **Question:** Suppose the Geneformer embedding-based classifier drops cells that lack enough recognized gene tokens. What must you change before comparing its accuracy with the counts-based baseline?
>
> <details>
> <summary>Solution</summary>
>
> Define a single shared set of eligible cells before fitting either model, and verify that every retained label still appears on both sides of each fold. Keep the donor folds, label definitions, classifier settings, and scoring identical across both methods. If dropping unrecognized cells changes the training pool, refit both classifiers on the same eligible training cells and score them on the same eligible held-out cells.
>
> </details>

## What you can and can't conclude

**You can conclude:**

- **Donor-separated baseline performance on healthy AIDA blood cells:** Evaluated across 7,674 cells from 30 healthy donors and 28 Cell Ontology labels, the counts-based baseline reaches a pooled accuracy of 0.7580, a macro F1 of 0.5542, and an F1 of 0.7356 for `CL:0000895`.
- **Where accuracy hides per-label gaps:** Comparing overall accuracy (0.7580) with macro F1 (0.5542) shows that strong performance on common cell types coexists with weaker results on rarer labels, and you can check every per-label count directly in the downloaded confusion matrix.
- **What a fair follow-up comparison requires:** Comparing another feature representation against this baseline requires the same eligible cells, donor folds, label definitions, classifier settings, and scoring rules.

**You can't conclude:**

- **Whether Geneformer embeddings improve cell-type classification:** This exercise measures only the counts-based baseline and does not include Geneformer embeddings yet. A fair, reproducible embedding comparison will also require pinned versions of Geneformer's gene vocabulary and gene medians rather than unversioned preprocessing inputs.
- **Whether AIDA donors were unseen by the pretrained encoder:** Keeping donors separated protects local fitting and scoring, whereas whether AIDA cells appeared in the training corpus of the pretrained 10M Geneformer model remains unknown. [10M model card](https://catalog.ngc.nvidia.com/orgs/nvidia/clara/models/geneformer_10m/-)
- **Independent biological ground truth or performance in disease:** These scores measure agreement with AIDA's published annotations in healthy blood samples, not independent experimental ground truth or transfer to diseased tissues.
- **Model behavior on new expression matrices from the summary table alone:** The confusion matrix lets you check the scoring arithmetic, while refitting or testing new splits requires the original expression matrix and fold assignments.

## Use your own data

Before fitting a counts-based baseline or comparing it with an embedding-based classifier on your own single-cell dataset, check these requirements:

- **Define donors, labels, and cohort up front:** Give every cell a donor identifier and a single reference label within a clearly declared cohort.
- **Check label coverage by donor before splitting:** Count each label per donor so you can verify that every retained label appears in both training and testing within each fold.
- **Decide how to handle sparse labels before fitting:** If a label is missing from any training or test fold, choose whether to exclude or merge it before you train either classifier, record that decision, and apply the exact same filter to both models.
- **Protect donor privacy when reporting:** Keep donor-level identifiers inside your approved workspace and share only aggregate evaluation tables and summary metrics.

> **Your turn:** A teammate proposes C and D as the held-out donors in the fabricated table. Diagnose the missing support and replace one of the two donors to fix the split. Then use the measured AIDA matrix to calculate F1 for CD14-positive monocytes (`CL:0001054`), and explain why that score alone cannot replace macro F1.
>
> <details>
> <summary>Check your answer</summary>
>
> Holding out donors C and D leaves zero T cells in the test fold. Replacing D with A gives six T cells and six monocytes in testing while keeping both labels represented in training, though other single-donor replacements also satisfy both requirements.
>
> For CD14-positive monocytes (`CL:0001054`), the confusion matrix gives TP = 1,157, FP = 144, and FN = 9, yielding an F1 of 2,314 divided by 2,467, or 0.9380. Because macro F1 averages across all 28 labels equally, strong performance on this abundant population tells you nothing about how well the classifier separates the other 27 cell types.
>
> </details>
