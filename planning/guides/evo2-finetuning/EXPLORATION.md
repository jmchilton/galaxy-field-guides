# First reader exploration plan

This plan is provisional. The reader pilot is restricted to the isolated GPU-backed Galaxy and the pinned S288C reference. Wait for the GPU owner to confirm the service and t4c to release the local browser slot. Register a fresh account in Galaxy using the regular sign-up form. Keep the account and generated API key outside the checkout.

## Pinned inputs and tools

- Input: the compressed RefSeq R64 FASTA `GCF_000146045.2_R64_genomic.fna.gz`. Prior independent source measurements are in [the outline](OUTLINE.md). The browser pilot checks the Galaxy datatype, dataset source, and imported records.
- Model: Arc Institute Savanna Evo2 1B at revision `7217626d9f843e1830a5de1f5209c046570b6856`. The conversion wrapper verifies file SHA-256 `7bb731473c99db72aba34e7b0df443f2f422e12b0669bea6d78415dc87057a08` and writes a source manifest.
- Galaxy lab wrappers: commit `b0a96cf1c2396f3d5b715ef7cedcf8d3385e2fc7`. The companion workflow and smoke inputs were copied unchanged from commit `96305361ffbfeaeec77d63308a4083b11304e2fe`. [Tool source](https://github.com/galaxyproject/tools-iwc-lab/pull/19) · [Workflow source](https://github.com/galaxyproject/iwc-lab/pull/45)
- Container: BioNeMo Framework `2.7.1`. Record the digest verified by the GPU owner and the Galaxy version actually exposed through the tunnel. Use only the isolated port `18263`.

## Browser path

1. Start from Galaxy's Login page and open **Register here.** Create a fresh ordinary reader account. Import the pinned `.gxwf.yml` from **Import Workflow** with **Upload file**.
2. In a fresh history, open **Upload** and **Paste/Fetch data**. Paste the pinned reference URL, select `fasta` explicitly for **Type**, and start the upload. Verify that the result is plain `fasta` and retains the URL in its provenance. The first browser run verified the result's bytes against the independently decompressed public file.
3. Open the workflow run form. Select the verified **Genome FASTA**, set **Training steps** to `2` and **Micro batch size** to `1`, and keep the results in this history. Verify those values before submitting **Run Workflow**.
4. Follow the convert and prepare jobs. Verify that training used the indexed FASTA data and that the starting model manifest gives the pinned repository, revision, and digest. Read all three realized split counts from the prepare output. Record both starting and trained archives' metadata in Galaxy.
5. Open **Evo2 training metrics** in Galaxy and record the visible metric names, steps, and values. Verify that the separate reuse probe reads the **trained** archive and the same indexed data. Record its job and metrics, plus whether it created another archive.

The first reader run reached the two initial jobs and stopped at CUDA initialization. Keep its evidence and the fresh history intact. A later attempt needs a passing compute smoke check on the selected destination and a new slot from t4c. [First reader run](../../../runs/evo2-finetuning/2026-12-29-explore-1/findings.md)

Attempt Tab, Shift+Tab, Enter and Space at the real controls. Record what received focus, what worked, where pointer action was needed, and whether a keyboard alternative exists. Preserve the small metrics view without the Galaxy account bar. Capture the actual artifacts and lineage in the run's `state.json` using text capture only for the manifests, training and probe commands, and metrics.

## Independent checks and interpretation

Use `evals/evo2-finetuning/independent_check.py` on the small indexed-data output. It counts sequences and tokens in the Megatron `.idx` files and checks token counts against `.bin` member sizes. Preserve the resulting summary in the run record. The checkpoint archives stay in Galaxy.

BioNeMo 2.7.1 gives both orientations of one input record the same split. It fills the first required splits before assigning the remaining records at random. Its first assignments use a set, so a seed alone does not establish identical split membership across launches. Record the observed counts and tokens for this history, and distinguish realized counts from configured fractions. [BioNeMo preprocessing source](https://docs.nvidia.com/bionemo-framework/2.7.1/main/references/API_reference/bionemo/evo2/data/preprocess/)

A single validation value is a snapshot. Inspect which split it came from and which step recorded it. Reopening the archive is evidence of checkpoint portability in this Galaxy. A downstream assessment requires its own labeled benchmark.
