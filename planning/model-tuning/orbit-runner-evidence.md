# GTN Orbit CLI runner evidence

Worktree `/tmp/gfg-model-tuning`, branch `model-tuning-pathway`, based on `0503f75`.

## Contract

- The first key is `gtn/statistics/machinelearning`. The CLI reads `orbit/gtn/statistics/machinelearning/guided.yml`, where `guide` is the full key. The reader page uses the same turns at `/orbit/gtn/statistics/machinelearning/`.
- The runner and site share `src/lib/gtn-orbit-route.mjs`. It validates route identity, objectives from `objectives.yml`, turn uniqueness, referenced files, Galaxy grading, the checker, and reader page message order when `guided.md` is present. The site additionally requires the page and resolves the upstream GTN lesson. Both use the GTN segment pattern from `schemas/guide.mjs`, so uppercase and underscores such as `fine_tuning_protTrans` are preserved in GTN keys. The CLI still uses lowercase slug and route names for Field Guides.
- With `galaxy.grade: true`, the CLI calls route-adjacent `checks.py` with `--account` and `--save` for a fresh snapshot, or `--state` when regrading a saved snapshot. It reads the check results from `CHECKS_JSON`. A passing GTN result requires a saved state and at least one Galaxy check after skips. Legacy guide checkers are still found at `evals/<slug>/checks.py`.
- `mt-gtn-orbit` owns the lesson's checker and live evidence. The checker uses Galaxy job and dataset links to verify the training and prediction steps. It can score the prediction table against the lesson's fixed held-out labels from a saved snapshot.
- GTN `result.json` includes `execution` with `status`, `requested_stop`, `expected`, `completed`, `galaxy_checked` and `fingerprint`. Status is `complete`, `partial` or `interrupted`. A complete run can still lack Galaxy evidence, in which case the runner records the reason and reports a failed grade. The SHA-256 fingerprint covers the route, page, objectives, dependency manifest, checker, referenced input files, and shared capture and state helpers. The runner records it before starting. Regrading a GTN run requires matching source files, reads the saved state, and writes `regrade.json` alongside the original evidence.

## Verification

- `pnpm test:unit tests/unit/orbit.test.mjs tests/unit/orbit-runner.test.mjs tests/unit/docs.test.mjs` passed 161 tests. The new suite covers invalid and traversal keys, mixed-case GTN discovery, objectives, initial capture and saved-state regrading, failure without Galaxy evidence, and distinct complete, partial and interrupted runs. It rejects regrading after a page or checker edit or removal of the stop turn, and checks that a same-source regrade preserves the original result and transcript. The new CLI tests stub Docker, the Galaxy client and the Python checker.
- `pnpm orbit check` passed for seven Field Guide routes and the GTN counterpart. `pnpm orbit check gtn/statistics/machinelearning` passed independently. `pnpm orbit say sample-sheet-rnaseq swapped-labels` printed the alternate route. The GTN `say` command printed six turn IDs.
- The final pre-run route check computed `71928004b97d0ee586b5ade5c540c47b4b2f72dd82dde6d25a988467f17311d1` for the GTN lesson sources. Prettier passed for the runner, shared validator and unit test files. `git diff --check` reported no whitespace errors in the tracked runner and documentation changes.
- The initial worktree-wide check found comma-bearing GTN objective strings split across entries in `guided.yml`. The lesson owner fixed the YAML and the checks passed. The runner stayed frozen during the lesson owner's authorized partial run. That run used the earlier runner contract and stays in the runtime folder.
- Runner verification did not use Galaxy, Orbit allowance, a full build, or browser tests. The lesson owner's live run and real saved-state grading are separate evidence.

## Post-run robustness checks

- After the lesson owner released the live slot, the runner was updated to record a JSON diagnostic and `galaxy_checked: false` if its GTN checker report is unreadable or its saved state lacks a readable JSON object. The grader keeps writing the execution summary and exits with failure in these cases.
- Two offline stub regressions exercised a truncated checker report and a nonempty invalid state file paired with a passing checker report. Both persisted the expected unchecked summary. The targeted Orbit, runner and documentation suite passed 163 tests. `pnpm orbit check`, Prettier, `node --check scripts/orbit.mjs`, and `git diff --check -- scripts/orbit.mjs` passed.
- These checks used synthetic state. The post-run patch touched the CLI and its unit tests. The lesson owner's saved live artifacts and fingerprint inputs were preserved.
