---
title: "Test a cell-type baseline on held-out donors"
tease: "Choose a donor split and recover accuracy and F1 from a measured AIDA cell-type baseline. Use the same evaluation design for a future Geneformer comparison."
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

How well does a cell-type classifier agree with a study's annotations when it is tested on held-out blood donors? Cells from one donor share signals. A split that puts some of these cells in training and some in testing can make the test too familiar.

You will choose a donor split in a fabricated example and check the measured result from healthy donors in the Asian Immune Diversity Atlas, or AIDA. The exercise uses counts of predictions in a table and runs offline with a calculator or Python. The baseline was fitted on a local CPU. This comparison has no result from the Geneformer encoder. Galaxy workflow validation and a live Orbit run remain pending.

## 1. Keep each donor in one fold

A test fold is a group you hold out while fitting a classifier on the other groups. With five folds, you fit five times. Every group gets one turn as the test group.

Use this fabricated table for practice. It counts cells by donor and reference label. Each letter stands for a whole donor.

| Donor | T cell | Monocyte |
| --- | ---: | ---: |
| A | 6 | 0 |
| B | 3 | 3 |
| C | 0 | 6 |
| D | 0 | 6 |
| E | 4 | 2 |
| F | 2 | 4 |

1. <a id="s1.1"></a>Choose two donors for one test fold. Set the other four aside for training. Keep every cell from each donor together.
2. <a id="s1.2"></a>Add the T cells and monocytes separately for each side of your split. Each side needs both labels so the classifier can learn them and you can score them.

> **Question:** Which two donors did you choose? Why would moving a T cell from a training donor to the test fold weaken the test?
>
> <details>
> <summary>Solution</summary>
>
> One choice is A and D. Their test fold has six T cells and six monocytes. The other four donors give nine T cells and fifteen monocytes for training. Other pairs can satisfy the same rule. Moving one training cell into the test fold would put its donor on both sides, even though that particular cell was held out.
>
> </details>

In the measured baseline, six donors were held out in each of five folds. The baseline used primary cells with a published label from the AIDA v1 Census release `2023-12-15`. After excluding the common controls, it sampled 7,680 cells from 30 healthy donors. Three sampled labels had too little support for the planned test, so the final matrix covers 7,674 cells across 28 published Cell Ontology labels. Each retained label occurs on both sides of every fold. [AIDA study](https://doi.org/10.1016/j.cell.2025.02.017) · [AIDA v1 release](https://prabhakarlab.github.io/AIDA.html#aida-phase-1-data-freeze-v1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## 2. Recover a score from held-out predictions

The [aggregate confusion matrix](files/aida-v1-confusion.tsv) counts predictions from all five test folds. Rows are the study's reference annotations. Columns are the classifier's predictions. An entry where row and column labels match is a correct prediction. Each entry is an aggregate count.

1. <a id="s2.1"></a>Divide the sum of the matching entries by the sum of all entries to recover the pooled accuracy. The two sums in this compact table were taken from the complete matrix.

   | Count across all 28 labels | Cells |
   | --- | ---: |
   | Matching row and column labels | 5,817 |
   | All evaluated cells | 7,674 |

2. <a id="s2.2"></a>Use the row and column for `CL:0000895`, the study's label for naive thymus-derived CD4-positive, alpha-beta T cells. For this label, the matching entry is the true positives, or TP. False positives, or FP, are other reference labels predicted as this one. False negatives, or FN, are cells of this reference label given other predictions.

   | Entry for CL:0000895 | Cells |
   | --- | ---: |
   | Matching entry | 640 |
   | Reference row total | 803 |
   | Prediction column total | 937 |

   Subtract the matching entry from the prediction column total to get FP. Subtract it from the reference row total to get FN. Then compute `F1 = 2 × TP / (2 × TP + FP + FN)`.

> **Question:** What are your accuracy and F1? Why can accuracy and one label's F1 differ?
>
> <details>
> <summary>Solution</summary>
>
> Accuracy is 5,817 divided by 7,674, or 0.7580. For this label, TP is 640, FP is 297, and FN is 163. Its F1 is 1,280 divided by 1,740, or 0.7356.
>
> Accuracy gives every cell equal weight and includes correct predictions of all labels. This F1 uses the matching predictions, overcalls, and misses for one label.
>
> </details>

3. <a id="s2.3"></a>To repeat the arithmetic from the full matrix, save the [aggregate confusion matrix](files/aida-v1-confusion.tsv) and [Python scorer](files/score-confusion.py) in one folder. In a terminal in that folder, run the command below. The script needs only the Python standard library. If you are using a calculator, carry your two answers forward.

   ```sh
   python3 score-confusion.py aida-v1-confusion.tsv --label CL:0000895
   ```

   > **Expected result:** The report gives 28 labels and one count each for true positives, false positives, and false negatives.

Each label’s F1 uses counts pooled across the five folds. The script averages those 28 label-level F1 scores to give macro F1. It gives a small class the same weight as a large class. The observed pooled macro F1 was 0.5542. A single label's F1 can be higher even when the average is low.

## 3. Decide what the comparison must keep

The measured baseline scaled each cell's counts to 10,000 and applied `log1p`, which takes the log after adding one. Each fit used training donors to select 2,000 variable genes and learn how to scale them. Principal component analysis, or PCA, then combined those measurements into ten features. A random forest of 300 trees learned the cell-type labels from those features. The held-out donors received the same training-derived transforms before prediction.

1. <a id="s3.1"></a>Write down the parts you would hold fixed to compare the baseline with a classifier using Geneformer embeddings. An embedding is a vector that the pretrained encoder produces for a cell.

> **Question:** If the embedding arm drops cells without enough recognized gene tokens, what would you need before comparing its accuracy with this baseline?
>
> <details>
> <summary>Solution</summary>
>
> Agree on a common set of eligible cells before fitting. Keep the donor folds, label definitions, classifier settings, and scoring the same for both arms. Check label support on both sides of each fold. If the cells used for training change, refit both arms on the same eligible training cells, then score both on the same eligible held-out cells.
>
> </details>

## What you can and can't conclude

The measured result describes agreement with the AIDA study labels for held-out donors in this healthy blood sample. Independent biological ground truth, performance on disease samples, and the effect of using Geneformer embeddings remain outside this evidence. The downloadable table supports a scoring audit. Refitting requires the original expression matrix and fold assignments.

Donor separation governs local fitting and scoring. Exposure of AIDA donors to the pretrained 10M Geneformer encoder remains unknown. A separate reproducibility gate is the vocabulary and gene medians. The release identifies an archive that contains those assets, and the tagged preprocessor regenerates them from unversioned sources without checksums. The exact standalone inputs are still unverified. The checkpoint archive was verified, and no Geneformer embedding or Galaxy workflow result is available for this comparison. [10M model card](https://catalog.ngc.nvidia.com/orgs/nvidia/clara/models/geneformer_10m/-) · [Pinned resource listing](https://api.ngc.nvidia.com/v2/resources/nvidia/clara/singlecell-testdata/versions/2.0/files) · [Tagged preprocessor](https://raw.githubusercontent.com/NVIDIA-BioNeMo/bionemo-recipes/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-geneformer/src/bionemo/geneformer/data/singlecell/preprocess.py)

## Use your own data

Start with a donor key, one reference label per cell, and a declared cohort. Count labels by donor before choosing folds. If a label is missing from a training or test fold, decide how to handle that label before you fit either arm. Document the change and apply it to both arms. Keep identifiers in your approved workspace and report aggregate metrics.

> **Your turn:** A teammate proposes C and D as the held-out donors in the fabricated table. Diagnose the missing support and choose a replacement for one donor. Then use the measured matrix to calculate F1 for CD14-positive monocytes, `CL:0001054`. Explain why that score alone cannot replace macro F1.
>
> <details>
> <summary>Check your answer</summary>
>
> C and D supply no test T cells. Replacing D with A yields six cells of each label in testing and both labels in training. Other valid replacements are possible.
>
> For CD14-positive monocytes the matrix gives TP = 1,157, FP = 144 and FN = 9. F1 is 2,314 divided by 2,467, or 0.9380. This label's performance tells you little about the other 27 labels, which also contribute to macro F1.
>
> </details>
