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

Can a second Galaxy job reopen a checkpoint saved by a short training run? You’ll use the S288C baker’s yeast reference and a pinned Evo2 1B starting model. A checkpoint is an archive of the model state. You’ll inspect one validation-loss value, then check which archive a separate job reopened.

Use a Galaxy server with the four BioNeMo 2.7.1 tools listed in this guide and a GPU destination. The example used one NVIDIA L40S. The starting and trained archives occupy about 2.2 GB and 15.5 GB, respectively. Ask your Galaxy administrator about quota and working space. Both archives can stay in Galaxy for this exercise. [BioNeMo fine-tuning tutorial](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/fine-tuning-tutorial/)

## 1. Upload the yeast reference

Use the exact reference below. The letters in the FASTA supply the sequence data, and each record has a header that identifies it.

1. <a id="s1.1"></a>Download the [compressed S288C reference FASTA](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/GCF_000146045.2_R64_genomic.fna.gz) for accession `GCF_000146045.2`.
2. <a id="s1.2"></a>Extract the gzip file to get `GCF_000146045.2_R64_genomic.fna`.
3. <a id="s1.3"></a>In Galaxy, click the plus sign (**Create new history**) at the top of the history panel.
4. <a id="s1.4"></a>Use the pencil icon (**Edit**) to name the history `Evo2 S288C reader exploration`, then click **Save**.

Opening **Upload from Computer** required a pointer in the browser trial. The file chooser and Start upload were then reachable by keyboard.

5. <a id="s1.5"></a>In the Activity Bar, click **Upload**, then **Upload from Computer**.
6. <a id="s1.6"></a>Choose the plain `.fna` file in **Browse Files**.
7. <a id="s1.7"></a>Click **Start upload** and wait for the new history item to finish.

   > **Expected result:** The history contains `GCF_000146045.2_R64_genomic.fna` with datatype `fasta`. This reference has 17 records and 12,157,105 bases.

   > **Likely mistake:** Uploading the compressed reference with automatic type detection can give `fasta.gz`.
   >
   > **Recovery:** Upload the extracted `.fna` file and choose the resulting `fasta` item for the workflow.

## 2. Import and run the workflow

The workflow prepares the FASTA, converts the pinned starting checkpoint and fine-tunes it. A separate job, the **Evo2 checkpoint reuse probe**, then reopens the trained archive and runs one update. Start the workflow once. Its four jobs handle the inputs, outputs, and probe within the same history.

1. <a id="s2.1"></a>Download [the Galaxy workflow](files/evo2-finetuning.gxwf.yml).
2. <a id="s2.2"></a>In the Activity Bar, click **Workflows**, then **Import**.

   > **Tip:** The **Upload file** card needed a pointer in the browser trial. The final **Import** button was reachable by keyboard.

3. <a id="s2.3"></a>In **Import Workflow**, click **Upload file** and choose the downloaded `.gxwf.yml` below **Browse for a file**. Click **Import**.

   > **Expected result:** Galaxy lists a workflow whose name starts with `Prepare FASTA and fine-tune Evo2 1B`.

4. <a id="s2.4"></a>On the imported workflow card, click the triangle (**Run workflow**).
5. <a id="s2.5"></a>In **Genome FASTA**, choose the plain FASTA from your current history.
6. <a id="s2.6"></a>Replace the defaults in **Training steps** with `2` and in **Micro batch size** with `1`. The micro-batch size sets how many sequences the GPU handles together before gradient accumulation.
7. <a id="s2.7"></a>Open the cog (**Workflow Run Settings**) and leave **Send results to a new history** off. The cog needed a pointer in the browser trial.

   > **Warning:** The workflow’s defaults are 100 training steps and a micro-batch size of two. Check both values before submitting the short worked example.

8. <a id="s2.8"></a>Click **Run Workflow**. Wait until all four jobs finish successfully. The tested run took about eight minutes after submission. Conversion and checkpoint storage depend on the server.

   > **Expected result:** The history contains **Evo2 checkpoint source**, an indexed data archive and preprocessing manifest, the two checkpoints, and training and reuse metrics and commands.

## 3. Check the inputs and validation snapshot

Training updates the model using the training split. Validation measures error on a separate split while you inspect the run. The test split is reserved for a later assessment.

1. <a id="s3.1"></a>Open `Evo2 checkpoint source` from the history using its eye icon. Check `revision` against the [pinned starting checkpoint](https://huggingface.co/arcinstitute/savanna_evo2_1b_base/tree/7217626d9f843e1830a5de1f5209c046570b6856).

   > **Expected result:** The manifest names `arcinstitute/savanna_evo2_1b_base` at revision `7217626d9f843e1830a5de1f5209c046570b6856`.

2. <a id="s3.2"></a>Open `Evo2 preprocessing manifest` and find `source_fasta_records`, `valid_split` and `test_split`.

   > **Expected result:** The manifest lists 17 source records and configured validation and test split fractions of `0.05` each.

The indexed FASTA entries include the original sequences and their reverse complements. The splitter assigns whole records, and record lengths differ. The configured fractions are inputs to the splitter. The table shows independently counted tokens from the tested history.

| Split | Indexed sequences | Tokens |
| --- | ---: | ---: |
| Training | 24 | 16,909,348 |
| Validation | 6 | 5,371,368 |
| Test | 4 | 2,033,528 |

> **Question:** The manifest lists a validation fraction of `0.05`. About what fraction of the indexed tokens were assigned to validation in this run?
>
> <details>
> <summary>Solution</summary>
>
> About 22%. Divide 5,371,368 by the sum of the three token counts. The realized fraction depends on which whole records land in validation and how long they are.
>
> </details>

3. <a id="s3.3"></a>Click the eye icon beside `Evo2 training metrics`. Find the row whose `metric` is `val_loss`, then read its `step` and `value`.

   > **Expected result:** A three-column table with `metric`, `step` and `value`. The training job in this example reported a validation loss of about `1.298` at logged step `1`.

## 4. Check that the trained archive reopened

1. <a id="s4.1"></a>In the history, find `Evo2 1B NeMo2 checkpoint` and `Fine-tuned Evo2 checkpoint`. Note their history item numbers.
2. <a id="s4.2"></a>Find `Evo2 checkpoint reuse metrics` and compare the numbers in its dataset name with the indices of the trained checkpoint and indexed data.

   > **Expected result:** The reuse metric dataset refers to the indexed data and the fine-tuned archive. In a fresh history these are items `4` and `6`.

3. <a id="s4.3"></a>Open `Evo2 checkpoint reuse command`. Find `--max-steps 1` and `--disable-checkpointing` in the command.
4. <a id="s4.4"></a>Open `Evo2 checkpoint reuse metrics` and find its `val_loss` row.

   > **Expected result:** The separate probe has its own step counter. The example’s probe reported about `5.621` at logged step `0` and created the reuse metrics and command. The trained archive is item `6`.

> **Question:** The two validation values came from jobs with different step counters. Which result tells you that the trained archive can be opened again?
>
> <details>
> <summary>Solution</summary>
>
> The separate probe completed with the fine-tuned archive as its input. Its success demonstrates that Galaxy reopened that archive and used it for the probe. The two loss values describe their individual jobs.
>
> </details>

## What you can and can't conclude

The source manifest identifies the starting model revision. The training job saved a new archive, and the successful reuse job read that specific archive. Together, these outputs document the model’s origin and its reuse in this Galaxy setup.

The training and probe validation values are separate snapshots. The training job used four gradient accumulation batches per update and the probe used one. The probe also started from the archive produced by training and logged its own step counter. A claim about improvement on a target task needs a separate benchmark designed for that task.

## Use your own data

Before planning a new evaluation, decide which records should stay together and which examples need to stay independent. Document the realized split sizes. Leave the test examples aside while adjusting settings.

| Tool | Settings to review |
| --- | --- |
| **Evo2 prepare FASTA** | Check the input FASTA records, the training, validation and test split fractions, and the split seed. The example used fractions of `0.90`, `0.05` and `0.05` and seed `12342`. |
| **Evo2 convert checkpoint** | Keep the starting model revision visible in the source manifest. Use model comparisons with a documented starting point. |
| **Evo2 fine-tune** | Check training steps, micro-batch size, sequence length, and gradient accumulation against the intended exercise and available GPU. The worked example used two steps, micro-batch size one, sequence length `8192`, and four accumulation batches. |
| **Evo2 checkpoint reuse probe** | Check that the input points to the trained archive from the intended history. The probe here reopens that archive for one update with checkpoint saving disabled. |

> **Your turn:** In your history, trace the reuse metrics to the checkpoint the probe read. If a colleague points to the starting archive as proof that training produced a reusable archive, which history items would you show them?
>
> <details>
> <summary>Check your answer</summary>
>
> Show the fine-tuned checkpoint, then the reuse metrics whose inputs include that checkpoint and the indexed data. The starting archive identifies the input to training. The trained archive and the successful probe show what training saved and what Galaxy reopened.
>
> </details>
