# Fine-tune Evo2 1B in Galaxy — outline

**Status:** research and local workflow design, 2026-12-29. Galaxy tool tests
for preprocessing and conversion and a four-step GPU workflow smoke test
passed on disposable Galaxy 26.1. The workflow used synthetic FASTA, two
training steps, and a second GPU job that reopened the trained checkpoint
for one update. No reader-facing Galaxy history or biological score has
been checked for this guide.

**Reader pilot, 2026-12-29.** The isolated Galaxy 26.2.rc1 accepted the pinned
Format 2 workflow and byte-verified S288C FASTA. The browser submitted two
training steps with micro-batch size one. The preparation and conversion jobs
both failed on CUDA initialization error 999. The training and reuse jobs were
paused. No validation-loss value, indexed split counts, or reopened archive is
available from this invocation. The GPU owner reproduced the CUDA failure
outside Galaxy. [Run evidence](../../../runs/evo2-finetuning/2026-12-29-explore-1/findings.md)

**Historical replacement reader pilot, 2026-12-29.** The pinned workflow completed all
four jobs from a fresh VM browser account. The exact S288C upload and two-step,
micro-batch-one settings were verified. The checker confirmed both archive links
and observed counts of 24 training, 6 validation, and 4 test sequences. The
independent probe staged and extracted the trained archive. Its command disabled
model-state restoration. Training and probe losses are separate snapshots. [Historical evidence](../../../runs/evo2-finetuning/2026-12-29-explore-2/findings.md)

**Corrected reader pilot, 2026-12-29.** The corrected four-job workflow passed all 16 saved-state checks. The probe applied model state from the newly trained archive, whose independently measured digest matched the job receipt. [Corrected evidence](../../../runs/evo2-finetuning/2026-12-29-explore-3/findings.md)

## 1. Question and reader

**Question:** Can I fine-tune the Evo2 1B checkpoint on my available GPU in
Galaxy, inspect the run, and keep a checkpoint that another job can use?

For a molecular biology PhD student familiar with Galaxy histories and FASTA,
the guide should follow NVIDIA's hardware-adaptation tutorial: prepare FASTA,
obtain a starting checkpoint, train, inspect loss, and save a checkpoint. It
should explain what these checks establish and link forward to variant
scoring, rather than making variant evaluation part of this first guide.
NVIDIA says its roughly one-hour example is insufficient for BF16 accuracy
recovery.

The pathway map in the model-tuning project places NVIDIA's Evo2 BRCA1
variant-scoring tutorial immediately after this guide; using a learner's own
measured variants is a later application. Protein and single-cell models are
separate branches with shared training and evaluation concepts.

The existing GTN genomic LLM fine-tuning lesson covers general model tuning;
this guide covers BioNeMo Evo2, GPU jobs, portable checkpoints, and the
distinction between training metrics and a biological score.

## 2. Draft metadata

```yaml
title: Fine-tune Evo2 1B in Galaxy
level: Advanced
time_estimation: 2H # unverified; container and checkpoint transfer may dominate
questions:
  - Can I run Evo2 fine-tuning on a Galaxy GPU destination?
  - How can I inspect and reuse the resulting checkpoint?
objectives:
  - Prepare genomic FASTA as indexed train, validation, and test datasets
  - Run a GPU workflow from a traceable starting checkpoint
  - Locate and reuse the saved checkpoint in Galaxy
  - Explain the limits of a short validation-loss trace
tags: [machine-learning, genomics, gpu, model-tuning]
draft: true
```

## 3. Data and provenance

**Candidate guide FASTA:** *Saccharomyces cerevisiae* S288C reference
assembly R64, RefSeq `GCF_000146045.2`, 16 nuclear chromosomes plus
mitochondrial sequence. The [NCBI BioProject](https://www.ncbi.nlm.nih.gov/bioproject/128/)
attributes the reference to the Saccharomyces Genome Database and cites its
sequence papers. The [compressed FASTA](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/GCF_000146045.2_R64_genomic.fna.gz)
is 3,843,460 bytes; NCBI's `md5checksums.txt` gives
`88c38b957b721dfc50e6c4df03b6242e`. I independently downloaded it and
found SHA-256 `1ec41f951b35f2752d5065edeafe6972455609d4383fb36dae12519a60b27a73`,
17 records, and 12,157,105 bases. The record accessions span
`NC_001133.9` through `NC_001148.4` plus mitochondrial `NC_001224.1`.
Reuse terms for this specific reference remain unverified: NCBI says some
submitters may claim rights in deposited data. The guide can link to the
source without redistributing the FASTA. The original NVIDIA tutorial uses human
chromosomes 20, 21, and 22. BioNeMo preprocessing of this yeast FASTA passed
in the pinned container, producing indexed splits for 34 sequences after
reverse-complement augmentation. Training on those splits remains unverified.
No biological comparison between these genomes is implied. The yeast FASTA
is a possible small public input for teaching the mechanics of fine-tuning;
it is not evidence that the resulting checkpoint scores BRCA1 variants well.
The later BRCA1 application guide requires its own matching reference and
assay data.

**Starting checkpoint:** NVIDIA's tutorial uses
`hf://arcinstitute/savanna_evo2_1b_base` and converts it to NeMo2 format.
The Hugging Face API reports revision
`7217626d9f843e1830a5de1f5209c046570b6856`, Apache-2.0 terms, a
2,711,440,072-byte `.pt` file, and SHA-256
`7bb731473c99db72aba34e7b0df443f2f422e12b0669bea6d78415dc87057a08`
(checked 2026-12-28). The wrapper downloads this revision and checks the
digest. The converted checkpoint was produced in the pinned container and
passed a Galaxy tool test. Its tar archive is approximately 2.1 GB.

**Training setup:** one GPU with approximately 45 GB memory in NVIDIA's
example, Evo2 1B, 8,192-token sequences, micro batch size 2, 100 steps.
These are sourced settings, **not** results from this project.

## 4. Reader route and checks

The table below records the existing GPU smoke-test route. A reader-facing
run and state checks remain to be performed before the guide is ready.

| Section | Reader action and idea | Expected evidence, all unverified here | Likely mistake and question |
| --- | --- | --- | --- |
| Prepare | Import the genome FASTA; inspect headers and record count. Identify which records could be related before a random split. | A green FASTA dataset with more than three records; source URL in provenance. | Importing a compressed file as text or using one FASTA record. Why does record count matter? |
| Convert and run | Supply FASTA to the workflow; inspect the proposed 100 steps and micro batch size before launch. The first step downloads and converts a pinned public model. | `evo2_convert`, `evo2_prepare`, then `evo2_train` jobs, with starting checkpoint, source manifest, indexed data, command, metrics, and final checkpoint outputs. | Repeating a multi-GB conversion on every run without accounting for storage. Which dataset is the starting checkpoint? |
| Verify portability | Inspect the workflow outputs and the `evo2_probe` step that reopens the trained checkpoint for one GPU update without saving another archive. | A successful second Galaxy job that reads the saved archive rather than a host path; its command and metrics are saved as datasets. This passed in the synthetic Planemo workflow test but remains unverified on the reader's server. | Treating a green training job as proof the checkpoint is retrievable. Can another job consume it? |
| Interpret | Plot training and validation loss, and compare their roles. Run a checkpoint consumer if one is ready. | Readable metric table and a successful checkpoint consumer job. A biological score requires a separate held-out benchmark. | Claiming that a declining training loss proves biological performance. What evidence is still missing? |
| Your turn | Re-run with a changed step count from the same pinned model revision, then compare the two histories. | Two traceable checkpoint outputs, equal source revisions, and distinct command/metric records. | Assuming job reuse happened without checking the histories. What changed, and which conclusion survives? |

## 5. What a result can show

A successful Galaxy job and retrievable checkpoint show that data staging,
container, GPU, and output staging worked. A validation loss reports fit on
held-out sequence slices under this split. It does not establish BRCA1 variant
effect prediction or BF16 robustness. NVIDIA's BRCA1 AUC threshold belongs
to its separate scoring procedure, so the guide must either run that
procedure on both starting and tuned checkpoints or omit the accuracy claim.

## 6. Tools and server

- Local experimental wrappers: `evo2_prepare`, `evo2_convert`,
  `evo2_train`, and `evo2_probe`, using the BioNeMo Framework `2.7.1`
  container. The first two have standalone Planemo tool tests on disposable
  Galaxy 26.1 with a GPU Docker destination; all four passed together in a
  workflow smoke test.
- Local Format 2 workflow: `evo2-finetuning.gxwf.yml`, with pinned conversion,
  preprocessing, training, and a checkpoint reuse probe. Its synthetic GPU
  Planemo smoke test passed
  on disposable Galaxy 26.1 (one test, four green jobs). A reader-facing
  exploratory run on the target server is **unverified**. Use local wrapper
  files until lab publication.
- GPU destination: a project Brev L40S with 46,068 MiB reported by
  `nvidia-smi`. Preprocessing and conversion have passed as Galaxy GPU jobs
  on that destination. Hackathon server deployment remains unverified.
- Public Galaxy server, exact version/build, `/api/configuration`, tool IDs,
  GPU destination, checkpoint quota, and permission to run large jobs are
  **unverified**. The guide stays a draft until readers have a suitable server.

## 7. Orbit route to investigate

The learner should choose a suitable GPU destination, verify the pinned model
revision and split settings in Orbit's proposed workflow run, and predict what
the validation loss can and cannot show before approving it. Orbit may run the
workflow and inspect its outputs, but the learner should decide whether the
split risks leakage and whether a short training trace supports the intended
claim. Uploading the workflow and large checkpoint archives may need Galaxy
API access through Orbit's shell; this has not been tried with these tools.
Use the same Galaxy state checks for the browser and Orbit routes. Do not
write the route until a saved guide run and checks exist.

## 8. Riskiest part first and open problems

1. Run the workflow, including training, and a second job that consumes the
   saved checkpoint.
2. Confirm the training metric table contains meaningful loss tags and the
   guide's expected observations against a retained Galaxy history.
3. Exercise a held-out input and verify the split is suitable for the
   question being taught.
4. Determine how the hackathon server will cache the converted model and
   stage multi-GB artifacts within its storage quota.
5. Point readers to BRCA1 scoring as a follow-on tutorial and keep its
   biological performance claims out of this guide.
6. Build state checks, replay, reader run, and independent reviews per the
   field-guide process. Add an Orbit route and page only after the guide's
   steps and checks are stable; `skills/orbit-page` requires a real run.

The model download exceeds this project's usual under-1 GB guide-data
preference. Make that cost explicit to readers and cache the converted
checkpoint at the hackathon Galaxy rather than asking each learner to convert
it independently.
