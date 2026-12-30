---
title: Tune and evaluate biological models in Galaxy
description: Follow a DNA checkpoint from training to variant scoring, or take a separate protein or single-cell branch.
draft: true
maintainers: []
approval: null
topics: [galaxy-interface, sequence-analysis]
tags: [machine-learning, model-tuning]
pathway:
  - section: Optional starting point
    description: Learn why a model must be evaluated on examples it did not train on.
    tutorials:
      - topic: statistics
        name: machinelearning
        orbit: true
  - section: DNA · Evo2
    description: Fine-tune and restore a DNA model in Galaxy, then compare starting and tuned checkpoint scores with a measured BRCA1 assay.
    tutorials:
      - guide: evo2-finetuning
      - guide: brca1-evo2-scoring
  - section: Protein · ESM-2
    description: Compare frozen model scores with measured protein fluorescence and a simple reference method.
    tutorials:
      - guide: esm2-avgfp-scoring
  - section: Single cell · Geneformer
    description: Set up the donor-separated baseline that a Geneformer comparison would need to beat.
    tutorials:
      - guide: geneformer-cell-type-baseline
---

Choose the branch that matches your data. In the DNA branch, take the two guides in order to see how a saved checkpoint can become an input to a scoring workflow. You can also start with the BRCA1 exercise using the saved report. The protein and single-cell lessons use saved results, so you can work through them without a GPU or a Galaxy account.

Planned follow-ons include a separate evaluation on measured DNA variants, supervised protein-model tuning, and a comparison of Geneformer embeddings with the single-cell baseline.
