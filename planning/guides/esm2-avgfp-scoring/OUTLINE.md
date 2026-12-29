# Outline for a fixed avGFP scoring guide in Galaxy

**Planning draft.** The recorded ESM-2 runs used a standalone container on an L40S. Galaxy import, execution, report display and Orbit teaching remain unverified. [Evidence and exact pins](SOURCES.md)

**Reader question.** How well do masked-marginal scores from a frozen ESM-2 checkpoint rank the already measured fluorescence of single substitutions in one avGFP construct, compared with BLOSUM62?

For a scientist who can open a Galaxy history and read a rank correlation. The learner verifies the assayed reference and cohort, explains why 48 model inputs cover 215 measured substitutions, and compares the two scores in the same report. Use the fixed MaveDB construct and existing measurements throughout.

## Reader route

| Task                   | Observable artifact and check                                                                                                                                                                                                                                                            | Decision the learner makes                                                                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Confirm the inputs     | An input contract in the history shows the assay accession, model and reference digests, frozen split and accession digests, and the exact counts. Confirm the operator-staged archive and assay files reached the same job whose report will be inspected.                              | Use the 237-residue assay construct and the grouped test set, with precisely 48 positions and 215 measured substitutions.                                                                       |
| Verify what was scored | A compact validation summary shows 48 unique masked inputs and 48 shards, with one mask and matching BOS, EOS, residues and padding per returned row. It records int64 input IDs `[1, 1024]`, BF16 logits `[1024, 1, 128]`, and 33 tokenizer channels. All 215 accessions join finitely. | Explain how several measured alternatives at one position can share a masked inference row. Identify why shard order and padded channels cannot determine identity or score.                    |
| Compare the rankings   | A ranking table tied to the same invocation shows both Spearman correlations, their difference, the row and position counts, and score ties. Inspect provenance before interpreting the numbers.                                                                                         | Higher assay scores mean brighter fluorescence. Score the published alternate relative to the reference at the same mask. Use average ranks for ties and compare both methods on the same rows. |

Artifact labels above are proposed. Capture the actual Galaxy labels, relevant history and report links, and a keyboard-readable route to the checks in a later reader run. The report retains aggregates, provenance and check status. Raw assay rows, input strings, per-variant scores and logits do not appear in the teaching artifacts.

## Recorded comparison

On the frozen 215 measured substitutions at 48 sites, ESM-2 masked marginal gave **ρ = −0.00347** and BLOSUM62 gave **ρ = +0.23661**. The observed difference, ESM-2 minus BLOSUM62, was **−0.24009**. ESM-2 had 207 distinct scores and 16 tied rows. BLOSUM62 had seven distinct scores and 215 tied rows. The 215 fluorescence values were distinct. [Saved held-out aggregate](../../model-tuning/esm2-heldout-result.json)

The model’s observed monotonic association with brightness was close to zero, while BLOSUM62 ranked these measured variants better in this comparison. No uncertainty interval was measured. Scope the conclusion to this construct, assay, frozen subset and checkpoint. A verified run can yield a near-zero correlation. The standalone held-out run took 53.74 seconds on one warm L40S, including 27.51 seconds for inference. Galaxy startup, queueing and staging may differ.

## Later Galaxy acceptance

- Test the exact wrapper and companion workflow on an authorized GPU destination. Verify imported bytes and run bindings for the assay metadata, score CSV and archive. Confirm the pinned image and tokenizer, one device, micro-batch one, BF16 logits, preserved checkpoint bytes and no runtime network. Verify bounded staging and removal of temporary masks and prediction shards.
- Save private workflow version, invocation, input dataset IDs, prediction and report job IDs, output links and aggregate artifacts. An independent saved-state checker should bind the report to that invocation, verify both methods used the exact accession digest, and recompute mean-rank Spearman from authorized private test evidence before any row-level material is discarded. Only aggregate evidence should survive. Save actual visible artifacts and compare them with the checked report.
- Use fabricated fixtures to reject duplicate, missing, extra or nonfinite rows, wrong reference or split, moved mask or reversed tensor axes, and a stale report linked to another job. Run one real workflow test against the fixed 48/215 cohort and verify both correlations, coverage and lineage. Record observed values and any numeric tolerance rationale. The acceptance gate is technical correctness, so a near-zero result can pass.

## Read-only Orbit exercise

Use a disconnected conversation with only the saved aggregate or a sanitized projection of it. First ask the learner why 48 masked inputs can cover 215 rows and what matching accession digests establish. Reveal coverage before scores. Then ask Orbit for both correlations, their signed difference and the tie counts, and compare its reading against the saved table.

**Check the answer.** Both methods cover the same 215 measured alternatives. Some share the same residue position. A complete runtime and a complete join establish that the calculation ran as specified. In this panel the observed ESM-2 correlation is near zero and the BLOSUM62 correlation is higher. The evidence supports a retrospective within-assay comparison. Orbit receives no paths or access to private data, Galaxy actions, sequence strings, variant rows or candidate predictions. A later exercise review should check the transcript for correct sequencing, coverage and interpretation.
