# Score published BRCA1 variants with Evo2 in Galaxy

**Status.** Research outline, 2026-12-29. The source audit checked the assay, reference, cohorts and scoring direction. The corrected reader run supplied a verified checkpoint pair and positive model-weight restore evidence. The corrected BRCA1 pilot specifies the workflow and reader acceptance checks below. The guide’s import, report and numeric results remain open until verified in its own exploratory run. [Sources](SOURCES.md)

## Question and reader

Can I tell whether a sequence model ranks measured loss-of-function BRCA1 variants above the other variants in the same published assay, and check how Galaxy produced that ranking?

For a bench scientist who knows Galaxy histories and workflows and can read a score table. Reuse the GTN zero-shot lesson for the idea of scoring a reference and alternate sequence. This guide adds a pinned Galaxy workflow, assay labels, a score joined by allele identity, and an AUROC with an explicit direction. The starting and tuned checkpoint archives are supplied by the project operator, so the reader can complete this guide without repeating the yeast training exercise.

## Draft metadata

```yaml
title: Score published BRCA1 variants with Evo2 in Galaxy
tease: Pair reference and variant scores from Evo2 and check how they rank measured BRCA1 loss of function.
date: 2026-12-29
draft: true
guide_id: brca1-evo2-scoring
guide_type: tutorial
topic: sequence-analysis
tags: [machine-learning, genomics, gpu, variant-scoring]
level: Advanced
time_estimation: 1H # Planning estimate. Replace after a reader run.
questions:
  - How do I match each variant score to its reference score in Galaxy?
  - Which score direction ranks loss of function first?
objectives:
  - Verify the assay, reference assembly and two checkpoint inputs in Galaxy.
  - Pair each measured variant with its matching reference score.
  - Calculate LOF-positive AUROC and explain what this assay comparison can show.
key_points:
  - Use assembly, position and alleles to match scores.
  - Rank loss of function with reference minus alternate mean log probability.
  - A balanced pipeline check verifies the measurement path.
requirements:
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training: []
edam_ontology: [topic_0091]
contributions: {}
maintainers: []
```

## Fixed inputs and evidence

**Checked.** Findlay et al. measured human BRCA1 variant function in a HAP1 cell assay. The first workbook sheet uses its third row as the header. Take the hg19 position, `chromosome`, `reference`, `alt`, `function.score.mean` and original `func.class`. Use GRCh37.p13 chromosome 17, RefSeq `NC_000017.10`. All 3,893 genomic REF bases matched the forward reference in the audit. Link to the exact workbook and compressed FASTA. Keep the assay workbook, derived allele tables, sequence windows, score bundles and private histories out of the repository and public downloads. [File sizes, digests and terms](SOURCES.md#assay-reference-and-reuse)

| Cohort | Alternate keys | Reference keys | Original classes | Use |
| --- | ---: | ---: | --- | --- |
| Fixed pipeline, `80cd075e343987e772a51d10def657f4ee4860f1b3ac679926a7f74b400e44ea` | 84 | 79 | 42 LOF, 6 INT, 36 FUNC | One balanced check of import, inference, pairing and report |
| Separately authorized full panel, `4d9c144d6d9fbd671a726fe87ad9d8118fb136985c98a1f03e4c6c74ee61c3bb` | 3,893 | 1,326 | 823 LOF, 249 INT, 2,821 FUNC | Retrospective ranking at the workbook’s class mix |

The audited 84-row panel uses the BioNeMo 2.7.1 seed-42 balanced sample. The full panel keeps workbook order and turns sampling off. Read the original class on each row. For this specified endpoint, use `LOF` as positive and pool `FUNC` with `INT` as negative. [Frozen cohorts and preflight](../../model-tuning/brca1-readiness.md#fixed-cohorts)

**Checked.** The exact archives come from the same corrected `2026-12-29-explore-3` reader invocation. The base is the converted Arc Evo2 1B checkpoint used by training. The tuned archive is that run’s output after two capped S288C training steps. Its corrected probe recorded positive model-state restore for the archive digest and no optimizer restore. Bind these roles explicitly. [Corrected archive evidence](SOURCES.md#corrected-pair-and-galaxy-tool-contract)

## Reader route and observations to collect

| Stage | Reader action and question | Evidence to collect in the exploratory run | Likely mistake and recovery |
| --- | --- | --- | --- |
| 1. Import | In a private history, import the two linked files and the operator’s two archive copies. Why does the file ending in `.gz` need its compressed bytes? | Record upload control labels, keyboard access, import completion, actual datatype and dataset ID, byte count and SHA-256 of each stored object, and source provenance. Expect `xlsx`, `fasta.gz`, `tar`, `tar`. | A browser upload or Galaxy converter may unpack the reference or TAR, or alter workbook handling. If a datatype or checksum differs, stop before scoring and retry only the affected import with byte-preserving settings. |
| 2. Check and run the fixed pair | Import the exact draft workflow. Match the four form inputs to the two data objects and the two archived checkpoints. Which output is the exact starting checkpoint used by training? | Capture the imported workflow ID/version, exact form labels, one invocation ID and dataset links. Check two predictor jobs, one per checkpoint role, then one report job on their actual outputs. Record actual GPU, precision, elapsed time and GPU overlap or queue behavior. | A swapped checkpoint role, stale JSON or rerun can still look plausible. Compare the inputs and producer IDs before proceeding, with cached job reuse off. |
| 3. Inspect the paired scores | Open both score bundles and the report. Explain why 84 alternate keys can match 79 distinct reference keys. | Observe the JSON display and a keyboard-readable path to find the protocol and counts. Require 79 reference scores and 84 alternate scores per checkpoint, all finite, with one paired row per frozen allele. Check how the report names `positive_class`, `rows`, `reference_keys`, `lof`, `non_lof`, `auroc` and `tuned_minus_starting_auroc`. | Row order can differ across results. Recover by checking the same manifest and joining by the predictor’s sequence ID and emitted index, with the correct run and checkpoint. |
| 4. Read the signed AUROC | Pick an already measured row in the private report and explain the sign on its delta and rank score. Which direction should count first when `LOF` is positive? | Confirm that the displayed report and independent verifier agree on the inputs, class counts, both AUROCs and the signed paired change. Keep report readability, rounding and paths to the relevant numbers in the run record. Leave those values blank in the teaching draft until observed. | Using `delta` directly reverses ranking. Verify the sign on a tied arithmetic fixture and reproduce the report from the unrounded private values. |

Pair by `(assembly, contig, 1-based position, REF, ALT)`. The reference key omits ALT. Use matched 8,192-base forward windows and one already published alternate allele per row. Require matching REF and equal window length. The pinned predictor uses sequence-mean observed-token log probability. Match `seq_idx_map.json` to emitted `seq_idx` when reading `log_probs_seqs`. Compute `delta = alternate_mean - reference_mean`, then `LOF rank score = -delta`. AUROC gives ties half credit. Compare starting and tuned on exactly the same rows and report `AUROC(tuned) - AUROC(starting)`. Check missing, extra, duplicate, nonfinite, cross-checkpoint and wrong-cohort records as part of the saved-state proof.

**Your turn.** Given a private report where score rows arrive in a different order, identify the matching reference and alternate entries for one measured row, explain which signed score enters the AUROC and say what the balanced report establishes. **Check your answer.** The join follows the allele and reference keys within each checkpoint. The rank score is reference minus alternate. The balanced report checks that the chosen archives, data and ranking calculation connect end to end.

## Evaluation boundaries and open checks

- Treat the 84-row AUROCs as pipeline diagnostics if the authorized run produces them. Keep failing or partial joins visible and withhold both AUROCs if the paired rows differ. There is no pass threshold inherited from NVIDIA.
- Gate a full-panel run on separate authorization and a frozen cohort, archive pair, predictor settings, sign and metric before looking at model scores. The full panel includes the 84 pilot rows, so it is a fixed retrospective panel rather than an independent replication of the pilot. Keep all BRCA1 assay labels and windows outside tuning and model/parameter selection. If pilot results influence choices, require a new prespecified evaluation with disjoint loci and overlapping-window groups kept together, or report the full result as exploratory. For an uncertainty interval in a separately scoped comparison, resample paired scores together and cluster by genomic locus, with an overlap-block sensitivity check if practical. Freeze the interval method before running.
- The yeast run demonstrates checkpoint lineage and model-state portability. Its S288C loss snapshots describe the training exercise. BRCA1 assay AUROC measures ranking within the measured human panel, with possible sequence exposure during base pretraining. It supplies neither a clinical classification nor a calibrated probability. A paired difference from this short run alone establishes no general benefit from S288C tuning or precision adaptation.
- **Unverified for this guide.** Reader-facing import, report display, accessibility, accepted export contents, actual numeric results and runtime. The private target uses the pinned Galaxy and BioNeMo setup in [the source record](SOURCES.md#corrected-pair-and-galaxy-tool-contract). Public tool deployment, GPU routing, storage quota and server configuration remain open. Check them during the authorized exploratory run. The staged checkpoints total over 17 GB and need extra space when unpacked. Keep them server-side. Reader time depends on queue and staging.
- **Orbit planning only.** The learner checks the four role bindings and chooses the sign and cohort interpretation. Keep any human-authorized submission outside Orbit for the first experiment. Investigate a scoped read-only inspection of the resulting lineage, counts and approved report projection. A connected run, accessible report interaction and passing saved-state checker are separate evidence gates. [Galaxy Orbit documentation](../../../docs/ORBIT.md)
