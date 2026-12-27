#!/usr/bin/env python3
"""Work out what the guide's results should show, without Galaxy and without DESeq2. Needs only Python.

    python3 evals/sample-sheet-rnaseq/independent_check.py <folder> > evals/sample-sheet-rnaseq/independent.json

Downloads the four count tables from Zenodo into <folder> (0.4 MB, kept for next time). For three genes:

- the reads in each sample. CHD1 is the deleted gene, so the mutant samples should have none
- the reads after correcting for how deeply each sample was sequenced, by the median-of-ratios method that DESeq2's
  authors describe (Anders and Huber 2010, https://doi.org/10.1186/gb-2010-11-10-r106)
- the log2 fold change, for each reference. DESeq2 weights the replicates by a dispersion that it estimates from all
  genes. This script doesn't estimate it: it gives the lowest and highest fold change over all dispersions from 0 to
  100, and DESeq2's value has to lie between them

It also gives the normalized reads of CHD1 for the sheet of the final task, where SRR5085167 is there twice.

It doesn't give P values, and so not which genes are significant. Those can only come from a run of DESeq2.
"""

import csv
import hashlib
import json
import sys
import urllib.request
from math import exp, log, log2
from pathlib import Path
from statistics import mean, median

SAMPLES = {
    "SRR5085167": ("wt", "375cdb3d46cf60ff2e94bad5d9ecb3ad"),
    "SRR5085168": ("wt", "14fb0065278774735be5c8a5a928992c"),
    "SRR5085169": ("mut", "52e51f2c7b637436f7156ee467a7ed30"),
    "SRR5085170": ("mut", "52333a205b26fe02bc0272760c07a1f0"),
}
GENES = {"CHD1": "YER164W", "PHO84": "YML123C", "TEF4": "YKL081W"}
DISPERSIONS = [0] + [10 ** (n / 4) for n in range(-16, 9)]


def read(folder, sample):
    path = folder / f"{sample}.tabular"
    if not path.exists():
        urllib.request.urlretrieve(f"https://zenodo.org/records/14056162/files/{path.name}", path)
    if hashlib.md5(path.read_bytes()).hexdigest() != SAMPLES[sample][1]:
        sys.exit(f"{path} isn't the file this check was written for")
    with open(path, newline="") as handle:
        rows = list(csv.reader(handle, delimiter="\t"))
    return {gene: int(count) for gene, count in rows[1:]}


def group_mean(counts, factors, dispersion):
    """The most likely mean of one group for negative binomial counts, found by halving an interval."""
    low, high = 0.0, 1e9
    for _ in range(200):
        middle = (low + high) / 2
        slope = sum((k - s * middle) / (1 + dispersion * s * middle) for k, s in zip(counts, factors))
        low, high = (middle, high) if slope > 0 else (low, middle)
    return (low + high) / 2


def size_factors(tables):
    """The factor of each table, and how many genes have reads in all of them."""
    genes = [gene for gene in tables[0] if all(table[gene] for table in tables)]
    usual = {gene: mean(log(table[gene]) for table in tables) for gene in genes}
    return [exp(median(log(table[gene]) - usual[gene] for gene in genes)) for table in tables], len(genes)


def main():
    tables = {sample: read(Path(sys.argv[1]), sample) for sample in SAMPLES}
    genes = list(tables["SRR5085167"])
    if any(list(table) != genes for table in tables.values()):
        sys.exit("the tables don't list the same genes in the same order")
    counts = {gene: [table[gene] for table in tables.values()] for gene in genes}
    factors, used = size_factors(list(tables.values()))
    result = {
        "samples": {sample: group for sample, (group, _) in SAMPLES.items()},
        "genes": len(genes),
        "genes_with_reads_in_any_sample": sum(any(row) for row in counts.values()),
        "genes_used_for_size_factors": used,
        "reads_in_genes": [sum(table.values()) for table in tables.values()],
        "size_factors": [round(f, 5) for f in factors],
    }
    for name, gene in GENES.items():
        normalized = [k / s for k, s in zip(counts[gene], factors)]
        changes = []
        for dispersion in DISPERSIONS:
            wt, mut = (group_mean(counts[gene][i : i + 2], factors[i : i + 2], dispersion) for i in (0, 2))
            changes.append(log2(mut / wt) if sum(counts[gene][2:]) else None)
        # Without a read in one group there is no finite fold change. DESeq2 stops at a large number instead
        span = None if None in changes else [round(min(changes), 4), round(max(changes), 4)]
        result[name] = {
            "id": gene,
            "reads": counts[gene],
            "normalized": [round(n, 3) for n in normalized],
            "mean_of_normalized": round(mean(normalized), 4),
            "log2_fold_change_with_wt_as_reference": span or "negative, without a limit",
            "log2_fold_change_with_mut_as_reference": [-v for v in reversed(span)] if span else "positive, without a limit",
        }
    twice = [tables[sample] for sample in ("SRR5085167", "SRR5085167", "SRR5085169", "SRR5085170")]
    factors, _ = size_factors(twice)
    result["SRR5085167 twice, without SRR5085168"] = {
        "size_factors": [round(f, 5) for f in factors],
        "normalized reads of CHD1": [round(table[GENES["CHD1"]] / f, 3) for table, f in zip(twice, factors)],
    }
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
