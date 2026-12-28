#!/usr/bin/env python3
"""Check the newest paired workflow. Use --account FILE --save state.json or --state state.json."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pe_checks import main  # noqa: E402

SPEC = {
    "guide": "fly-copper-rnaseq",
    "gtf": "97255d7c4ad42acf4dea44e78baaff0a",  # uncompressed UCSC ncbiRefSeq GTF
    "genome": "GCF_000001215.4",
    "strand": "stranded - reverse",
    "formula": "~ Batch_1 + Condition",
    "reference": "control",
    # Rounded from the exploratory run in accession order. The checker
    # compares by ID so the order of rows in Galaxy need not be the same.
    "normalized": {"MtnA": [98.2, 611.5, 125.8, 1363.4, 214.5, 2054.1, 119.9, 706.1]},
    "loci": {"MtnA": ("NT_033777.3", "MtnA")},
    "rows": {
        f"SRR2524230{i}": ["control" if i % 2 == 0 else "copper", i // 2 + 1, "S" + strain, "", ""]
        for i, strain in enumerate(("22325", "22325", "22318", "22318", "22273", "22273", "22255", "22255"))
    },
}

if __name__ == "__main__":
    main(SPEC)
