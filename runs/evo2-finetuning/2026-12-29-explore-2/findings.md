# Replacement GPU reader exploration

The replacement ran Galaxy 26.2.rc1 at `fe84c387a65aa249dfb8adf522ada0bf52cb0323` with the same tool and workflow pins as [explore-1](../2026-12-29-explore-1/findings.md). The GPU owner verified synchronized CUDA in the exact BioNeMo 2.7.1 image after moving the image store to NVMe. The approved VM browser used Playwright 1.66.1 in the official Jammy image at digest `sha256:5998689d6e9096a1dcf8340e960a35fe4369b933bc0746d0e1ec83348e084673` and contacted Galaxy on the VM’s own loopback interface.

## Browser attempts before submission

The shared-host browser registered and imported the pinned workflow through the forwarded port 18264. It reached Paste/Fetch data and timed out before the explicit Type control. A separately approved local-file attempt reached Upload and timed out waiting for Browse Files. Both attempts left the same verified empty history with no workflow invocation. The shared host had no free swap when the first timeout was investigated. The logs show that the controls were not available to the script before its deadlines.

The approved VM browser used a new ordinary account created through **Register here.** and a new import of the pinned workflow. The first plain-file script stopped before creating a history, with the message `Create the exploration history first`. I corrected the branch and confirmed zero invocations before continuing in the same fresh account. The resumed browser selected **Upload from Computer**, used the file chooser, and submitted the staged FASTA. [Control labels and keyboard observations](labels.md)

## Verified input and request

The source is the [pinned NCBI RefSeq R64 gzip](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/GCF_000146045.2_R64_genomic.fna.gz). The independently checked compressed SHA-256 is `1ec41f951b35f2752d5065edeafe6972455609d4383fb36dae12519a60b27a73`. Its decompressed FASTA and the VM staged copy had SHA-256 `fe42735d3e6242f8c40b457a232940e34ef15eb4502717e54a34ed118face4c1`. Galaxy’s uploaded `fasta` had those same bytes and hash, with 17 records and 12,157,105 bases. Galaxy recorded the local file upload. The independently verified checksum ties it back to the NCBI reference URL.

The workflow import matched SHA-256 `fe7434a9666b2c331143ce950ec43cb3ba14ce46bc1adfaf4bf721a842c68900` and the pinned versions of all four tools. The native browser request guard verified the exact Galaxy dataset and history, two training steps, and a micro-batch size of one. Galaxy recorded one invocation, `e24f166a4314c96d`, and the same two input parameter values.

## Indexed splits

The prepare job succeeded. The independent checker read the small indexed-data archive on the VM. It counted the per-sequence lengths in each Megatron index and verified that their sums match the corresponding binary sizes for the one-byte token dtype.

| Split | Indexed sequences | Tokens |
| --- | ---: | ---: |
| Training | 24 | 16,909,348 |
| Validation | 6 | 5,371,368 |
| Test | 4 | 2,033,528 |

The 34 sequences are consistent with the 17 source records and their reverse complements. The realized token counts differ from the configured split fractions. These are the observed counts for this run.

## Training and checkpoint reopening

All four Galaxy jobs completed successfully with exit code 0. The workflow jobs were created at 19:07:47 UTC. The 19:16:00 status poll was the first to report all four in `ok` state.

| Tool | Galaxy job | Observed outcome |
| --- | --- | --- |
| `evo2_convert` | `3a59406aeffb898d` | Produced starting checkpoint HDA `3a59406aeffb898d`, history item 2. The manifest verified the pinned model revision and source digest. |
| `evo2_prepare` | `6a862b22f0941caf` | Produced indexed data in history item 4 and the preprocessing manifest. |
| `evo2_train` | `7b453e5aea1dc793` | Read the starting checkpoint and the indexed data. Produced trained checkpoint HDA `6878e61dd24149b1`, history item 6, with metrics and the resolved command. |
| `evo2_probe` | `ee62460d94e890db` | Read the trained archive and the same indexed data. Completed its one-step probe with checkpointing disabled. Produced its own metrics and command. |

The VM browser displayed `val_loss` in the **Evo2 training metrics** dataset. The audit checked the exact rows in both saved Galaxy metric tables.

| Job | Metric | Logged step | Value |
| --- | --- | ---: | ---: |
| Training | `val_loss` | 1 | 1.297827959060669 |
| Checkpoint reuse probe | `val_loss` | 0 | 5.620620250701904 |

These are separate validation snapshots, recorded by two jobs with different step counters and gradient accumulation settings. The successful probe demonstrates that its trained input archive reopened. The two values support no validation trend or downstream biological claim.

The GPU worker reported the following archive hashes and verified the source and persistent copies matched. The archives are held in the project’s persistent workspace. This repository contains state and proof records only.

| Archive | Bytes | SHA-256 |
| --- | ---: | --- |
| Starting checkpoint | 2,217,451,520 | `21deb0c0d6ae4b6b302fa4e4cc82f6e5b658d3dddfe6f06d127ef5a5712d1e80` |
| Trained checkpoint | 15,517,624,320 | `2449509e96a0498c4dffabd4c383531e5ab725490359bbe1162b47f697a7f1d3` |

[Stored Galaxy state](state.json) · [Verified lineage and metric snapshots](lineage.json) · [Independent split counts](split-counts.json)

## Follow-up science review

The completed probe consumed and unpacked the trained archive. Its pinned command disabled the trainer’s checkpoint callback and model-state restoration setup. The validation snapshot records a completed probe step. It does not establish that the probe used the trained weights. The original state, metric rows and verified archives are retained for the corrected probe. [Independent review](../reviews/2026-12-29-science-1.md) · [Pinned trainer source](https://docs.nvidia.com/bionemo-framework/2.7.1/main/references/API_reference/bionemo/evo2/run/train/)
