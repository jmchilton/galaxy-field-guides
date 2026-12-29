# Corrected Evo2 browser exploration

The isolated AWS Brev Galaxy ran 26.2.rc1 from `fe84c387a65aa249dfb8adf522ada0bf52cb0323`. Tool source was `22721ed551d116d893a68125e515e5a6adccf923`. The BioNeMo 2.7.1 image digest was `sha256:7d15abfbd648915c367ec14a1eef93d4aa40f3e346bacfe63c05f9269dabd678`. The browser used Playwright 1.66.1 on the VM. Only small sanitized evidence was exported.

The browser imported workflow release 0.2 from commit `09a9ae4bb1654f028034f11b4b506929486ab316`. It uploaded the verified plain S288C reference, checked Galaxy’s stored FASTA SHA-256, and started one invocation with two training steps and a micro-batch size of one. The launch guard required the intended history and disabled cached jobs. The first browser attempt timed out waiting for the history option. Read-only checks showed zero invocations and no forwarded request before the approved same-account recovery. The history option was still absent in the second attempt, and the native request passed the existing-history guard. [Browser departure](browser-departure.json)

The four jobs exited successfully. Galaxy reported 72 seconds for Convert, 25 for Prepare, 286 for Train and 101 for Probe. The interval from first job creation at 20:33:22.339137 UTC through the final job update at 20:41:31.011078 UTC was 488.672 seconds, including scheduling. [Galaxy timings](timings.json)

## Indexed data

| Split | Indexed sequences | Tokens |
| --- | ---: | ---: |
| Training | 28 | 19,216,848 |
| Validation | 4 | 2,033,528 |
| Test | 2 | 3,063,868 |

The independent count used the archive from Prepare job `f8233cc506970737`, history item 4. It checked the index lengths against the binary byte counts for each split. [Split counts](split-counts.json) · [Indexed archive binding](split-attestation.json)

## Training and probe

Train job `42372b3b7413fabe` received the converted checkpoint from item 2, HDA `e6c20acd3c5bd085`. Its stdout contained the NeMo “Restoring model weights from” and “Finished restoring from” messages for the staged checkpoint directory. These are the job’s own load and completion markers. The train job had no separate strict-application receipt.

Probe job `9451244443be8cc7` read Train’s archive, item 6 and HDA `7abc67cbfb1c11a9`. Item 11, **Evo2 model-state restore evidence on dataset 4 and 6**, is the probe’s JSON output HDA `3d92a74591130798`. The receipt reports model state restored, no optimizer restore, and one training step. The probe had no checkpoint output. Its archive digest matched an independently computed server-side SHA-256 of the exact 15,517,624,320-byte trained archive. [Exact restore JSON](restore.json) · [Archive attestation](archive-attestation.json) · [Job and HDA lineage](lineage.json)

| Job | History item | Logged step | Validation loss |
| --- | ---: | ---: | ---: |
| Train | 7 | 1 | 1.3097965717315674 |
| Probe | 9 | 0 | 1.3463068008422852 |

The two job-specific validation values are separate snapshots. Item 10 contains the resolved probe command. [Captured Galaxy state](state.json)

The corrected offline grader passed all 16 checks, including the exact graph, job versions, receipt, and independently bound archive and splits. [Grader output](corrected-checks.json) · [Offline grading input](relay-format.json)
