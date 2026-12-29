# GTN Basics of machine learning in Orbit

## Source and scope

- On 2026-12-29 I read the complete published lesson and its Markdown source. The page identifies Anup Kumar, revision 17, publication on 2018-11-05, modification on 2026-09-23, and CC BY 4.0. [Published tutorial](https://training.galaxyproject.org/training-material/topics/statistics/tutorials/machinelearning/tutorial.html) · [GTN:T00270](https://gxy.io/GTN:T00270) · [Source at a6030bf](https://github.com/galaxyproject/training-material/blob/a6030bf5b135f2831a1e60183a32f5f6e009e30a/topics/statistics/tutorials/machinelearning/tutorial.md) · [License](https://creativecommons.org/licenses/by/4.0/)
- GTN teaches supervised classification with a labeled training table, a feature-only test table, and the same SVM tool for fitting and for prediction. Its example is breast-cell classification. The published test table has no true labels and the lesson stops at inspecting predictions. Its companion workflow uses the older SVM tool version 1.0.8.1. [GTN workflow](https://galaxyproject.github.io/training-material/topics/statistics/tutorials/machinelearning/workflows/machine_learning.html) · [GTN datasets](https://zenodo.org/records/1468039)
- The local draft uses original synthetic parcels with two measured features and a binary lane label. It preserves the LinearSVC train, load, and predict method and adds scoring from independently supplied exercise labels. The learner chooses data roles before seeing the configuration and scores the predictions before asking Orbit to compare them with the fixed lane-0 baseline. The truth table first appears after the predictions and deliberately uses a different row order. The two measurements together identify each parcel in this exercise.

## Local tool and API preflight

The local Galaxy 26.2.rc1 tool list initially had 286 tools and the exact SVM lookup reported it missing. t4c installed `bgruening/sklearn_svm_classifier`, revision `4aa3666b66fa`, and verified exact version `1.0.11.2`. This is the version used in the current GTN hands-on section. The source fallback at `43217348fe72` declares Python 3.9, Galaxy-ML 0.10.0, and the same tool version. Orbit 0.9.1 status reported a ready container and a present ChatGPT login. [Tool Shed revision](https://toolshed.g2.bx.psu.edu/view/bgruening/sklearn_svm_classifier/4aa3666b66fa) · [Classifier wrapper](https://github.com/bgruening/galaxytools/blob/43217348fe72/tools/sklearn/svm.xml) · [Dependency macros](https://github.com/bgruening/galaxytools/blob/43217348fe72/tools/sklearn/main_macros.xml)

In a fresh account during the approved slot on 2026-12-29, a single `tools/fetch` request imported both pasted TSVs. Galaxy returned their contents unchanged after about 10 seconds. Training took 121 seconds including first-run overhead, which was timed together with the tool job. Prediction took 12 seconds. The training job used the training item in both selectors, excluded `target` from the features, selected it for labels, and used random state 17. The successful prediction job read that job’s `h5mlm` output and the held-out feature table. The checker reads API-captured jobs and outputs to verify those links.

The three output headers were `width_offset_mm`, `height_offset_mm`, and `0`. The first three columns below are the Galaxy result in its original order. The last column comes from the separately supplied truth table, matched on the pair of measurements.

| Width offset (mm) | Height offset (mm) | Predicted class | Known class |
| --- | --- | --- | --- |
| -6 | -5 | 0 | 0 |
| 6 | 5 | 1 | 1 |
| -3 | -2 | 0 | 1 |
| 3 | 2 | 1 | 1 |
| -5 | -2 | 0 | 0 |
| -2 | -6 | 0 | 0 |

The model scored 5/6 (83.3%) and the always-0 baseline scored 3/6 (50%). The negative offsets `(-3, -2)` identify the missed manual review.

The final checker passed 22 of 22 checks against the captured API state. Flipping the missed prediction to `1` failed the score and missed-parcel checks. Substituting the training dataset ID for the held-out prediction input failed the lineage check while leaving the prediction table unchanged. Both changes were made to copies of the saved state.

`pnpm orbit check gtn/statistics/machinelearning` passed for the namespaced route, its objectives, and the Markdown message order.

## Partial Orbit run

During the approved 2026-12-29 slot, Orbit 0.9.1 with `openai-codex/gpt-6.2-sol` ran through `train`. All 9 learning checks passed. The three turns took 20, 63 and 128 seconds. Orbit recorded 909,469 tokens. The runner skipped Galaxy grading for this partial run, and the transcript and result remain in the runtime directory.

I read the partial transcript. Orbit explained the three types of learning before touching Galaxy, read back both pasted tables byte for byte, and proposed the exact pinned SVM with the correct train-only features, labels, headers, and random state. One shell command tried `python` before recovering with `python3`. The Galaxy training job reached `ok` after about 17 seconds, and Orbit verified the fitted `h5mlm` before stopping. No predictions or scores were revealed. The import message now names `python3` up front. The score message allows Galaxy reads and explicitly rules out starting another job.

## Full Orbit run and browser check

The 2026-12-29 full run completed all six turns on Galaxy 26.2.rc1 with Orbit 0.9.1 and `openai-codex/gpt-6.2-sol`. It passed 24 of 24 learning checks and 22 of 22 Galaxy checks, with no declines, failed calls, or errors. It took 393 seconds and Orbit counted 1,921,253 tokens. The run fingerprint matches the frozen lesson, route, dependencies, objectives, and checker. I reran the checker on the saved Galaxy state and got the same 22 results. [Full run result](../../orbit/gtn/statistics/machinelearning/runs/2026-12-29-guided/result.json)

I read the whole transcript. Orbit verified both inputs, waited for each job approval, showed all six predictions without scoring them, and scored only after receiving the separate known labels. It independently checked the row pairs, then reported 5/6 (83.33%) for the model and 3/6 (50.00%) for the baseline. Its notebook said that tuning using these six parcels would require a fresh labeled test set for the final estimate. A script played the learner. [Full transcript](../../orbit/gtn/statistics/machinelearning/runs/2026-12-29-guided/transcript.md)

After the Orbit process exited, I opened its exact **Parcel predictions** link in Chromium on the local Galaxy. Signed out, the browser loaded the page with HTTP 200 and showed neither the rows nor a request to sign in. After signing in with the run account, opening the same link displayed all six rows. The learner page directs readers to sign in to the same Galaxy account before opening the link.

The site owner verified the complete-run status and conversation link on the real built GTN counterpart. The page reported Orbit 0.9.1, Galaxy 26.2.rc1, 24 of 24 answer checks, and 22 of 22 Galaxy checks. Axe passed on the counterpart and the real draft pathway. The GTN source and pathway return links passed the browser checks. [Site evidence](site-evidence.md)

## Risks and evidence still needed

- Orbit must submit the paste through `tools/fetch`. Its `run_tool` cannot submit `__DATA_FETCH__`. The API preflight and the partial Orbit run both verified the pasted data.
- A proposal with correct text can select the wrong dataset. The learner checks the input names, and the checker confirms job provenance. A model artifact alone cannot show what went into it.
- Orbit can show the wrong labels or calculate the wrong score even when the history is correct. Read the transcript for result timing and interpretation, and compare the score with the independently matched Galaxy rows above.
- The tiny example illustrates evaluation. The scores do not estimate real sorting performance.
- No person has followed the prompts. The page remains a draft.
