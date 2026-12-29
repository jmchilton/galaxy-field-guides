# Brev cost and shutdown ledger

The $500 incremental cap applies from the 2026-12-29 handoff and covers compute, storage and any project extras. The beginning credit balance, current stopped storage costs and invoice-to-date are still unknown. Historical credit estimates are not a baseline.

| Date (UTC) | Action | Project compute added | Other charges |
| --- | --- | --- | --- |
| 2026-12-29 | Received handoff. No instance started or provisioned in this session. | $0 | Stopped storage may already accrue. Exact amount pending. |

The project instance was last verified stopped in the handoff. Recheck its state and live compute rates using read-only commands. The earlier $1.74/h compute rate is historical. Before a paid run, inventory the project's storage, forecast the specific test and all remaining charges, and reserve enough for failed-job recovery and shutdown. Use one bounded paid experiment with an explicit stop time and confirm the instance is stopped once evidence is preserved.

## Access and forecast

- The live listing still shows $1.74 per L40S compute hour and does not specify the stopped-storage price for that SKU. The authenticated instance list failed with EOF. John’s relay confirmed the existing laptop CLI is logged out. Current instance state and balance are unverified.
- John permits a conservative estimate while billing is inaccessible. As a starting ceiling for the first reader-facing slice, allow 12 running hours ($20.88), enough disk for the observed checkpoint and disposable job files, and reserve $50 for storage, incident recovery and shutdown. Replace this provisional allowance with the measured billing or a new estimate based on storage inventory when authorized access is restored.
- No start, provisioning, storage changes or any changes to unrelated instances occurred. Keep participant deployment as a separate decision.
