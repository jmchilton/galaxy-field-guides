# Brev cost and shutdown ledger

The $500 incremental cap applies from the 2026-12-29 handoff and covers compute, storage and any project extras. The beginning credit balance, current stopped storage costs and invoice-to-date are still unknown. Historical credit estimates are not a baseline.

| Date (UTC) | Action | Project compute added | Other charges |
| --- | --- | --- | --- |
| 2026-12-29 | Received handoff. No instance started or provisioned in this session. | $0 | Stopped storage may already accrue. Exact amount pending. |
| 2026-12-29 | Authorized instance query confirmed `galaxy-evo2-dev` is STOPPED. | $0 | Storage and credit balance remain unverified. |
| 2026-12-29 17:33:22 UTC | First project L40S start accepted. After the request the project reported `STARTING`. Separate stop deadline is 19:33:05 UTC. | Estimate from start request to verified stop at $1.74/h. | Storage and credit balance remain unverified. |
| 2026-12-29 17:34:44 UTC | Project L40S verified `RUNNING`. Prepared the isolated Galaxy and verified Docker access to the GPU. | Running at the listed $1.74/h compute rate. | Used the existing project disk. |

Recheck the project instance state and compute rate before any start. Before a paid run, forecast the specific test and all remaining charges, and reserve enough for failed-job recovery and shutdown. Use one bounded paid experiment with an explicit stop time and confirm the instance is stopped once evidence is preserved.

## Access and forecast

- The live listing still shows $1.74 per L40S compute hour and does not specify the stopped-storage price for that SKU. The openly configured CLI reported logged out. John restored access through an authorized local credential, and a new sanitized instance query verified the named L40S instance is stopped. Current credit balance and stopped-storage rate remain unverified.
- John permits a conservative estimate while billing is inaccessible. As a starting ceiling for the first reader-facing slice, allow 12 running hours ($20.88), enough disk for the observed checkpoint and disposable job files, and reserve $50 for storage, incident recovery and shutdown. Replace this provisional allowance with the measured billing or a new estimate based on storage inventory when authorized access is restored.
- The first session uses the existing project L40S. No new instance or storage was provisioned. Keep participant deployment as a separate decision.

## First paid experiment

Use the project’s existing L40S. For the first working session, allow up to two running hours ($3.48 at the current listed rate) within the 12-hour first-slice forecast. Before starting, record the verified stopped state and arm a stop deadline scoped to this instance. Use the named stop command immediately if access, runtime or storage prevents the experiment.

Check GPU memory, Docker CUDA access, the pinned image digest and free disk on both volumes as soon as the instance is reachable. Reuse the previous Galaxy and model caches where they match. Put the disposable Galaxy data and temporary outputs on `/data`. Bind the development Galaxy to loopback and forward it through a separate local port so the shared Galaxy remains available.

Begin with the pinned workflow’s bounded settings. Confirm the three indexed splits have usable data before interpreting loss. Save the resolved command, metrics, model source manifest, job provenance and checkpoint size and digest. Preserve the checkpoint on the project volume for the next experiment. End the development processes once evidence is safe, stop the instance and verify `STOPPED` before closing the ledger entry.
