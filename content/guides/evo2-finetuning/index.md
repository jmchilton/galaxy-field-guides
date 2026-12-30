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
time_estimation: 30M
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
  - type: none
    title: A Galaxy account on a server with the four Evo2 tools and a GPU destination
  - type: none
    title: About 18 GB of history quota for the two checkpoint archives
  - type: none
    title: A mouse or trackpad for specific controls in steps 1.3, 1.5, 2.3, and 2.7
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training: []
edam_ontology: [topic_0091]
contributions: {}
maintainers: []
---

Fine-tuning a genomic foundation model in Galaxy only helps if you can trace the starting weights and reliably reopen the trained checkpoint in a later job. In this tutorial, you will fine-tune Evo2 1B—a DNA sequence model with about one billion parameters—on the *Saccharomyces cerevisiae* S288C reference genome using a short two-step workflow adapted from the [BioNeMo fine-tuning tutorial](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/fine-tuning-tutorial/). Along the way, you will check how the reference genome is partitioned into training, validation, and test splits, inspect the validation loss snapshot, and verify through a separate Galaxy job that the saved checkpoint archive can be restored.

Before you begin, check with your Galaxy administrator that your account can run the four Evo2 tools on a GPU destination supporting the BioNeMo 2.7.1 container. Because the starting and fine-tuned checkpoint archives stay in your Galaxy history and together occupy about 17.7 GB, confirm that you have at least 18 GB of available quota and that the server has scratch space to unpack them during training.

## 1. Upload the yeast reference

Start from a fresh history so every dataset number from upload through the final probe stays clear to trace. Download and decompress the exact S288C reference assembly below before uploading, because the preprocessing tool expects an uncompressed FASTA file.

Several Galaxy controls in this tutorial—**Create new history** ([step 1.3](#s1.3)), **Upload from Computer** ([step 1.5](#s1.5)), **Upload file** ([step 2.3](#s2.3)), and **Workflow Run Settings** ([step 2.7](#s2.7))—require a mouse or trackpad rather than keyboard-only navigation. The remaining file pickers and submission buttons can be operated from the keyboard.

1. <a id="s1.1"></a>Download the [compressed S288C reference FASTA](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/GCF_000146045.2_R64_genomic.fna.gz) for accession `GCF_000146045.2`.
2. <a id="s1.2"></a>Decompress the gzip archive on your computer to obtain the plain FASTA file `GCF_000146045.2_R64_genomic.fna`.
3. <a id="s1.3"></a>In Galaxy, click the plus sign (**Create new history**) at the top of the history panel.
4. <a id="s1.4"></a>Click the pencil icon (**Edit**) beside the history title, enter `Evo2 S288C fine-tuning`, and click **Save**.

> **Likely mistake:** If you upload the compressed `.fna.gz` archive directly, Galaxy's automatic type detection assigns the `fasta.gz` datatype, which the workflow will not accept as plain `fasta`.
>
> **Recovery:** Upload the decompressed `.fna` file instead and select the resulting `fasta` dataset for the workflow.

5. <a id="s1.5"></a>In the Activity Bar, click **Upload**, then **Upload from Computer**.
6. <a id="s1.6"></a>Click **Browse Files** and choose the decompressed `GCF_000146045.2_R64_genomic.fna` file.
7. <a id="s1.7"></a>Click **Start** and wait for the upload to turn green. Expand the new history item, check its **format**, and note its history item number.

   > **Expected result:** The history contains `GCF_000146045.2_R64_genomic.fna` with datatype `fasta`, covering 17 records and 12,157,105 bases.

## 2. Import and run the workflow

The companion workflow coordinates four jobs in one history. First, it indexes the yeast FASTA and converts the pinned starting revision of Evo2 1B into a NeMo2 archive that BioNeMo can load. Then it runs a short fine-tuning job and passes the trained checkpoint to a separate reuse-probe job that reloads the weights and runs one step. Submit the workflow once and let Galaxy manage the handoff between jobs.

1. <a id="s2.1"></a>Download [the Galaxy workflow](files/evo2-finetuning.gxwf.yml).
2. <a id="s2.2"></a>In the Activity Bar, click **Workflows**, then **Import**.
3. <a id="s2.3"></a>On the **Import Workflow** page, click **Upload file**, select the downloaded `.gxwf.yml` file under **Browse for a file**, and click **Import**.

   > **Expected result:** Galaxy lists a workflow whose name starts with `Prepare FASTA and fine-tune Evo2 1B`.

4. <a id="s2.4"></a>On the imported workflow card, click the triangle icon (**Run workflow**).
5. <a id="s2.5"></a>Under **Genome FASTA**, choose `GCF_000146045.2_R64_genomic.fna` with the history item number you noted in [step 1.7](#s1.7).
6. <a id="s2.6"></a>Set **Training steps** to `2` and **Micro batch size** to `1`. The micro-batch size is the number of sequences the GPU processes at once, so capping both values keeps this run short and limits GPU memory use.
7. <a id="s2.7"></a>Confirm that `Evo2 S288C fine-tuning` is still your active history so that input and output numbers stay in one place. If you want to verify the destination setting, click the cog icon (**Workflow Run Settings**) and make sure **Send results to a new history** is turned off (if that toggle is not shown, Galaxy will write to the active history).

   > **Warning:** The workflow defaults to 100 training steps and a micro-batch size of 2. Double-check that you changed them to `2` and `1` before clicking **Run Workflow**.

8. <a id="s2.8"></a>Click **Run Workflow** once. To confirm the submission, open **History Options**, choose **Show Invocations**, open the single invocation in your history, and check **Inputs** for the FASTA item number you recorded. Wait for all four jobs to finish, which takes about eight minutes once they start, depending on queue time and storage speed.

   > **Warning:** GPU jobs are expensive to duplicate. If the page does not immediately confirm submission, check **Show Invocations** before clicking **Run Workflow** again, and ask your Galaxy administrator if you still cannot tell whether the run started.

   > **Expected result:** The history gains ten workflow outputs: `Evo2 checkpoint source`, the indexed data archive and preprocessing manifest, both checkpoint archives, the training and probe metrics and commands, and the model-state restore evidence file.

## 3. Check the inputs and validation snapshot

Before looking at training metrics, verify what weights and sequences actually entered the model. During fine-tuning, Evo2 updates its weights on the training split and computes validation loss—the next-token prediction error on batches drawn from the validation split—at logged intervals, while holding the test split back for separate evaluation.

1. <a id="s3.1"></a>In your history, click the eye icon on `Evo2 checkpoint source` to view the manifest, and check `revision` against the [pinned starting checkpoint](https://huggingface.co/arcinstitute/savanna_evo2_1b_base/tree/7217626d9f843e1830a5de1f5209c046570b6856).

   > **Expected result:** The manifest identifies `arcinstitute/savanna_evo2_1b_base` at revision `7217626d9f843e1830a5de1f5209c046570b6856`.

2. <a id="s3.2"></a>Click the eye icon on `Evo2 preprocessing manifest` to inspect the preparation settings, and locate `source_fasta_records`, `valid_split`, and `test_split`.

   > **Expected result:** The manifest lists 17 source records and configured validation and test split fractions of `0.05` each.

During preprocessing, BioNeMo doubles each FASTA record by adding its reverse complement, appends an end-of-document token to every sequence, and writes a binary index for training. As described in the [BioNeMo preprocessing reference](https://docs.nvidia.com/bionemo-framework/2.7.1/main/references/API_reference/bionemo/evo2/data/preprocess/#preprocess_generator), whole records are assigned to splits with both orientations kept together. Because yeast chromosomes differ widely in length, the target fractions and random seed alone do not tell you which chromosomes landed in each split or how many tokens each split holds. All three splits also come from the same S288C assembly. For this reference genome, the 34 indexed sequences break down as follows:

| Split | Indexed sequences | Tokens |
| --- | ---: | ---: |
| Training | 28 | 19,216,848 |
| Validation | 4 | 2,033,528 |
| Test | 2 | 3,063,868 |

> **Question:** The manifest lists a validation fraction of `0.05`. Roughly what percentage of the indexed tokens actually went to the validation split, and why does that differ from `0.05`?
>
> <details>
> <summary>Solution</summary>
>
> About 8.4% (`2,033,528` divided by `24,314,244`, the sum of all three token counts). Because BioNeMo assigns whole chromosomes rather than slicing sequences to an exact base count, the realized share depends on which records fall into validation and how long they are.
>
> </details>

3. <a id="s3.3"></a>Open the dataset whose name begins with `Evo2 resolved training command` and confirm that it includes `--max-steps 2` and `--micro-batch-size 1`. Then click the eye icon on `Evo2 training metrics`, find the `val_loss` row, and note its `step` and `value`.

   > **Expected result:** A three-column table with `metric`, `step`, and `value`. With these settings, the training job reports a validation loss of about `1.310` at logged step `1`.

## 4. Trace the trained archive through the probe

Seeing a completed probe job in your history is not enough on its own: you need to confirm that it received the fine-tuned archive rather than the starting checkpoint, and that BioNeMo actually loaded the saved weights instead of initializing fresh ones. First match the probe's input numbers to your workflow outputs, then inspect its command and restore evidence.

1. <a id="s4.1"></a>In your history, locate `Evo2 1B NeMo2 checkpoint`, `Fine-tuned Evo2 checkpoint`, and `Evo2 indexed data`, and note their history item numbers.
2. <a id="s4.2"></a>Find `Evo2 checkpoint reuse metrics` and verify that the two input dataset numbers in its name match your `Evo2 indexed data` and `Fine-tuned Evo2 checkpoint` items.

   > **Expected result:** In a fresh history with no extra uploads, those input numbers are `4` and `6`, though any additional uploads shift them. If either number points to a different dataset, such as the starting checkpoint, or if the probe job failed, this job cannot confirm that the trained archive was staged.

3. <a id="s4.3"></a>Open `Evo2 checkpoint reuse command` and check for `--max-steps 1` and `--limit-val-batches 1`, which cap the probe to one training step and one validation batch. The command keeps weight restoration enabled while passing `--save-top-k 0` and `--no-save-last-checkpoint` so the probe does not write another large checkpoint archive.
4. <a id="s4.4"></a>Open `Evo2 checkpoint reuse metrics` and record the `val_loss` step and value alongside the one-batch validation cap from the probe command.

   > **Expected result:** A table reporting a `val_loss` of about `1.346` at logged step `0`. Keep this reading paired with the training job's snapshot from [step 3.3](#s3.3).

5. <a id="s4.5"></a>Open `Evo2 model-state restore evidence`, confirm that the input item numbers in its name match your indexed data and fine-tuned archive, and locate `checkpoint_sha256`, `model_state_restored`, `optimizer_state_restored`, and `training_steps`.

   > **Expected result:** A JSON receipt giving the SHA-256 digest of the staged archive in `checkpoint_sha256`, `model_state_restored: true` (showing the probe applied the saved weights), `optimizer_state_restored: false` (showing it started with a fresh optimizer), and `training_steps: 1`. If you need an independent hash check on your own run, ask your Galaxy administrator to compute the SHA-256 digest of your `Fine-tuned Evo2 checkpoint` archive and compare it with `checkpoint_sha256`. If this receipt is missing or its input numbers point to another archive, the run does not confirm that your fine-tuned weights were restored.

> **Question:** The probe's validation loss (`1.346`) is slightly higher than the training job's reading (`1.310`). What differences between the two jobs prevent a direct comparison, and what would you need to tell whether fine-tuning improved performance on a biological task?
>
> <details>
> <summary>Solution</summary>
>
> Several settings differ between the two readings. The training job logged `1.310` at step `1` while accumulating four micro-batches per update and logging 20 validation timing rows, whereas the probe logged `1.346` at step `0` with one micro-batch per update, its own step counter, and validation capped at a single batch (one validation timing row). Neither log records which exact sequence windows were evaluated. To judge whether fine-tuning helped on a downstream task, you must evaluate both the starting and fine-tuned checkpoints on the same held-out dataset using a task-specific metric.
>
> </details>

## What you can and can't conclude

**You can conclude:**

- **Traceable starting weights:** The checkpoint source manifest pins the base model to `arcinstitute/savanna_evo2_1b_base` at revision `7217626d9f843e1830a5de1f5209c046570b6856`, and the workflow produces a distinct fine-tuned archive from that starting point.
- **Verified weight handoff between jobs:** When the probe's input numbers match your fine-tuned archive and `Evo2 model-state restore evidence` records `model_state_restored: true` alongside `checkpoint_sha256` and `training_steps: 1`, a separate Galaxy job loaded the saved model weights and completed a training step with a fresh optimizer.
- **Job-specific validation snapshots:** Each `val_loss` table records next-token prediction error for its own job configuration and logged step (about `1.310` at training step `1` and `1.346` at probe step `0` in this reference run).

**You can't conclude:**

- **Improved biological accuracy:** Two training steps on a single yeast reference genome verify the Galaxy training and checkpoint-reuse workflow, not whether the tuned model outperforms the base checkpoint on a downstream biological task.
- **Equivalent validation conditions across jobs:** Because the training job and the probe differ in gradient accumulation (four micro-batches versus one), step counters, and validation batch limits (20 validation timing rows versus one), their `val_loss` numbers are not directly comparable.
- **Independent generalization across genomes:** All 34 indexed entries come from one *S. cerevisiae* S288C assembly, and whole-chromosome splitting changes the realized token share from the configured `0.05` fraction. Claiming downstream performance requires evaluating both the starting and fine-tuned checkpoints on the same held-out dataset with a task-appropriate metric.

## Use your own data

Supply an uncompressed FASTA file containing at least three records. Before running the workflow, inspect the record headers and lengths, and decide whether closely related sequences must stay in the same split to avoid data leakage. The imported workflow form lets you change only the input FASTA, training steps, and micro-batch size, so adjusting split fractions, the split seed, sequence length, or gradient accumulation requires editing a copy of the workflow in Galaxy.

Although three records satisfy the minimum input requirement, the preprocessing manifest reports only the configured split fractions rather than which records landed in each partition. Before interpreting validation loss on your own genome or sequence set, verify the realized split membership and usable token counts with your Galaxy administrator. **Stop before interpreting validation loss** if any split is empty or if you cannot confirm that related sequences stayed together. Even in that case, the dataset links and restore receipt still let you verify that a second GPU job in your Galaxy environment can reload a saved checkpoint.

| Tool | Settings to review |
| --- | --- |
| **Evo2 prepare FASTA** | Review your FASTA records, split fractions, and split seed. This workflow fixes training, validation, and test fractions at `0.90`, `0.05`, and `0.05`, uses seed `12342`, and leaves splitting at runs of ambiguous bases (`N`) turned off. |
| **Evo2 convert checkpoint** | Keep the starting model revision documented in `Evo2 checkpoint source` so any downstream comparison traces back to an exact base checkpoint. |
| **Evo2 fine-tune** | Match training steps, micro-batch size, sequence length, and gradient accumulation to your dataset and available GPU memory. This tutorial uses `2` training steps, micro-batch size `1`, sequence length `8192`, and `4` gradient accumulation batches. |
| **Evo2 checkpoint reuse probe** | Confirm that the probe input points to the fine-tuned archive from the intended history, and inspect `Evo2 model-state restore evidence` before reporting that the job restored those weights. |

> **Your turn:** A colleague wants to share your fine-tuned checkpoint and asks whether it outperforms the starting model on a separate evaluation. Write a short reply naming the history items that show which archive reached the probe, the receipt fields that confirm weight restoration, and what additional work is needed to compare the two checkpoints.
>
> <details>
> <summary>Check your answer</summary>
>
> Report the history item numbers for `Evo2 1B NeMo2 checkpoint`, `Fine-tuned Evo2 checkpoint`, `Evo2 indexed data`, and the completed probe outputs whose names reference your fine-tuned archive and indexed data. Cite `Evo2 model-state restore evidence` confirming `model_state_restored: true`, `training_steps: 1`, and a `checkpoint_sha256` matching the fine-tuned archive. Finally, explain that judging biological performance requires evaluating both the starting and fine-tuned checkpoints on the same held-out dataset with a metric chosen for the target task.
>
> </details>
