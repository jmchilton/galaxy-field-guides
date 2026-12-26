<!-- Kept as Codex wrote it. The section "What we did" is ours. -->

> Reviewer: gpt-6.3-astra in Codex CLI 0.180.0, high effort, 2026-12-26. It read the files from its prompt and from GitHub, because its shell could not start.

## What we did

We checked each finding against the code, and all of them were right about it. We chose the smaller fix where a larger one would add more paperwork than protection. `docs/DECISIONS.md` has the reasons.

| Finding | Now |
|---|---|
| 1, 9 Runs | A literal run that passes needs the page, a browser and saved state. The checker writes the results, and `pnpm test` grades the state again. An exploratory run counts only without extra fixes, on a release, with saved state. **Not done:** a checker version, a list of covered steps and a field for the audit result. Grading again shows more, and the others would be typed by the agent they are about |
| 2 Approval | The page and the publishing rules use one function. An approval covers the literal run and the needed reviews, and ends when they change. **Open:** how a person proves it was them |
| 3 Deleted folders | A command writes only to a new folder, or to one that holds nothing but its own files |
| 4 Galaxy state | `scripts/galaxy/capture.py` saves jobs, sample sheets, workflow runs with reports, notebooks and several histories |
| 5 Failures | A failed run shows beside its server, and a failed replay at the top of the page. **Open:** scheduled replays |
| 6 Workflow tests | A test has to give inputs and assert something. `pnpm test:workflow` runs it with Planemo and ties the result to the exact workflow. This also covers workflows from elsewhere |
| 7 Checkers | `docs/EVALS.md` says to try the nearest wrong result, and to find the job before looking at whether it succeeded |
| 8 Reader | The reader's copy of the site has only the page, its pictures and its downloads. The three misses are fixed. The reader isn't locked in, and the docs say that an audit is no proof |
| 10 Fingerprints | They include the final task, FAQs in steps, checksums, tool revisions and workflow addresses. One function expands FAQs |
| 11 Reviews | Each has its own report and the version of its skill. The page gives plain counts instead of a 50% rule |
| 12 Claims | Evidence has to name a real file or a listed source, and not only assumptions. **Not done:** IDs for claims. Whether the evidence fits is for the science review |
| 13 Setup | `node scripts/preflight.mjs` names what is missing. Every check for a tool asks for its exact version. Tools can come from any GitHub repository |
| 14 Accessibility | The tests cover every draft and fail if a page isn't there |
| 15 Conversions | Code and picture names are compared exactly. The hub check lists what a real move still needs. **Not done:** separate expected facts for the OTTR chapter |
| Walkthrough | `AGENTS.md` has the advice that applies to any guide |

# Independent review of Galaxy Field Guides

Reviewed [commit `deb7066`](https://github.com/jmchilton/galaxy-field-guides/tree/deb7066).

**Verdict: let the two agents explore, but fix the evidence system before treating either guide as a demonstration that the process works.** The repository checks agreement between records much more thoroughly than it checks whether those records describe something that happened.

The most serious risk is ordinary agent behaviour. An agent can follow the documented process, produce plausible records, pass validation and leave important scientific or operational questions unanswered. Deliberate fabrication isn't necessary.

Goals 2, 23, 25–27 and 31–36 are particularly exposed. Some departures from the goals are documented in `docs/DECISIONS.md`, but documenting a proposed change doesn't settle it.

## Findings

Ordered by importance. **Defect** means the implementation permits a demonstrable failure. **Gap** means a promised capability is missing. **Judgment** marks a recommendation about the design.

### 1. A literal run can pass without meaningful evidence of execution

**Defect · High confidence · Goals 23, 32, 33**

[schemas/guide.mjs:306–365](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/schemas/guide.mjs#L306-L365) requires a passing literal run to have at least one successful check. It prohibits certain kinds of access, but doesn't require `browser` or `rendered-page`.

[check-guide.mjs:271–302](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/src/lib/check-guide.mjs#L271-L302) checks versions of tools and workflows that the run lists. Both lists default to empty.

Consequently, the following fields can belong to a passing literal record.

```yaml
access: [guide-files]
checks:
  - {check: History exists, passed: true}
tools: []
workflows: []
```

There is no requirement for saved state, reader notes, an audit result, coverage of every step, or even the existence of a checker. [tests/unit/evals.test.mjs:5–11](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/tests/unit/evals.test.mjs#L5-L11) discovers existing test files, silently skipping guides without one.

**Fix:** Require a machine-produced run record with saved state, checker version, check identifiers, step coverage, reader report and audit disposition. Regrade the saved state in CI. Reject missing required tools, workflow invocations and checker tests. Keep manual observations explicitly separate.

### 2. Human approval is a claim in an editable file

**Defect · High confidence · Goals 2, 14**

`checkApproval()` in [check-guide.mjs:351–390](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/src/lib/check-guide.mjs#L351-L390) checks the person's ID, fingerprint and dates. No repository mechanism establishes that the named person actually approved anything.

There is a second problem. [fingerprint.mjs:77–89](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/src/lib/fingerprint.mjs#L77-L89) excludes runs, reviews and agent records from the release fingerprint. Replacing evidence on the approval date doesn't invalidate the approval. Only the literal run and required reviews enter the date check.

Finally, `approvedBy()` in `status.mjs:65–73` omits the evidence-date check altogether. I reproduced an approval displayed as valid while `checkRelease()` reported it as too old.

**Fix:** Require an authenticated maintainer decision outside the content author's control, such as a protected GitHub review tied to the release commit. Bind the decision to a manifest of the evidence considered. Use one approval predicate for display and publishing.

### 3. The conversion command can delete an existing course

**Defect · High confidence**

[docs/OTTR.md:6–7](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/docs/OTTR.md#L6-L7) gives `../course` as an example destination.

[scripts/ottr.mjs:32](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/scripts/ottr.mjs#L32) executes:

```js
fs.rmSync(out, { recursive: true, force: true });
```

An agent following the example with an existing course can erase its contents before discovering that Quarto is missing or conversion fails.

`scripts/check-hub.mjs:78` similarly deletes the whole temporary section in the supplied checkout without checking whether it existed beforehand.

**Fix:** Generate into a newly created temporary directory. Refuse nonempty destinations unless they contain a marker identifying disposable output from this command. Copy only the generated chapter and its resources into an existing course. Give the hub check a unique temporary directory.

### 4. The shared Galaxy state format cannot establish either new guide's main result

**Gap · High confidence · Goals 4, 23, 33**

[scripts/galaxy/state.py:37–87](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/scripts/galaxy/state.py#L37-L87) selects one history by name. It saves dataset properties, collection paths, source URLs and tool IDs. It discards job identities, input connections, parameters and most collection metadata.

Yet `skills/review-galaxy/SKILL.md:15` instructs reviewers to compare settings with `state.json`.

For RNA-seq, the exporter can't establish which condition was attached to each file, which reference was submitted, or which invocation produced each result.

For notebooks, it can't establish that the notebook refers to the intended datasets, that extraction preserved the graph, or that the basal report refers to the second invocation.

An agent copying the workbook checker can get convincing counts while missing the very behaviour the new guide teaches.

**Fix:** Extend the exporter before writing either checker. Preserve stable relationships between histories, datasets, collection rows, jobs, parameter values, workflow revisions, invocations and report references. Add notebook-specific evidence separately. Test the exporter on deliberately mismatched relationships.

### 5. A public server known to have failed can still qualify a guide for publication

**Defect and maintenance gap · High confidence · Goals 27, 35**

[status.mjs:47–48](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/src/lib/status.mjs#L47-L48) returns the manually recorded server status whenever the literal verdict isn't `passed`.

`site-data.ts:88` translates `expected` into “Should work, not tried yet”.

I reproduced this sequence using the actual decision functions.

| Evidence | Result |
|---|---|
| Literal run fails on the only public server | Public verdict `failed` |
| Later literal run passes locally | Overall verdict `passed` |
| Public server remains marked `expected` | Displayed as untried |
| Publication server requirement | Satisfied |

Furthermore, `.github/workflows/check.yml` schedules link, version, upstream and compatibility checks. It schedules no Galaxy replays. There is no mechanism for opening a maintenance issue or marking a broken guide stale. Even a newer failed replay doesn't block publication.

**Fix:** Preserve explicit failed and blocked server statuses. Require another successful check or an explained resolution before restoring eligibility. Schedule replays against supported releases and assign an owner to failures. Implement a visible broken-guide state before publishing the first guide.

### 6. A workflow test containing no tests satisfies validation

**Defect · High confidence · Goals 23, 33, 36**

`checkDepends()` checks `fs.existsSync()` for a workflow test. `checkPublishing()` requires a test path only for locally stored workflows.

The repository's own [tests/unit/validate.test.mjs:580–600](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/tests/unit/validate.test.mjs#L580-L600) writes `[]` into the test file and calls this case “a good one”.

CI doesn't execute Planemo. A remote workflow can avoid even the file requirement.

This matters immediately because the RNA-seq outline requires a new companion workflow whose behaviour is unverified.

**Fix:** Validate nonempty, parseable tests with meaningful input and output assertions. Run them against the pinned workflow and record the results. Require equivalent evidence for external workflows. Include tests of incorrect inputs and scientifically wrong outputs.

### 7. The workbook checker accepts a single peak as two and can overlook failed reports

**Defect · High confidence · Goal 33**

[checks.py:95–135](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/evals/workbook-import/checks.py#L95-L135) calculates the second peak from the maximum in positions 58–68 and the minimum in positions 50–60.

Those intervals overlap. The supposed valley can come **after** the supposed peak.

I evaluated the same calculation on a triangular, single-peaked histogram:

```text
counts[i] = max(0, 16 - abs(i - 46))
```

| Measurement | Result |
|---|---:|
| Main peak | 46 |
| Supposed second peak | 1.5625% |
| Peak-to-valley ratio | 2.0 |
| Checker's thresholds | >1% and >1.4 |
| Actual number of peaks | 1 |

The checker also identifies a MultiQC report through its tabular statistics. In the saved exploratory state, deleting HTML dataset 68 leaves every input to that check unchanged. A newer failed result without parsed content is similarly skipped.

**Fix:** Require a local maximum with a preceding valley and subsequent decline. Test single peaks, shoulders and long tails. Identify the intended job and its outputs before filtering by success. Check the actual report and its relationship to the inputs.

### 8. A clean reader audit doesn't establish that the reader used only the page

**Defect · High confidence · Goal 32**

[scripts/lib/reader.mjs:50–76,99–130](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/scripts/lib/reader.mjs#L50-L130) extracts selected tool types and then examines one command or path string. It ignores the shell working directory when a command is present.

I reproduced three misses with synthetic transcript entries.

- Reading `OUTLINE.md` with the outline directory supplied as `workdir`.
- Opening the guide's `record.json`, which passes the permitted page-prefix test.
- A `web_search_call` event, which isn't collected by `toolCalls()`.

`record.json.ts:15–18` exposes step records, dependencies, provenance and runs. The reader can obtain considerable evidence beyond the printed instructions.

`reader.mjs:226–235` also accepts any nonempty set of recognized calls, irrespective of transcript completeness.

**Fix:** Give the reader an isolated environment containing the rendered guide, permitted downloads and browser. Exclude the evidence endpoints. Record observed navigation and file access. Detect unsupported transcript events and incomplete logs. Until isolation exists, label the result as a supervised attempt with a reviewed transcript.

### 9. A patched, partial exploratory run satisfies the exploratory requirement

**Defect · High confidence · Goals 23, 31**

[check-guide.mjs:370–374](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/src/lib/check-guide.mjs#L370-L374) accepts any exploratory run whose result starts with `pass`. It doesn't apply the Galaxy eligibility rules used for literal runs.

There is a concrete example in [2026-12-26-explore-2/run.yml](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/runs/workbook-import/2026-12-26-explore-2/run.yml). It records three unreleased patches, an existing account, a passing result and the summary “Nothing was imported.”

That run alone would satisfy this condition. The workbook also has a separate full exploration, so this is a demonstrated defect in the rule, not an allegation about the guide.

**Fix:** Distinguish full explorations from diagnostic experiments. Require a successful, eligible full exploration covering the guide's main analysis, with saved state and identified outputs. Record the relationship to the outline revision.

### 10. Fingerprints leave important instructions and evidence uncovered

**Defect · High confidence · Goals 14, 32, 36, 38**

[fingerprint.mjs:44–50,80–86](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/src/lib/fingerprint.mjs#L44-L50) includes only anchored list items in the steps fingerprint.

The literal reader is explicitly instructed to complete the final task. That task normally lives outside those items. Changing it from grouping by one property to another preserves the literal fingerprint.

This distinction already affects the workbook checker, which has a separate `task` stage. A previous result can count for a different assignment.

Other omissions include workflow URLs with unchanged names and versions, dataset file checksums, and tool revisions. Indented FAQ slots are especially problematic. `remark-field-guide.mjs:119–124` recognizes them through the Markdown tree, while `guide-markdown.mjs:8` expands only slots beginning at column one. The rendered page and fingerprint can therefore disagree.

**Fix:** Include every assessed task and its answer criteria, resolved links, expanded snippets and dependency identities in execution fingerprints. Use one tree-based FAQ expansion function. Add mutation tests for each omission.

### 11. Review records and catch rates can describe work that never happened

**Defect and design gap · High confidence · Goals 24–26, 33**

`checkEvidence()` verifies the existence of report paths. `checkReviews()` checks the recorded result and fingerprint. Neither reads the report's conclusions or verifies the calibration.

The [published sample fixture](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/tests/fixtures/content/guides/sample-guide/provenance.yml#L28-L50) uses the same science report for science, Galaxy and teaching. The calibration evidence points to that same report, whose entire content is “Made up for the tests.”

This is intentional test data. It also demonstrates what validation accepts.

Additional failures follow directly from the implementation.

- An untested agent can supply a required approval.
- One caught mistake out of one earns “checked”.
- A review has no recorded skill revision to match against the calibration.
- `skills/shared/reviewing.md:17` gives two reviews of the same kind on one day the same filename.
- `scripts/plant.mjs` retains the correct step records and claims, while withholding run evidence that the normal review skills require.

**Fix:** Assign unique review IDs and immutable report paths. Store structured findings, rubric results, model and skill revisions, reviewed commit and calibration records. Derive totals from individual decisions. Give tested reviewers equivalent independent evidence without a clean answer key.

**Judgment:** Delete the public 50% “checked” threshold until it has a defensible basis. Show the raw counts and what was tested.

### 12. Scientific support is largely free text

**Defect and gap · High confidence · Goals 33, 34**

`schemas/guide.mjs:249–258` permits an evidence string unless it resembles `none`, `n/a` or dashes. `checkEvidence()` checks that the named section exists.

A biological conclusion can therefore be supported entirely by an assumption or a sentence referring to a nonexistent result. A guide can also contain additional conclusions that aren't registered.

An expert review requires a person and at least one listed source. It doesn't establish that the person read the relevant study. `status.mjs` still displays “Checked by an expert”.

This is particularly dangerous for the new outlines, which already supply attractive, precise answers that agents could repeatedly copy as expected values.

**Fix:** Give important claims stable IDs and references to specific outputs, source passages, independent calculations and assumptions. Require independent support for conclusion-bearing numbers. Ask the expert to identify the study and claims actually checked. Leave unsupported claims visibly unresolved.

### 13. The local setup assumes a prepared machine, and tool checks disagree

**Defect and execution gap · High confidence**

`AGENTS.md` lists Node, pnpm, uv and Docker. [server.py:33–34,124,164](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/scripts/galaxy/server.py#L33-L34) also assumes an existing Galaxy clone containing the pinned commit and a working Mamba installation.

There is a separate version-selection defect. `server.py:387` requests a versioned Tool Shed ID. `reader.mjs:85` and `scripts/lib/online.mjs:24` request the unversioned ID and compare the returned version. A server with several versions can pass installation and then fail reader setup.

I confirmed that the pinned [Galaxy API accepts a requested tool version](https://github.com/galaxyproject/galaxy/blob/fe84c387a65aa249dfb8adf522ada0bf52cb0323/lib/galaxy/webapps/galaxy/api/tools.py#L653-L676).

The GitHub fallback assumes every missing tool lives under `tools/<repository>` in tools-iuc. The [pinned RNA-seq workflow](https://github.com/galaxyproject/iwc/blob/a80c138/workflows/transcriptomics/rnaseq-de-sample-sheet/rnaseq-de-sample-sheet.ga) also uses `bgruening/text_processing`, absent from the documented fallback revision.

**Fix:** Supply a clean-machine preflight and bootstrap procedure. Share one exact-version probe. Record the actual tool sources used. Provide a tested installation route for every required repository.

### 14. The accessibility review can run successfully without testing the draft

**Defect · High confidence · Goal 30**

`skills/review-accessibility/SKILL.md:13` prescribes a production build followed by the site tests.

[tests/site/accessibility.spec.mjs:5–10](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/tests/site/accessibility.spec.mjs#L5-L10) discovers pages from the sitemap and `/guides/`. Both deliberately exclude drafts in an ordinary production build.

The assertion that more than three addresses were found doesn't establish that a particular guide was tested. The default browser tests use fixtures instead.

There is also an assignment conflict. `AGENTS.md:52` says only the Galaxy reviewer needs Galaxy. The accessibility skill's last paragraph requires trying the Galaxy steps locally.

**Fix:** Pass the target draft URL explicitly and fail if any requested mode skips it. Record which URLs and modes ran. Schedule the accessibility review with access to Galaxy, respecting the shared-server constraint.

### 15. Markdown is portable, but the migration and conversion checks overstate completeness

**Defect and judgment · High confidence · Goals 5, 9, 10, 29**

**Keep plain Markdown.** I would formally amend goal 9. Lists, quotations, fold-outs and stable anchors are suitable for this material. I wouldn't introduce MDX components merely to satisfy the original design.

The implementation still has consequential gaps.

- `scripts/check-hub.mjs:71–75` logs missing downloads as `KNOWN GAP` without failing. The RNA-seq guide's companion workflow can disappear while compatibility stays green.
- `docs/HUB.md:27–30` acknowledges that downloads and the guide layout need hub changes. The compatibility check covers the body, leaving out important requirements, responsibility and status information.
- `scripts/lib/compare-content.mjs:15–21` normalizes repeated hyphens even inside code. I verified that `tool --x` and `tool -x` compare equally. Its image comparison accepts `chart-old.png` for `chart.png`.
- `scripts/lib/ottr-chapter.mjs` generates the surrounding facts and derives its expected facts from the same helper. A shared omission can pass both sides.

**Fix:** Keep the Markdown contract. Create a separate migration-readiness check that requires working downloads and essential metadata. Compare code literally, match assets unambiguously and verify their contents. Test OTTR with independently specified expected metadata.

The OTTR work establishes useful HTML conversion coverage. It doesn't yet establish that a course can safely adopt the output unchanged.

---

## Walking the two agents through the process

The following applies the findings above to the actual [RNA-seq outline](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/planning/guides/sample-sheet-rnaseq/OUTLINE.md) and [notebook outline](https://github.com/jmchilton/galaxy-field-guides/blob/deb7066/planning/guides/notebook-to-workflow/OUTLINE.md).

| Step | RNA-seq | Notebook |
|---|---|---|
| **1. Research** | Recheck IWC revisions and public tool availability. Preserve the distinction between the original tabular input and a real sample-sheet collection. | Recheck extraction changes and the overlap with GTN heatmap2. Resolve which sample key and statistical provenance to trust. |
| **2. Explore** | **First major blocker.** The companion workflow doesn't exist. Build and test it before exploring the proposed interface. The outline reports no public server with the complete combination. | Test the actual two-link upload and extraction immediately. The outline's §8 identifies a possible shared-upload-job failure. Establish that the intended eight-step graph can be extracted before investing in the rest. |
| **3. State checks** | Extend the exporter for sample metadata, reference, formula, invocation and output relationships. Test swapped labels, blank conditions and reversed comparison. | Capture both histories, notebook directives, workflow graph, edited template and output bindings. Test stale text and old dataset references independently. |
| **4. Draft** | Keep the reads extension separate. Don't substitute #1583's ordinary table for the collection and retain the original learning objective. | Keep notebook editing, extraction and report reuse central. Don't let the eight-tool table become an unverified second tutorial. |
| **5. Replay** | Exercise the grid, actual form submission and reference reversal. A successful API invocation alone misses the interface being taught. | Exercise saving, reopening, extraction, report editing and the second history through the interface. Check the displayed report as well as its stored text. |
| **6. Reviews** | Science reviewer must independently establish directions and distinguish teaching thresholds from biological evidence. | Science reviewer must verify comparison direction, ranking and statistical assumptions. Galaxy reviewer must inspect extraction fidelity. Both guides need the accessibility correction in finding 14. |
| **7. Revise** | Resolve discrepancies between workflow tests, independent calculations and observed results together. | Resolve stale text, missing graph branches and report references together. Preserve separate review reports. |
| **8. Replay twice** | Record actual tool versions and both invocations. `browser.py:208–218` currently copies declared versions into the replay record. | Ensure both runs genuinely used different inputs. The same recording defect applies. |
| **9. Literal run** | Verify the selected sample assignments and contrast after the reader finishes. Keep workflow test answers outside the reader environment. | Verify that the reader actually made a reusable report and used it on the second dataset. Correct numerical answers alone are insufficient. |
| **10. Final reviews** | Use fresh reviewers and distinct report filenames. | Same requirement. Ensure the second review examines the revised report behaviour. |
| **11. Reviewer testing** | Plant scientifically consequential errors in grouping, direction and interpretation. | Plant stale references, misleading report text and missing extraction branches. Repair the calibration procedure first. |
| **12. OTTR** | Verify the workflow download and literal parameter values in the rendered book. | Verify table readability, image placement and the exact report-editing instructions. |
| **13. Hand over** | Keep draft status until a suitable server, tested workflow, evidence and responsible person exist. | Keep draft status until extraction and reuse are demonstrated on the stated release and a person accepts responsibility. |

There is also a sequencing problem for both agents. `skills/exploratory-run/SKILL.md:32–38` asks for state saved by `checks.py` and then tells the agent to write that checker. Start with a standalone capture command, then write and test the grader against saved evidence.

**My recommendation is to start the notebook exploration first.** Its central uncertainty can be tested with the existing release and inputs. The RNA-seq agent should first establish the companion workflow and installation route. Let them share findings about the exporter, while serializing heavy Galaxy work.

## What I would cut or defer

These are design judgments arising from findings 5, 11 and 15.

- **Delete the public reviewer quality threshold.** Retain the underlying experiments and publish their limitations.
- **Stop extending the FAQ converter until a guide actually needs an embedded FAQ.** Linking already covers the current use cases. Maintaining a partial Liquid interpreter is a substantial continuing obligation.
- **Generate the mechanical parts of `steps.yml`.** Keep genuinely authored information such as icon annotations. Requiring agents to maintain duplicate text and then regenerate it adds little independent evidence.
- **Defer additional publishing formats and feed refinements.** Invest that time in executable workflow tests, history capture, learner observation and maintenance.

I would retain the independent content comparison for conversions. Its purpose is useful even though some comparisons need tightening.

## What the three audiences will ask for first

| Audience | First question | Evidence to provide |
|---|---|---|
| Scientist | Can I reproduce the result, and which assumptions change its meaning? | Downloadable inputs, tested workflow, exact comparison, independently verified results and limits. |
| Galaxy maintainer | Which supported configuration failed, and can I reproduce it? | Minimal reproducer, actual tool versions, parameter values, invocation relationships and release-specific results. |
| Training community lead | Can the intended learners complete this and transfer the method? Who maintains it? | Observed learner sessions, unaided completion and transfer results, named ownership, correction procedure and maintenance commitment. |

Goal 26 remains especially important here. `docs/EVALS.md` explicitly records that nobody has watched scientists use the guides. I would make a small observed learner trial a priority before presenting agent completion as evidence of training effectiveness.

## What I checked and found sound

- The numeric ordering of same-day runs handles `-10` versus `-2`.
- The literal-run decision excludes patched runs and pre-release development versions, and rejects guide or Galaxy departures even after resolution.
- The fingerprint command reconstructs a run's steps from the recorded Git commit and refuses to replace an existing fingerprint.
- The workbook's source-address checks distinguish swapped mates with equal read counts. I compared the saved good and swapped histories.
- The independently recorded read counts agree with all 14 FastQC entries in the saved exploratory state.
- The pinned IWC test contains the single-factor design and the two example result assertions cited by the RNA-seq outline. It uses the separate tabular sample sheet described there.
- The cited GTN prerequisite and follow-up tutorial paths in both outlines existed at the pinned training-material revision.

## What I couldn't check

The local shell couldn't start, and the escalation request failed. I retrieved the requested commit and additional files through GitHub instead. I exercised selected JavaScript functions in isolation and independently evaluated the numerical counterexample. I didn't run the complete validator, Python test suite, Galaxy, Playwright, Quarto or the hub build.

I couldn't establish live public-server availability, current upstream fixes, the actual branch-protection settings, scientific results from new Galaxy runs, or learner outcomes. The two new outlines therefore remain unverified execution plans.

I did not review the workbook tutorial's prose, modify the repository, or publish anything.