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
---

Start with the yeast sample sheet and compare the labels with the CHD1 check. Then use the machine-learning lesson to distinguish the examples used for training from the ones used to evaluate a prediction. In the last guide, turn a notebook analysis into a workflow and check whether its written conclusions still match the new results.
