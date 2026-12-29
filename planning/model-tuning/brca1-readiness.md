# BRCA1 offline readiness

2026-12-29 UTC. The data and arithmetic preflight passed for the fixed human BRCA1 retrospective benchmark in BioNeMo 2.7.1. The paired Galaxy inference job remains to be tested. All score values used by this preflight were fabricated. [Source audit](brca1-source-audit.md) · [Pinned NVIDIA notebook](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb)

## Fixed cohorts

The preflight verifies the SHA-256 of the Arc workbook and chromosome 17 FASTA at commit `3819474bee6c24938016614411f1fa025e542bbe`. All 3,893 REF alleles matched GRCh37.p13 `NC_000017.10` and every locus can use the notebook's full 8,192-base window. The two observed cohort hashes are enforced by the script. [Pinned inputs](https://github.com/ArcInstitute/evo2/tree/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1) · [Source digests](brca1-source-audit.md#pinned-file-verification)

| Cohort | Allele keys | Reference keys | LOF | INT | FUNC | Cohort SHA-256 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Pipeline | 84 | 79 | 42 | 6 | 36 | `80cd075e343987e772a51d10def657f4ee4860f1b3ac679926a7f74b400e44ea` |
| Full | 3,893 | 1,326 | 823 | 249 | 2,821 | `4d9c144d6d9fbd671a726fe87ad9d8118fb136985c98a1f03e4c6c74ee61c3bb` |

The full cohort keeps workbook order. The pipeline cohort uses the notebook's legacy NumPy seed-42 selection of 42 LOF and 42 pooled FUNC/INT rows, followed by its seed-42 shuffle. The standard-library implementation reproduces the five rows displayed by the pinned notebook, its sample size and its reference-window count. The digest starts with `brca1-bionemo-2.7.1-cohort-v1` and a newline. It then hashes ASCII rows ordered by cohort, with assembly, contig, 1-based position, REF, ALT and original class separated by tabs and terminated by a newline. [Notebook sampler](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb)

## Offline checks

- Fabricated reference and alternate score tables in a different order from the benchmark reproduce every expected delta through a keyed join. A reference key uses contig, position and REF. An alternate key adds ALT. Each table carries a checkpoint label. Missing, extra, duplicate, nonfinite and cross-checkpoint score records are rejected.
- For each cohort and simulated checkpoint, tied-rank AUROC agrees exactly with a separate pairwise calculation that gives ties half credit. A four-record fixture gives `7/8` AUROC for LOF against `-(ALT - REF)` and `1/8` with the opposite sign. A second fabricated checkpoint gives a paired change of `+1/8`. These are arithmetic check values. [Preflight implementation](brca1_preflight.py)
- A deliberate wrong-input run failed the workbook digest check. The preflight reports only counts, cohort hashes and check status. The implementation and this note contain no assay rows, sequence windows or model scores.

Run offline from the worktree root with Python 3.11 or later and the two pinned inputs in private scratch.

```sh
python3 planning/model-tuning/brca1_preflight.py \
  --workbook /path/to/private/41586_2018_461_MOESM3_ESM.xlsx \
  --reference /path/to/private/GRCh37.p13_chr17.fna.gz
```

## Reader archive reuse

Both exact reader archives are available as verified persistent copies. The reader lineage for `2026-12-29-explore-2` records completed conversion, training and a separate archive-staging probe. The probe’s flag disabled the 2.7.1 model-state restore path. Predictor restoration from each exact archive still needs a live proof. The workflow sends the conversion archive into training and the training archive into the probe. The pinned stage code packs both as plain TAR datasets with a `checkpoint/` root. The sanitized preservation manifest reports matching source and destination hashes. This desk task read the manifest and wrapper source. [Reader run context](evo2-gpu-evidence.md) · [Pinned staging code](https://github.com/galaxyproject/tools-iwc-lab/blob/b0a96cf1c2396f3d5b715ef7cedcf8d3385e2fc7/tools/bionemo_evo2/evo2_stage.py) · [Original probe tool](https://github.com/galaxyproject/tools-iwc-lab/blob/b0a96cf1c2396f3d5b715ef7cedcf8d3385e2fc7/tools/bionemo_evo2/evo2_probe.xml)

| Reader checkpoint | Bytes | Verified archive SHA-256 |
| --- | ---: | --- |
| Converted Arc 1B starting checkpoint | 2,217,451,520 | `21deb0c0d6ae4b6b302fa4e4cc82f6e5b658d3dddfe6f06d127ef5a5712d1e80` |
| Trained Arc 1B checkpoint | 15,517,624,320 | `2449509e96a0498c4dffabd4c383531e5ab725490359bbe1162b47f697a7f1d3` |

The paired wrapper can take these two TAR datasets directly at its input boundary. Its next check is to verify both hashes in the assigned Galaxy job, stage each archive with the existing member checks, and open each extracted `checkpoint/` with the pinned BioNeMo `predict_evo2` entry point. Run the fixed 84-row cohort first with identical precision, model size, tokenizer and window settings for both checkpoints. Use the predictor's FASTA index maps to extract one finite score per planned reference and alternate key. Record both archive hashes with the result. Predictor output extraction, full-panel inference and a paired assay comparison remain open. [Pinned predictor](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/src/bionemo/evo2/run/predict.py)

## Corrected reader pair for the next pilot

The next draft Galaxy pilot uses tools commit `76acbf6ac18c1af7d8742ffbb3ea29eafccf389c` and workflow commit `1761c48d85616feee8898c9eabcd93f311d613dd` with workflow release 0.2. It keeps the same 84-variant cohort and boxes both checkpoint runs into the same FP8 and BF16 inference protocol. The corrected archive pair comes from one invocation, with starting-state restoration observed in the training log and a separate positive restore receipt matching the digest of the trained archive. The pair is preserved and both hashes have been independently verified. [Corrected archive evidence](evo2-gpu-evidence.md#corrected-aws-reader-and-restore-gate)

Nine CPU tests and an independent fabricated 84-row export passed. The verifier rejects substituting either historical archive. Measure both actual checkpoint loads, finite score joins, precision evidence and a signed loss-of-function AUROC before interpreting the pilot. The 84 rows are part of the full panel, so use this run to check the pipeline. The separately scoped full panel would report retrospective assay performance.
