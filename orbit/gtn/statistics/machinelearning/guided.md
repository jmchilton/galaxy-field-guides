---
title: Can a classifier sort parcels it has never seen?
tease: Train a classifier in Galaxy with Orbit, then compare its predictions with known labels on parcels you held back from training.
draft: true
---

This local adaptation of Anup Kumar’s [Basics of machine learning](https://gxy.io/GTN:T00270) uses synthetic parcel data and adds a scoring step. It follows the [Galaxy Training Network lesson’s LinearSVC workflow](https://training.galaxyproject.org/training-material/topics/statistics/tutorials/machinelearning/tutorial.html). The GTN lesson is licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

A sorting station measures the width and height of each parcel. An inspector assigns it to the standard lane (`0`) or sends it for manual review (`1`). Can a model trained on past decisions sort new parcels using the two measurements? You’ll decide what goes into the model and check how often it agrees with the inspector. Orbit will run the Galaxy jobs.

Connect Orbit to a Galaxy server with **Support vector machines (SVMs) for classification**, version `1.0.11.2`. Open Orbit in an empty folder so you can find the notebook it writes. Send each message after you have done the work that comes before it. The practice data are in the messages.

## Decide what to predict

> **Question:** Your answer for each parcel is a lane. How does learning to predict that lane differ from predicting handling time or finding groups in measurements without an inspector’s records?
>
> <details>
> <summary>Check your reasoning</summary>
>
> A lane is a category. Learning from examples with known categories is supervised classification. Predicting time is regression because the outcome is a number. Grouping similar parcels without lane labels is clustering.
>
> </details>

```orbit
plan
```

Compare Orbit’s explanation with yours. The first message is for discussion. You will create the Galaxy history next.

## Check what each table contains

Each row describes one parcel. The measurements are differences from the station’s reference dimensions, in millimetres. A negative value means the parcel is smaller than the reference dimension. The column `target` records the inspector’s lane choice. The other columns are *features*, the measurements available to the classifier.

If Orbit asks to run an import command, check that it sends these two practice tables to your new Galaxy history.

```orbit
import
```

In Galaxy, find the history **Parcel lane classification**. Open both tables and compare them with the pasted data. `parcels-train.tsv` has 12 parcels and a `target` column. `parcels-held-out.tsv` has six different parcels and only the width and height measurements. If either table differs or its import failed, have Orbit correct the import before you train.

> **Question:** Which rows and columns should the classifier see during training? What exactly will it receive when it predicts a lane? Decide where the inspector’s held-out labels belong.
>
> <details>
> <summary>Check your split</summary>
>
> Train on the 12 training rows. Give the classifier width and height as features and `target` as the label it learns to predict. For prediction, give it only width and height from the six held-out rows. Keep the inspector’s decisions for those six parcels aside until the predictions are fixed.
>
> If you include `target` among the features, you train the classifier to use a value it would never have for a new parcel.
>
> </details>

## Fit the model

LinearSVC learns a boundary from the two features and the training labels. A parcel’s position relative to the boundary determines its predicted class.

```orbit
train
```

Open Orbit’s proposal with `/approve` and the ID Orbit gives you. Compare the settings before choosing **Yes**.

| Setting | Value to check |
| --- | --- |
| Tool version and task | `1.0.11.2`, **Train a model** |
| Classifier and format | **Linear Support Vector Classification**, **tabular data** |
| Training samples | `parcels-train.tsv` with a header. Exclude `target` by header name. |
| Class labels | `parcels-train.tsv` with a header. Select only `target` by header name. |
| Random state | `17` |

Decline and ask Orbit to correct any settings that differ. The first training job took about two minutes on our local Galaxy. When it finishes, find its `h5mlm` model in the history. You will use that item for prediction.

## Predict on the held-out parcels

Before you send the next message, choose a baseline. A baseline is a rule you can score alongside the model. Here the baseline always chooses the standard lane, `0`. Write down how you’ll know which did better.

```orbit
predict
```

Before you approve, check the proposal for **Load a model and predict**, the model from the previous job, `parcels-held-out.tsv` with a header, and **Predict class labels**. If it uses a training table or proposes fitting again, decline and ask Orbit to correct the settings.

Sign in to the same Galaxy account that Orbit is using and open its **Parcel predictions** link. Look for six rows with the measurements and a final column of predicted classes. The final column is headed `0` in the tested tool version. Read the values below that header for each parcel’s prediction. Compare the measurements with `parcels-held-out.tsv` to check that each held-out parcel appears once. Use the Galaxy table to resolve any differences in Orbit’s copy.

## Score the predictions

Accuracy is the fraction of parcels whose predicted lane agrees with the known lane. To score the baseline, repeat that calculation as if every prediction were `0`.

> **Your turn:** Open the message below to see the inspector’s held-out labels. Before you send it, match the rows yourself using both measurements together. The label table is in a different order from the predictions. Calculate the model’s and baseline’s accuracy. Do they make the same mistakes?
>
> <details>
> <summary>Reveal the held-out labels and check with Orbit</summary>
>
> ```orbit
> score
> ```
>
> Send the message after you’ve worked out both scores. Compare Orbit’s matches and errors with yours. If your scores differ, check the measurement pairs against the Galaxy output and count again.
>
> </details>

<details>
<summary>Check your scores</summary>

The model matched 5 of the 6 known labels, about 83%. It assigned the parcel with offsets −3 mm and −2 mm to the standard lane. The inspector marked that parcel for review. The baseline matched 3 of 6, or 50%, because it missed all three parcels marked for review.

</details>

## Decide what the score supports

> **Question:** What does this comparison tell you about these six parcels? Imagine you adjust the model after seeing which parcels it missed. What would you need to check its performance again?
>
> <details>
> <summary>Check your reasoning</summary>
>
> The score compares two rules on these particular parcels. Six synthetic examples give little evidence about what will happen with real shipments. If you change the model based on these errors, the six parcels have influenced your choice. Set aside a fresh labeled test set for a final comparison.
>
> </details>

```orbit
limits
```

Open `notebook.md` and check that the scores agree with your calculations. The conclusion should apply to the six held-out parcels and explain why a model chosen after looking at their errors needs a fresh test.
