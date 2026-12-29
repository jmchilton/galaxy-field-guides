---
title: Trace an Evo2 checkpoint with Orbit
tease: After one guarded Galaxy run, use Orbit to trace its yeast input, indexed data, validation loss and saved checkpoint.
draft: true
---

Can a second Galaxy job reopen a trained checkpoint? Use the [click-by-click Evo2 guide](/guides/evo2-finetuning/) for the manual work. Orbit helps you read the evidence afterward. You will compare the splits and decide what the two validation snapshots support.

This exercise uses the pinned S288C baker’s yeast reference in one dedicated Galaxy history. The recorded connected pilot inspected a completed run. The final check repeated the conversation against that same saved Galaxy state. For a new Galaxy run, you need a trusted request guard and an authorized GPU destination. You can also use the [saved reader example](#saved-reader-example) in a disconnected Orbit session.

## Saved reader example

For a disconnected walkthrough, open the receipt below and copy the JSON into a plain text file named `evo2-receipt.json` in your Orbit working folder before sending the first message. Keep Galaxy disconnected. The receipt comes from an earlier S288C run and uses short aliases for its datasets and invocation. It contains split counts and loss values. Leave those sections for the relevant turns.

Skip the live Galaxy sign-in, workflow import, current-form comparisons, submission and relay setup. Start with the first Orbit message under **Predict what the splits will show**, then send the remaining messages in order.

<details>
<summary data-copy-context="the saved reader receipt">Show the example receipt</summary>

```json
{
  "evidence_type": "saved reader example",
  "source": "runs/evo2-finetuning/2026-12-29-explore-2/",
  "history": "dedicated reader history",
  "workflow": {
    "label": "Prepare FASTA and fine-tune Evo2 1B",
    "source_release": "0.1",
    "source_sha256": "fe7434a9666b2c331143ce950ec43cb3ba14ce46bc1adfaf4bf721a842c68900",
    "invocations": 1,
    "invocation_state": "completed",
    "inputs": {
      "Training steps": "2",
      "Micro batch size": "1"
    },
    "imported_version": 0,
    "invoked_version": 0,
    "genome_fasta_input_alias": "reader S288C FASTA"
  },
  "genome_fasta": {
    "name": "GCF_000146045.2_R64_genomic.fna",
    "format": "fasta",
    "bytes": 12310392,
    "plain_sha256": "fe42735d3e6242f8c40b457a232940e34ef15eb4502717e54a34ed118face4c1",
    "dataset_alias": "reader S288C FASTA"
  },
  "job_states": {
    "convert": "ok",
    "prepare": "ok",
    "train": "ok",
    "probe": "ok"
  },
  "preparation": {
    "source_fasta_records": 17,
    "configured_validation_fraction": 0.05,
    "configured_test_fraction": 0.05,
    "indexed_data_alias": "prepare indexed data",
    "realized_splits": {
      "training": {
        "indexed_sequences": 24,
        "tokens": 16909348
      },
      "validation": {
        "indexed_sequences": 6,
        "tokens": 5371368
      },
      "test": {
        "indexed_sequences": 4,
        "tokens": 2033528
      }
    }
  },
  "starting_checkpoint": {
    "revision": "7217626d9f843e1830a5de1f5209c046570b6856",
    "source_file_sha256": "7bb731473c99db72aba34e7b0df443f2f422e12b0669bea6d78415dc87057a08"
  },
  "input_links": {
    "train": {
      "indexed_data": "prepare indexed data",
      "checkpoint": "convert starting archive"
    },
    "probe": {
      "indexed_data": "prepare indexed data",
      "checkpoint": "train saved archive"
    }
  },
  "probe": {
    "max_steps": 1,
    "disable_checkpointing": true,
    "output_ports": ["metrics", "resolved_command"],
    "micro_batch_size": 1,
    "grad_acc_batches": 1
  },
  "validation_snapshots": [
    {
      "job": "train",
      "metric": "val_loss",
      "step": "1",
      "value": "1.297827959060669"
    },
    {
      "job": "probe",
      "metric": "val_loss",
      "step": "0",
      "value": "5.620620250701904"
    }
  ],
  "saved_checks": {
    "passed": 15,
    "total": 15
  },
  "invocation_alias": "reader invocation 1",
  "training": {
    "max_steps": 2,
    "micro_batch_size": 1,
    "grad_acc_batches": 4,
    "disable_checkpointing": false
  }
}
```

</details>

## Predict what the splits will show

The workflow prepares training, validation and test data from the reference. Which split can change the model? Which can tell you how the run went as it progressed? Would setting the validation fraction to 5% assign exactly 5% of indexed tokens?

> <details>
> <summary>Check your reasoning after you have made a prediction</summary>
>
> Training updates the model. Validation measures loss on separate input during the run. Test data are reserved for a later evaluation. The splitter assigns whole records, so the share of indexed tokens depends on which record lengths land in each split.
>
> </details>

```orbit
plan
```

Orbit should explain the roles of the splits while leaving the counts for you to inspect later.

## Check the planned run

For the saved reader example, skip the Galaxy form and the workflow checks in the table. Go straight to the Orbit message below.

Sign in to your dedicated account in Galaxy. Follow the upload and import steps in the [reader guide](/guides/evo2-finetuning/) and stop before **Run Workflow**.

The operator’s guard checks the exact [companion workflow](/guides/evo2-finetuning/files/evo2-finetuning.gxwf.yml), its imported version, and the plain `GCF_000146045.2_R64_genomic.fna` Galaxy dataset in your current history. Compare these fields before you submit:

| Field | Value to accept |
| --- | --- |
| Workflow source | `evo2-finetuning.gxwf.yml`, SHA-256 `1741fb1cce719cf5db2a29a4686ddac013eb6e40b16f3f31e66546cef848964a` |
| Genome FASTA | The verified plain `fasta` item in this history, SHA-256 `fe42735d3e6242f8c40b457a232940e34ef15eb4502717e54a34ed118face4c1` |
| Training steps | `2` |
| Micro batch size | `1` |
| Destination | The same dedicated history |
| Number of invocations | Exactly one, with batching off |

For a connected review, use your operator’s checked workflow and input receipt. Orbit matches it to the admitted run before reporting the verified hashes.

```orbit
preflight
```

For the saved reader example, compare Orbit’s summary with the receipt’s historical workflow hash and version, FASTA hash and alias, and recorded training steps and micro-batch size. For a Galaxy run, compare the summary with the trusted guard and the current form. If the exact workflow or dataset identity is unavailable, leave the run unsubmitted.

## Submit once, then hand off

For the saved reader example, go straight to the Orbit message below. Check the invocation alias and job states against the receipt afterward.

In Galaxy, use **Run Workflow** once through the trusted request guard. The guard compares the actual request with the approved history, imported workflow version, FASTA item and two parameter values before it lets the request through. If submission is uncertain, check the history’s invocations with the operator before doing anything else.

When all four jobs have finished, take the resulting invocation link to Orbit. For a connected review, open Orbit desktop’s **Preferences** from the Galaxy indicator in the footer. In **Galaxy**, enter the trusted read-only relay **URL** and its scoped **API Key** for your current account, history and invocation. Your normal Galaxy key stays with the operator or relay. Give Orbit the invocation link. The scoped connection serves the operator’s checked state and split receipt for that run.

```orbit
handoff
```

Check that you see one invocation with successful conversion, preparation, training and probe jobs. If Orbit cannot identify the run or a job did not succeed, record the discrepancy before continuing.

## Compare configured and realized splits

Read the preprocessing manifest in Galaxy or the `preparation` settings in the saved receipt. Predict whether the indexed token share in validation is above or below the configured share. Write your estimate before you compare it with the independently counted indexed data.

```orbit
splits
```

Your receipt or the operator’s verified counts should refer to the indexed archive made by this invocation. In the saved example, 5,371,368 of 24,314,244 indexed tokens land in validation, about 22%. Compare the realized share with the configured 5%.

## Trace the checkpoint archives

By name alone two checkpoint archives can look interchangeable. Before sending the message, look at the conversion and training outputs in Galaxy or their aliases in the receipt’s `input_links`. Which should a job that tests reuse read?

> <details>
> <summary>Check your choice</summary>
>
> A reuse probe should take the archive saved by training. The conversion output is the starting archive. Compare input and output links to verify staging. Claim weight restoration only when the run also records a successful model-state load from that archive.
>
> </details>

```orbit
lineage
```

Look for the source revision, the distinct archive links, and the indexed data shared by training and the probe. The corrected probe’s evidence records the archive hash, model-state restoration, optimizer-state status and step count. The historical example records the earlier probe and its `--disable-checkpointing` flag, which also disabled the weight-restoration path.

## Read the loss snapshots

In Galaxy, open **Evo2 training metrics** and **Evo2 checkpoint reuse metrics**. For the saved reader example, read the two `validation_snapshots` in the receipt. For each `val_loss` row, record the job, logged step and value.

```orbit
snapshots
```

Compare the returned rows with your own notes. The two jobs have their own step counters.

> **Your turn:** A colleague sees the two loss values and says they measure progress on a target task. Write a short reply. Say what the archive links establish, what would demonstrate weight restoration and which evidence would let you compare performance on that task.
>
> <details>
> <summary>Check your reply</summary>
>
> A separate job staged the archive produced by training. Its input link identifies that archive. A successful model-state load from that exact archive would establish weight restoration. Each loss is a snapshot for its own job and validation data at its own logged step. A target-task comparison needs independent test data, a relevant metric and a fair baseline.
>
> </details>

```orbit
limits
```

Read the local notebook and compare it with your reply. Keep the invocation and checkpoint lineage with the reported snapshots.
