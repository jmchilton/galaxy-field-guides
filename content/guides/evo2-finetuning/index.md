---
title: Fine-tune Evo2 1B in Galaxy
tease: Prepare a yeast reference FASTA, run a short Evo2 1B training job, and check whether a second Galaxy job can reopen the saved checkpoint.
date: 2026-12-29
draft: true
guide_id: evo2-finetuning
guide_type: tutorial
topic: sequence-analysis
tags: [machine-learning, genomics, gpu, model-tuning]
level: Advanced
time_estimation: 2H
questions:
  - Can I fine-tune the pinned Evo2 1B checkpoint on a Galaxy GPU destination?
  - How can I inspect the results and reopen the saved checkpoint?
objectives:
  - Prepare the yeast reference FASTA as indexed training, validation, and test data.
  - Run a short Galaxy GPU job from a traceable starting checkpoint.
  - Locate the validation metric and test whether a second job can load the trained checkpoint.
  - Explain what a validation-loss snapshot can tell you about this run.
key_points:
  - Inspect what went into each split before interpreting validation loss.
  - A separate job can test whether a saved checkpoint can be reopened.
  - A downstream biological comparison requires a separate benchmark.
requirements:
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training: []
edam_ontology: [topic_0091]
contributions: {}
maintainers: []
---

Can a second Galaxy job reopen the checkpoint from a short training run? This draft uses the S288C baker’s yeast reference and a pinned Evo2 1B starting checkpoint. It follows the preparation, conversion, training, and checkpoint checks of the [BioNeMo tutorial](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/fine-tuning-tutorial/).

The steps and time estimate are provisional. The reader-facing GPU route is still being checked.

## 1. Prepare the data

The exercise uses the [S288C reference assembly GCF_000146045.2](https://www.ncbi.nlm.nih.gov/bioproject/128/). Keep track of the training, validation, and test splits. Each has a different role when you inspect loss.

1. <a id="s1.1"></a>Open the reference assembly record and check its accession.

   > **Expected result:** The reference accession is `GCF_000146045.2` and the strain is S288C.

## Convert, train, and reopen the checkpoint

The [companion workflow](files/evo2-finetuning.gxwf.yml) connects the four Galaxy tools. The exploration will check the tool forms, the training metrics in Galaxy, and which archive the second GPU job reads.

## What you can and can't conclude

One validation-loss value is a snapshot of this model on this validation split. Assessing biological prediction requires a suitable benchmark and metrics for that task.

## Use your own data

Keep independent examples aside while you choose a model or its settings. Decide what your final evaluation needs to represent before you choose a split.

> **Your turn:** Imagine a short run gives you a single validation-loss value. What can you report, and what would you need to make a claim about performance on a target task?
>
> <details>
> <summary>Check your answer</summary>
>
> Report which validation split produced the value and at which training step it was recorded. To assess a target task, define a separate benchmark and a metric that measures performance on that task.
>
> </details>
