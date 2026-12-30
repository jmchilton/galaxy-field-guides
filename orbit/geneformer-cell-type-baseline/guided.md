---
title: "Check a cell-type baseline on held-out donors with Orbit"
tease: "Discuss a fabricated donor split, check scores from a saved AIDA confusion matrix, and plan a fair comparison with Geneformer embeddings."
draft: true
---

How well does a cell-type classifier agree with study labels when it is tested on donors held out of training? This conversation uses a fabricated donor table for practice and the saved confusion matrix from a measured AIDA v1 CPU baseline for scoring.

The prompts and answer checks use saved results only. A live Orbit run, a Galaxy workflow, and Geneformer inference remain pending for this comparison. You can do the complete exercise offline with the [calculator and Python guide](/guides/geneformer-cell-type-baseline/).

## 1. Check a whole-donor split

Save the [aggregate confusion matrix](/guides/geneformer-cell-type-baseline/files/aida-v1-confusion.tsv) as `aida-v1-confusion.tsv` in the folder for this discussion. Keep the conversation to this file and the fabricated table below. If Orbit proposes a Galaxy job, decline it and return to the table.

The letters identify fabricated donors. A test fold is a group held out while a classifier learns from the other groups.

| Donor | T cells | Monocytes |
| --- | ---: | ---: |
| A | 6 | 0 |
| B | 3 | 3 |
| C | 0 | 6 |
| D | 0 | 6 |
| E | 4 | 2 |
| F | 2 | 4 |

> **Question:** If A and D form the test fold, does each side have both labels? Write down both totals before you send the message. What would change if you moved one cell from a training donor into the test fold?
>
> <details>
> <summary>Solution</summary>
>
> The test fold has six T cells and six monocytes. Training has nine T cells and fifteen monocytes. Keep each donor on one side. Moving one training cell into testing would put that donor on both sides.
>
> </details>

```orbit
donor-fold
```

Compare the answer with your totals and your explanation of donor overlap. Then consider what the rule meant for the measured baseline. Each of five folds held out six whole donors. The saved scores cover 7,674 cells across 28 supported study labels. [AIDA v1 release](https://prabhakarlab.github.io/AIDA.html#aida-phase-1-data-freeze-v1)

## 2. Read the saved counts

Open the aggregate table and locate the column headed `reference_label`. Find `CL:0000895` on both axes. Work out which sum counts all cells with that reference label, and which sum counts all cells predicted as that label.

```orbit
read-matrix
```

Check that the answer treats rows as the study's reference labels and columns as the predicted labels. For `CL:0000895`, the reference row sums to 803 and the prediction column sums to 937. The full matrix counts 7,674 evaluated cells.

## 3. Calculate accuracy and F1

Accuracy is the sum of entries where the reference and prediction match, divided by all evaluated cells. For label-level F1, use the matching entry as the true positives (TP). Subtract it from the prediction column total for false positives (FP). Subtract it from the reference row total for false negatives (FN).

1. Sum the matching entries across all labels and divide by the matrix total.
2. Calculate `2 × TP / (2 × TP + FP + FN)` for `CL:0000895`. Write down the three counts and the score.

```orbit
check-score
```

> **Question:** Why does the denominator for accuracy differ from the denominator for this label's F1?
>
> <details>
> <summary>Solution</summary>
>
> Accuracy is 5,817 divided by 7,674, or 0.7580. The three counts for `CL:0000895` are TP = 640, FP = 297, and FN = 163. So F1 is 1,280 divided by 1,740, or 0.7356. Accuracy counts every evaluated cell. This F1 combines the correct calls, overcalls, and misses for one label.
>
> </details>

If the answer differs, use your arithmetic or the [Python scorer](/guides/geneformer-cell-type-baseline/files/score-confusion.py) to check the table directly. Macro F1 averages all 28 label-level scores. It was 0.5542 for this baseline, even though F1 for this one label was higher.

## 4. Plan the embedding comparison

The saved CPU baseline selected variable genes and fitted scaling, PCA, and a random forest using training donors in each fold. A future arm would train the same random forest on vectors from the frozen 10M Geneformer encoder. Write down what must stay the same for a paired comparison. Decide what you would do if the embedding arm can score only a subset of the original cells.

```orbit
compare
```

> **Question:** What can donor separation establish, and what would you still need to check before comparing scores?
>
> <details>
> <summary>Solution</summary>
>
> Donor separation holds test donors out of the local fit. The pretrained encoder's exposure to AIDA donors remains unknown. The exact standalone tokenizer vocabulary and gene medians are separately unverified.
>
> Keep the label definitions, donor folds, classifier settings, and scoring fixed across both arms. If the scored cells change, agree on the common set and check its class support before recomputing both arms. The measured CPU result describes agreement with study labels on this cohort.
>
> </details>

[10M model card](https://catalog.ngc.nvidia.com/orgs/nvidia/clara/models/geneformer_10m/-) · [Pinned resource listing](https://api.ngc.nvidia.com/v2/resources/nvidia/clara/singlecell-testdata/versions/2.0/files)

## 5. Use the checks on a second case

> **Your turn:** Diagnose what is missing if C and D make up a test fold. Replace one donor to repair it. Then calculate F1 for CD14-positive monocytes, `CL:0001054`, from the saved matrix. Explain why the score for this label and macro F1 answer different questions.
>
> <details>
> <summary>Check your answer</summary>
>
> The test fold with C and D has zero T cells. Replacing D with A gives six cells of each label in testing, with both labels represented in training. For `CL:0001054`, TP = 1,157, FP = 144, and FN = 9. F1 is 2,314 divided by 2,467, or 0.9380. Macro F1 also gives weight to all the other labels.
>
> </details>

```orbit
transfer
```

Check the response against your split and calculation. Keep donor and cell-level data in your approved workspace. For this exercise, the table of aggregate prediction counts is enough.
