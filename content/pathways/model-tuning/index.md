---
title: Prepare and evaluate a model in Galaxy
description: Check sample identities, test a classifier on held-out examples, and preserve the steps someone else needs to repeat an analysis.
draft: true
maintainers: []
approval: null
topics: [galaxy-interface, sequence-analysis]
tags: [machine-learning, model-tuning]
pathway:
  - section: From inputs to evidence
    description: Practice checking the data, testing a prediction and preserving the analysis as a workflow.
    tutorials:
      - guide: sample-sheet-rnaseq
      - topic: statistics
        name: machinelearning
        orbit: true
      - guide: notebook-to-workflow
  - section: Fine-tune and restore a checkpoint
    description: Run a short GPU workflow, inspect the realized splits, and verify that a second job restored the trained weights.
    tutorials:
      - guide: evo2-finetuning
---

Start with the yeast sample sheet and compare the labels with the CHD1 check. Then use the machine-learning lesson to distinguish the examples used for training from the ones used to evaluate a prediction. Turn a notebook analysis into a workflow and check whether its conclusions match new results. Then use the Evo2 exercise to trace a trained checkpoint and verify model-state restoration in a separate job.
