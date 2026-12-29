# First qualified BRCA1 pipeline check

The 2026-12-29 isolated BRCA1 pilot completed one fresh no-cache Galaxy invocation, `dd661fb57c7e8c5d`. The starting and tuned predictors and the CPU comparison report all exited 0. The ordinary account's immutable graph used the four independently verified stored inputs. The operator checked the executed job versions with the exact job records when the standard Galaxy job response omitted them. [Aggregate](brca1-pilot-aggregate.json) · [Frozen cohort and checkpoint pins](brca1-readiness.md)

| Evaluated archive | AUROC for the assay's loss-of-function class |
| --- | ---: |
| Starting | 0.7760771 |
| Briefly tuned on S288C | 0.7681406 |
| Tuned minus starting | −0.0079365 |

Each arm produced 79 finite reference-window means and 84 finite alternate-window means. The report joined 84 variants across both arms, including 42 loss-of-function and 42 other assay classifications. The paired score for the positive class is the reference mean log probability minus the alternate mean log probability. A separate verification reconstructed the expected joins from the pinned workbook. An independent pairwise AUROC calculation gave ties half credit and reproduced both values.

Both predictor jobs used the same digest-pinned BioNeMo 2.7.1 image on one L40S. The executed flags and installed source enabled FP8 for Hyena mixer projections and BF16 mixed precision. The verified GPU intervals ran in sequence with a 0.104-second gap. The starting predictor took about 114 seconds, the tuned predictor 152 seconds and the CPU report five seconds. Every job persisted tool version `2.7.1+galaxy1`. Precision evidence comes from the executed configuration and pinned implementation. The raw workbook and per-variant evidence stay private.

Use this balanced cohort to check the input roles, score joins and sign. The 84 variants form part of the full 3,893-variant panel. A full-panel result would be a separate retrospective analysis and would need its own protocol, checkpoint coverage and pretraining-exposure discussion.


## Private aggregate-only Orbit rehearsal

A separate six-turn draft taught how to interpret the paired result using the sanitized aggregate. The test ran against a static loopback fixture with empty readiness responses. The fixture had no upstream Galaxy, and the draft ran no Galaxy checks. The unchanged first run completed all six turns and passed 31 of 32 learning checks. The plan answer asked what to hold fixed so that the checkpoint was the only intended change. It named the need to match measured variants and keep the task and scoring comparable. An independent reviewer judged that answer equivalent to the intended prompt. The original text check expected a narrower set of words.

The transcript audit found two local reads. The labels turn inspected a counts projection, and the result turn read the exact aggregate. No AUROC appeared before the result turn. The fixture counted 12 busy-job, 12 busy-invocation, six latest-job and one principal reads. It counted seven version reads, consistent with one host handshake and the installed Orbit version probe on each of six sessions. The fixture observed no denied requests. It did not record per-request attribution.

The BRCA1 reader and Orbit drafts remain outside the public pathway. This conversation checked the reading of the aggregate. A reader-accessible Galaxy, a saved-state grader and a verified live reader workflow still need separate evidence.
