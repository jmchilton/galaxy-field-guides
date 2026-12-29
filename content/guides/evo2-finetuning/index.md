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
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training: []
edam_ontology: [topic_0091]
contributions: {}
maintainers: []
---

Can a second Galaxy job reopen a checkpoint saved by a short training run? You’ll use Evo2 1B, a DNA sequence model with about one billion parameters, and the S288C baker’s yeast reference. Fine-tuning updates the model from a specific starting revision. A checkpoint is an archive of the model state. You’ll inspect the validation loss and trace the archive sent to a separate Galaxy job.

Before downloading the reference, ask your Galaxy administrator whether your account can use a GPU job destination with the BioNeMo 2.7.1 container. The pilot used one NVIDIA L40S. It required `evo2_prepare` and `evo2_convert` at `2.7.1+galaxy0`, `evo2_train` at `2.7.1+galaxy1`, and `evo2_probe` at `2.7.1+galaxy2`. The two archives together occupied about 17.7 GB and stayed in Galaxy. Check your quota and the server’s extra working space for unpacking. [BioNeMo fine-tuning tutorial](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/fine-tuning-tutorial/)

The corrected example ran on an isolated Galaxy 26.2.rc1. Check with your administrator whether the listed tools are available on your server.

## 1. Upload the yeast reference

Use the exact reference below. Each FASTA record has a header and sequence. A fresh history makes it easier to follow the input from the upload to the probe.

1. <a id="s1.1"></a>Download the [compressed S288C reference FASTA](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/GCF_000146045.2_R64_genomic.fna.gz) for accession `GCF_000146045.2`.
2. <a id="s1.2"></a>Extract the gzip file to get `GCF_000146045.2_R64_genomic.fna`.
3. <a id="s1.3"></a>

   > **Tip:** The corrected browser trial used a pointer for **Create new history**. A keyboard alternative remains unverified.

   In Galaxy, click the plus sign (**Create new history**) at the top of the history panel.
4. <a id="s1.4"></a>Use the pencil icon (**Edit**) to name the history `Evo2 S288C reader exploration`, then click **Save**.

Opening **Upload from Computer** required a pointer in the browser trial. The file chooser and **Start** were then reachable by keyboard.

> **Likely mistake:** Automatic type detection may give the compressed reference the `fasta.gz` datatype.
>
> **Recovery:** Upload the extracted `.fna` file and choose the resulting `fasta` item for the workflow.

5. <a id="s1.5"></a>In the Activity Bar, click **Upload**, then **Upload from Computer**.
6. <a id="s1.6"></a>Choose the plain `.fna` file in **Browse Files**.
7. <a id="s1.7"></a>Click **Start** and wait for the new history item to finish. Expand the item, check its **format**, and write down its number.

   > **Expected result:** The history contains `GCF_000146045.2_R64_genomic.fna` with datatype `fasta`. This reference has 17 records and 12,157,105 bases.

## 2. Import and run the workflow

The workflow prepares the FASTA, converts the exact starting revision to a NeMo2 archive that BioNeMo can load and fine-tunes the model. A separate job, the **Evo2 checkpoint reuse probe**, then restores model state from the trained archive and runs one training step. Start the workflow once. Its four jobs handle the inputs, outputs, and probe within the same history.

1. <a id="s2.1"></a>Download [the Galaxy workflow](files/evo2-finetuning.gxwf.yml).
2. <a id="s2.2"></a>In the Activity Bar, click **Workflows**, then **Import**.

   > **Tip:** The **Upload file** card needed a pointer in the browser trial. The final **Import** button was reachable by keyboard.

3. <a id="s2.3"></a>In **Import Workflow**, click **Upload file** and choose the downloaded `.gxwf.yml` below **Browse for a file**. Click **Import**.

   > **Expected result:** Galaxy lists a workflow whose name starts with `Prepare FASTA and fine-tune Evo2 1B`.

4. <a id="s2.4"></a>On the imported workflow card, click the triangle (**Run workflow**).
5. <a id="s2.5"></a>In **Genome FASTA**, select the plain FASTA with the same history item number and filename that you just checked.
6. <a id="s2.6"></a>Replace the defaults in **Training steps** with `2` and in **Micro batch size** with `1`. The micro-batch size is the number of sequences the GPU handles together. Two training steps and one sequence per micro-batch keep this example short and limit GPU memory use.
7. <a id="s2.7"></a>

   > **Tip:** The corrected browser trial used a pointer to open **Workflow Run Settings**. A keyboard alternative remains unverified.

   Check that your reader history is still the current history. If you need to check the destination option, use the cog (**Workflow Run Settings**). If you see **Send results to a new history**, leave it off. If that option is absent, continue with the checked current history. Keeping input and output items together makes their numbers easier to match.

   > **Warning:** The workflow’s defaults are 100 training steps and a micro-batch size of two. Check both values before submitting the short worked example.

8. <a id="s2.8"></a>Click **Run Workflow** once. In **History Options**, choose **Show Invocations** and check for one invocation of this workflow in your reader history. Open it, choose **Inputs**, and confirm the FASTA with the item number you recorded, and wait for all four jobs to finish successfully. The corrected example took about eight minutes from job creation through completion. Queue time, conversion and checkpoint storage depend on the server.

   > **Warning:** If submission is uncertain, check **Show Invocations** before using **Run Workflow** again. If you cannot tell whether your first submission reached Galaxy, pause and ask the server operator to check.

   > **Expected result:** The history contains **Evo2 checkpoint source**, an indexed data archive and preprocessing manifest, the two checkpoints, training and probe metrics and commands, and a model-state restore evidence file.

## 3. Check the inputs and validation snapshot

Training updates the model using the training split. Validation loss measures next-token prediction error on batches drawn from the validation split. A single reported value describes that evaluation at one logged step. The test split is reserved for a later assessment.

1. <a id="s3.1"></a>Open `Evo2 checkpoint source` from the history using its eye icon. Check `revision` against the [pinned starting checkpoint](https://huggingface.co/arcinstitute/savanna_evo2_1b_base/tree/7217626d9f843e1830a5de1f5209c046570b6856).

   > **Expected result:** The manifest names `arcinstitute/savanna_evo2_1b_base` at revision `7217626d9f843e1830a5de1f5209c046570b6856`.

2. <a id="s3.2"></a>Open `Evo2 preprocessing manifest` with its eye icon. This file records the preparation settings. Find `source_fasta_records`, `valid_split` and `test_split`.

   > **Expected result:** The manifest lists 17 source records and configured validation and test split fractions of `0.05` each.

Preparation creates entries for the original sequences and their reverse complements, then writes an index so training can find stored sequences. BioNeMo assigns whole records of different lengths and keeps both orientations of each record in one split. Each indexed entry adds an end-of-document token. The table shows the independently counted tokens from the tested history. Assignment weights and a seed alone do not establish the exact membership. The holdout is within one S288C assembly. [Pinned preparation source](https://docs.nvidia.com/bionemo-framework/2.7.1/main/references/API_reference/bionemo/evo2/data/preprocess/#preprocess_generator)

| Split | Indexed sequences | Tokens |
| --- | ---: | ---: |
| Training | 28 | 19,216,848 |
| Validation | 4 | 2,033,528 |
| Test | 2 | 3,063,868 |

> **Question:** The manifest lists a validation fraction of `0.05`. About what fraction of the indexed tokens were assigned to validation in this run, and why does it differ from the setting?
>
> <details>
> <summary>Solution</summary>
>
> About 8.4%. Divide 2,033,528 by the sum of the three token counts. The realized fraction depends on which whole records land in validation and how long they are.
>
> </details>

3. <a id="s3.3"></a>Open the item whose name begins `Evo2 resolved training command` and check `--max-steps 2` and `--micro-batch-size 1`. Open `Evo2 training metrics` with its eye icon. Find the `val_loss` row and record its `step` and `value`.

   > **Expected result:** A three-column table with `metric`, `step` and `value`. The training job in this example reported a validation loss of about `1.310` at logged step `1`.

## 4. Trace the trained archive through the probe

First match the probe’s inputs to the outputs of this workflow. Then inspect the restore evidence to see which model state it loaded.

1. <a id="s4.1"></a>In the history, find `Evo2 1B NeMo2 checkpoint`, `Fine-tuned Evo2 checkpoint` and `Evo2 indexed data`. Note their history item numbers.
2. <a id="s4.2"></a>Find `Evo2 checkpoint reuse metrics`. Check that both input numbers in its name match your indexed data and fine-tuned archive.

   > **Expected result:** The pilot used items `4` and `6`. Extra uploads can shift those numbers. If either input points to a different item in your history, or the probe failed, you cannot use the job to verify that both inputs were staged.

3. <a id="s4.3"></a>Open `Evo2 checkpoint reuse command`. Find `--max-steps 1` and `--limit-val-batches 1`, which bound the training and validation checks. The command keeps restoration enabled and uses `--save-top-k 0` and `--no-save-last-checkpoint` to omit another archive.
4. <a id="s4.4"></a>Open `Evo2 checkpoint reuse metrics`. Record the `val_loss` step and value with the one-batch validation cap from the probe command.

   > **Expected result:** The corrected probe reported about `1.346` at logged step `0`. Note this value beside the training job’s snapshot.

5. <a id="s4.5"></a>Open `Evo2 model-state restore evidence`. Check the input item numbers in its name, then find `checkpoint_sha256`, `model_state_restored`, `optimizer_state_restored` and `training_steps`.

   > **Expected result:** The receipt identifies the staged archive bytes by `checkpoint_sha256`. The field `model_state_restored: true` records that the probe applied the saved model state. It used a fresh optimizer (`optimizer_state_restored: false`) and completed one step (`training_steps: 1`). For an independent digest check of your own run, ask your Galaxy operator to hash your trained archive. In the pilot, the operator separately hashed the trained archive and matched that digest to the receipt. [Pilot receipt](https://github.com/jmchilton/galaxy-field-guides/blob/main/runs/evo2-finetuning/2026-12-29-explore-3/restore.json) · [Independent archive digest](https://github.com/jmchilton/galaxy-field-guides/blob/main/runs/evo2-finetuning/2026-12-29-explore-3/archive-attestation.json) If the receipt is absent or the input numbers point to another archive, you do not have evidence of restoration of this checkpoint.

> **Question:** The probe’s validation loss is higher than the training job’s value. Which differences between the jobs affect how you compare the two readings? What would you need to judge whether tuning helped on a separate task?
>
> <details>
> <summary>Solution</summary>
>
> The training job gave `1.310` at its logged step `1`. The probe restored the model state and gave `1.346` at its logged step `0`. The training job accumulated four micro-batches per update and the probe used one. They used separate step counters. The probe capped validation at one batch and logged one validation timing row. The training job logged 20 validation timing rows. The logs do not identify which sequence windows were evaluated. A comparison on a separate task needs both checkpoints evaluated with the same held-out data and metric.
>
> </details>

## What you can and can't conclude

The source manifest identifies the starting model revision. In the corrected run, the training log recorded a model-state restore and the workflow saved a distinct trained archive. The probe’s input links and digest-bound receipt establish that the separate job restored the saved model state from that archive.

Report each validation snapshot with its job and step. Claims about target-task performance require a matched evaluation of both checkpoints.

## Use your own data

Use plain FASTA with at least three records. Check record headers and lengths, and decide which related records should stay together. The imported workflow form lets you choose the FASTA, training steps and micro-batch size. Changing the split fractions, seed, sequence length or gradient accumulation requires a different workflow. Three records meet the input minimum. Check the resulting splits before using them to evaluate the model.

The preprocessing manifest shows the configured fractions. Before using validation loss to assess another dataset, verify the realized split membership and usable token counts with the person who runs your Galaxy. If a split is empty or you cannot verify that related records stayed together, stop before interpreting validation loss. You can still use the archive links and restore receipt to check whether a second job in this Galaxy setup opened the saved model state.

| Tool | Settings to review |
| --- | --- |
| **Evo2 prepare FASTA** | Check the input FASTA records, the training, validation and test split fractions, and the split seed. The workflow fixes fractions of `0.90`, `0.05` and `0.05`, seed `12342` and splitting at runs of ambiguous bases off. |
| **Evo2 convert checkpoint** | Keep the starting model revision visible in the source manifest. Use model comparisons with a documented starting point. |
| **Evo2 fine-tune** | Check training steps, micro-batch size, sequence length, and gradient accumulation against the intended exercise and available GPU. The worked example used two steps, micro-batch size one, sequence length `8192`, and four accumulation batches. |
| **Evo2 checkpoint reuse probe** | Check that the input points to the trained archive from the intended history. Check the restore receipt before reporting that the probe loaded the intended model state for its single step. |

> **Your turn:** A colleague wants to share the trained archive and asks whether it performed better than the starting model on a separate evaluation. Write a short reply. Name the items that establish which archive was transferred to the probe. Say what result establishes weight restoration and what you would still need to compare the two models.
>
> <details>
> <summary>Check your answer</summary>
>
> Give the item number of the fine-tuned archive and of the successful probe whose input links match that archive and the indexed data. Name the starting archive too. In **Evo2 model-state restore evidence**, confirm `model_state_restored: true` and match the receipt’s archive to the one saved by training. Evaluate both checkpoints on the same held-out examples with a metric chosen for the task.
>
> </details>
