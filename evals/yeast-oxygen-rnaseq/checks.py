#!/usr/bin/env python3
"""Check the newest paired workflow. Use --account FILE --save state.json or --state state.json."""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pe_checks import RESULTS, find, gene_row, main, usable  # noqa: E402


def check_extracts(c, state, run):
    """Verify the newest attempt for each gene, including failed and deleted results."""
    original = run["outputs"].get(RESULTS)
    table = find(state, original) or {}
    history = next((h for h in state["histories"] if h["id"] == run["history"]), {})
    local = {d["id"] for d in history.get("datasets", [])}
    for gene in SPEC["loci"]:
        predicate = re.compile(rf"""c1\s*==\s*(['"]){gene}\1""")
        attempts = [(key, job) for key, job in state["jobs"].items()
                    if job["tool"] == "Filter1" and job["history"] == run["history"]
                    and predicate.fullmatch(job["parameters"].get("cond", "").strip())]
        key, job = max(attempts, key=lambda pair: pair[1]["created"], default=(None, {}))
        result = find(state, job.get("outputs", {}).get("out_file1")) or {}
        c.true(gene + " filter used the full results of this run",
               original and job.get("inputs", {}).get("input") == original
               and str(job["parameters"].get("header_lines")) == "1")
        row = gene_row(table, gene)
        c.true(gene + " extract preserves the header and one complete row",
               row and job.get("state") == "ok" and usable(result) and result["id"] in local
               and result.get("job") == key and result.get("table") == {
                   "header": table["table"]["header"], "lines": 2, "rows": [row],
               })


SPEC = {
    "check_extracts": check_extracts,
    "guide": "yeast-oxygen-rnaseq",
    "gtf": "4acc763c343072dba17fcda96bdfe580",  # R64-1-1.113 GTF from Zenodo
    "genome": "sacCer3",
    "strand": "unstranded",
    "formula": "~ Condition",
    "reference": "air",
    "normalized": {
        "YJR047C": [3.3, 1.1, 8.1, 180.8, 132.2, 173.9],
        "YDR044W": [63.1, 61.0, 44.5, 377.6, 365.1, 384.8],
    },
    "loci": {"YJR047C": ("chrX", "ANB1"), "YDR044W": ("chrIV", "HEM13")},
    "rows": {
        f"SRR{5220175 + i}": ["air" if i < 3 else "argon", i % 3 + 1, "", "", ""]
        for i in range(6)
    },
}

if __name__ == "__main__":
    main(SPEC)
