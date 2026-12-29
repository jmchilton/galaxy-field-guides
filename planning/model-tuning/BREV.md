# Brev cost and shutdown ledger

The $500 incremental cap applies from the 2026-12-29 handoff and covers compute, storage and any project extras. The beginning credit balance, current stopped storage costs and invoice-to-date are still unknown. Historical credit estimates are not a baseline.

| Date (UTC) | Action | Project compute added | Other charges |
| --- | --- | --- | --- |
| 2026-12-29 | Received handoff. No instance started or provisioned in this session. | $0 | Stopped storage may already accrue. Exact amount pending. |
| 2026-12-29 | Authorized instance query confirmed `galaxy-evo2-dev` is STOPPED. | $0 | Storage and credit balance remain unverified. |
| 2026-12-29 17:33:22 UTC | First project L40S start accepted. After the request the project reported `STARTING`. Separate stop deadline is 19:33:05 UTC. | Estimate from start request to verified stop at $1.74/h. | Storage and credit balance remain unverified. |
| 2026-12-29 17:34:44 UTC | Project L40S verified `RUNNING`. Prepared the isolated Galaxy and verified Docker access to the GPU. | Running at the listed $1.74/h compute rate. | Used the existing project disk. |
| 2026-12-29 18:12:51 UTC | Project L40S verified `STOPPED` after the failed container CUDA probes. Closed the isolated Galaxy and SSH tunnel, and preserved the job evidence and runtime. | At most 39 min 29 s from accepted start to confirmed stop, approximately $1.15 at $1.74/h. | Actual invoice and stopped storage remain unverified. |
| 2026-12-29 18:16:30 UTC | Accepted creation of one project AWS replacement, `galaxy-evo2-aws-reader`, which reported `DEPLOYING`. Its stop deadline is 20:16:10 UTC. Original remains stopped. | Estimate from acceptance to verified stop at $2.690496/h. | 250 GB requested. Verify actual billed size. |
| 2026-12-29 18:22:12 UTC | Replacement verified `RUNNING`. SSH reached the L40S with driver 595.112.13. Digest-pinned container pull and compute check underway. | Running at the listed $2.690496/h compute rate. | Root and `/data` share a 117G filesystem with 63G free before the pull. A separate 419.1G NVMe instance store is suitable for replaceable scratch. Actual billed volume size is unverified. |
| 2026-12-29 19:17 UTC | The single replacement Galaxy invocation passed conversion, preparation, two-step training and a separate archive-staging probe. Began transferring the 2,217,451,520-byte starting archive and 15,517,624,320-byte trained archive off ephemeral storage. | Running at $2.690496/h while preserving evidence. | Actual billed size and transfer charges are unverified. The replacement has a 120G persistent boot volume and ephemeral NVMe. |
| 2026-12-29 19:24:53 UTC | Accepted the named AWS stop after both hashes matched and private Galaxy, its port forward and all GPU jobs were closed. Independent relayed and local queries show `STOPPING`. The original is `STOPPED`. | Estimate from 18:16:30 until confirmed stop at $2.690496/h. | Standby disk, transfer and actual invoice unverified. The independent 20:16:10 guard remains armed. |
| 2026-12-29 19:33:09 UTC | The AWS replacement reached `STOPPED`. Independent queries at 19:33:24 and 19:33:25 confirmed the replacement and original project VM were both stopped. Retired the guard after confirmation. | At most 76 min 39 s from accepted create to confirmed stop, about $3.44 at $2.690496/h. Combined conservative compute estimate $4.58. | Stopped storage, any transfer charges, invoice and credit balance still unverified. |

## Replacement forecast

The original GPU and host CUDA allocator passed. Direct CUDA initialization inside the pinned image still returned error 999 across the tested runtime and device options. The failed reader proof remains in the Evo2 worktree. With the original instance stopped, the dry run for the new single AWS L40S `g6e.2xlarge` completed successfully. The listed rate is $2.690496/hour, with 64 GB of host memory and a 250 GB target disk at $0.11972/GB/month. The two-hour compute window is approximately $5.38. At the requested size, reserve $29.93 for the first month of disk and $50 more for storage uncertainty and shutdown across project instances. Verify the actual disk and CUDA allocation before Galaxy setup. No hardware capability or benchmark result is inferred from the listing.

Recheck the project instance state and compute rate before any start. Before a paid run, forecast the specific test and all remaining charges, and reserve enough for failed-job recovery and shutdown. Use one bounded paid experiment with an explicit stop time and confirm the instance is stopped once evidence is preserved.

## Access and forecast

- The live listing still shows $1.74 per L40S compute hour and does not specify the stopped-storage price for that SKU. The openly configured CLI reported logged out. John restored access through an authorized local credential, and a new sanitized instance query verified the named L40S instance is stopped. Current credit balance and stopped-storage rate remain unverified.
- John permits a conservative estimate while billing is inaccessible. As a starting ceiling for the first reader-facing slice, allow 12 running hours ($20.88), enough disk for the observed checkpoint and disposable job files, and reserve $50 for storage, incident recovery and shutdown. Replace this provisional allowance with the measured billing or a new estimate based on storage inventory when authorized access is restored.
- The first session uses the existing project L40S. No new instance or storage was provisioned. Keep participant deployment as a separate decision.

## First paid experiment

Use the project’s existing L40S. For the first working session, allow up to two running hours ($3.48 at the current listed rate) within the 12-hour first-slice forecast. Before starting, record the verified stopped state and arm a stop deadline scoped to this instance. Use the named stop command immediately if access, runtime or storage prevents the experiment.

Check GPU memory, Docker CUDA access, the pinned image digest and free disk on both volumes as soon as the instance is reachable. Reuse the previous Galaxy and model caches where they match. Put the disposable Galaxy data and temporary outputs on `/data`. Bind the development Galaxy to loopback and forward it through a separate local port so the shared Galaxy remains available.

Begin with the pinned workflow’s bounded settings. Confirm the three indexed splits have usable data before interpreting loss. Save the resolved command, metrics, model source manifest, job provenance and checkpoint size and digest. Preserve the checkpoint on the project volume for the next experiment. End the development processes once evidence is safe, stop the instance and verify `STOPPED` before closing the ledger entry.
