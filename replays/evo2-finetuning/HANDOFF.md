# Evo2 replay handoff

This replay is pinned to corrected companion release `0.2`, workflow source `09a9ae4bb1654f028034f11b4b506929486ab316`, and the exact compiled graph observed in explore-3. The probe is `2.7.1+galaxy2`. Its receipt appeared as **Evo2 model-state restore evidence on dataset 4 and 6**, item 11 in that history. The replay identifies the indexed and trained items from the current history before checking the receipt title. [Corrected exploration](../../runs/evo2-finetuning/2026-12-29-explore-3/findings.md)

The settings recovery uses the same-history checkbox when it is visible. The exact request guard requires one reference HDA, two training steps, a micro-batch size of one, no caching, and the existing history. It reserves the launch once before forwarding. The mode-0600 marker next to the private account file survives a restart or ambiguous response.

## Offline verification

Use a checkout containing the corrected guide and corrected checker for the read-only preflight. The private replay checkout’s earlier guide fails this check until the corrected guide is colocated.

```sh
uv run replays/evo2-finetuning/replay.py --preflight --guide-root "$EVO2_CORRECTED_CHECKOUT"
python3 replays/evo2-finetuning/test_replay.py
```

The fixture tests use an existing Playwright and PyYAML environment without launching a browser. They cover graph drift, default training caps, alternate history and tool routes, duplicate launch, a missing history checkbox, and an unrelated archive digest.

## Later replay slot

Run from a checkout with the committed corrected guide and checker. Use an approved isolated Galaxy, the exact tool versions, a fresh ordinary account, and the verified NCBI gzip. Use the pinned Jammy Playwright image at digest `sha256:5998689d6e9096a1dcf8340e960a35fe4369b933bc0746d0e1ec83348e084673`. The account file stays outside the checkout with mode 0600.

```sh
PLAYWRIGHT_BROWSERS_PATH=/ms-playwright uv run replays/evo2-finetuning/replay.py \
  --account "$EVO2_READER_ACCOUNT_FILE" \
  --approved-origin "$EVO2_ISOLATED_ORIGIN" \
  --galaxy-commit fe84c387a65aa249dfb8adf522ada0bf52cb0323 \
  --reference-gzip "$EVO2_REFERENCE_GZIP" \
  --private-screenshot "$EVO2_PRIVATE_DIR/training-val-loss.png" \
  --record YYYY-MM-DD-replay-1
```

When capture finishes, exit status 2 and a blocked run record mean the replay is awaiting an independent trained-archive hash. The browser has exited by then. The optional screenshot is private and excluded from the run. Inspect an existing launch marker or invocation before any new attempt.

The replay saves the exact probe JSON bytes, the job and HDA links, pinned executed tool versions, and split counts verified against the current indexed archive. The checkpoint archives stay in Galaxy. The operator’s independent archive attestation must contain `invocation`, `history`, `train_job`, `probe_job`, `trained_hda`, `trained_bytes`, and `sha256` from the fresh run.

```sh
uv run replays/evo2-finetuning/replay.py \
  --qualify "$EVO2_SAVED_REPLAY_FOLDER" \
  --archive-attestation "$EVO2_RESTORE_ARCHIVE_ATTESTATION" \
  --guide-root "$EVO2_CORRECTED_CHECKOUT"
```

Qualification reclassifies the saved replay only after the corrected grader accepts both attestations. The run record uses `server: local` and records the isolated AWS Brev Galaxy source. Browser navigation and output previews still need to be exercised in the approved replay.
