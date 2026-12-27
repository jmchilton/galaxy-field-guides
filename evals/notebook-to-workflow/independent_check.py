#!/usr/bin/env python3
"""Work out the guide's results without Galaxy. Needs only Python.

    python3 evals/notebook-to-workflow/independent_check.py <folder> > evals/notebook-to-workflow/independent.json

Downloads the two result tables, the expression values and the sample key from Zenodo into <folder> (8 MB, kept for
next time). Shares no code with Galaxy's tools or with checks.py. For each table:

- how many genes have an adjusted P value under 0.01, and how many of them are higher in lactation
- the 20 genes with the smallest P values, sorted here again, so the order of the file doesn't matter
- the row of expression values that the heatmap should show for each of them, as z-scores
- the same genes by size of change, highest in lactation first, for the final task
- whether P values test for a change of more than 1.5 times: t is 0 for every smaller change, and for no larger one
- how many genes that pass, and how many of the first 20, share their adjusted P value with another gene
- how large the measured changes are: the median, as "times", over all genes
- how large the share of false alarms can be: at most the cutoff, times the genes that pass
- whether the direction in the table agrees with the expression values, which tests the sample key too

And between the tables: genes that pass in both, genes that the guide's text names, and the level of milk genes in the
basal samples as a share of their level in the luminal ones. If all have the same share, some luminal cells may be in
the basal samples.
"""

import csv
import json
import sys
import urllib.request
from collections import Counter
from decimal import Decimal
from pathlib import Path
from statistics import mean, median, stdev

FILES = {
    "luminal": ("2491305", "limma-voom_luminalpregnant-luminallactate"),
    "basal": ("2491305", "limma-voom_basalpregnant-basallactate"),
    "counts": ("2529926", "limma-voom_normalised_counts"),
    "key": ("2491305", "factordata"),
}
CUTOFF = Decimal("0.01")
LIMIT = Decimal("0.58")  # log2 of 1.5, as in the GTN tutorial that makes these tables
NAMED = ["Pcp4", "Csn1s2b", "Wap", "Hmgcr", "Egf", "Mcl1", "Igfbp6"]
MILK = ["Csn1s1", "Csn2", "Csn1s2a", "Csn3", "Wap", "Lalba", "Glycam1", "Csn1s2b"]


def read(folder, name):
    record, file = FILES[name]
    path = folder / file
    if not path.exists():
        urllib.request.urlretrieve(f"https://zenodo.org/records/{record}/files/{file}", path)
    with open(path, newline="") as handle:
        return list(csv.DictReader(handle, delimiter="\t", quoting=csv.QUOTE_NONE))


def scores(row, groups):
    """Z-scores: how far each sample is from the average of its gene, in standard deviations."""
    row = [float(row[sample]) for sample in groups]
    return [round((v - mean(row)) / stdev(row), 2) for v in row]


def table(rows, values, groups, cells):
    passing = [r for r in rows if Decimal(r["adj.P.Val"]) < CUTOFF]
    top = sorted(rows, key=lambda r: Decimal(r["P.Value"]))[:20]
    heatmap, disagree = {}, []
    for r in top:
        row = {sample: float(values[r["ENTREZID"]][sample]) for sample in groups}
        heatmap[r["SYMBOL"]] = scores(row, groups)
        by = {stage: mean(v for s, v in row.items() if groups[s] == cells + stage) for stage in ("pregnant", "lactate")}
        if (by["pregnant"] < by["lactate"]) != r["logFC"].startswith("-"):
            disagree.append(r["SYMBOL"])
    by_change = sorted(passing, key=lambda r: Decimal(r["logFC"]))
    adjusted = Counter(Decimal(r["adj.P.Val"]) for r in rows)
    p_values = [Decimal(r["P.Value"]) for r in rows]
    return {
        "genes": len(rows),
        "significant": len(passing),
        "higher_in_lactation": sum(Decimal(r["logFC"]) < 0 for r in passing),
        "higher_in_pregnancy": sum(Decimal(r["logFC"]) > 0 for r in passing),
        "share_their_adjusted_p_value": sum(adjusted[Decimal(r["adj.P.Val"])] > 1 for r in passing),
        "top_share_their_adjusted_p_value": sum(adjusted[Decimal(r["adj.P.Val"])] > 1 for r in top),
        "p_values_all_differ": len(set(p_values)) == len(p_values),
        "file_is_sorted_by_p_value": p_values == sorted(p_values),
        "top": [r["SYMBOL"] for r in top],
        "top_higher_in_lactation": sum(r["logFC"].startswith("-") for r in top),
        "top_ids": [r["ENTREZID"] for r in top],
        "top_direction_differs_from_expression_values": disagree,
        "heatmap": heatmap,
        "rise_most_in_lactation": [r["SYMBOL"] for r in by_change[:20]],
        "rise_most_heatmap": {r["SYMBOL"]: scores(values[r["ENTREZID"]], groups) for r in by_change[:20]},
        "rises_least": by_change[-1]["SYMBOL"],
        "tests_for_more_than_1.5_times": all((abs(Decimal(r["logFC"])) < LIMIT) == (Decimal(r["t"]) == 0) for r in rows),
        "median_change_in_times": round(2 ** median(abs(float(r["logFC"])) for r in rows), 2),
        "false_alarms_at_most": round(len(passing) * float(CUTOFF)),
        "named": {r["SYMBOL"]: {"logFC": round(float(r["logFC"]), 2), "times": round(2 ** abs(float(r["logFC"])), 1),
                                "adj.P.Val": float(f"{float(r['adj.P.Val']):.2g}"), "passes": Decimal(r["adj.P.Val"]) < CUTOFF}
                  for r in rows if r["SYMBOL"] in NAMED},
    }


def shares(values, groups, stage):
    """Milk genes: the basal level in percent of the luminal one. The values are on a log2 scale."""
    level = {(r["SYMBOL"], cells): mean(float(r[s]) for s in groups if groups[s] == cells + stage)
             for r in values.values() if r["SYMBOL"] in MILK for cells in ("basal", "luminal")}
    return {gene: round(100 * 2 ** (level[gene, "basal"] - level[gene, "luminal"]), 2) for gene in MILK}


def main():
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    groups = {r["SampleName"]: r["CellTypeStatus"] for r in read(folder, "key")}
    values = {r["ENTREZID"]: r for r in read(folder, "counts")}
    rows = {name: read(folder, name) for name in ("luminal", "basal")}
    result = {name: table(rows[name], values, groups, name) for name in rows}
    result["samples"] = groups
    down = {name: {r["ENTREZID"]: r["logFC"].startswith("-") for r in rows[name] if Decimal(r["adj.P.Val"]) < CUTOFF} for name in rows}
    both = down["luminal"].keys() & down["basal"].keys()
    result["both"] = {
        "pass": len(both),
        "same_direction": sum(down["luminal"][g] == down["basal"][g] for g in both),
        "in_both_top_20": sorted(set(result["luminal"]["top"]) & set(result["basal"]["top"])),
        "same_genes_in_all_files": {r["ENTREZID"] for r in rows["luminal"]} == {r["ENTREZID"] for r in rows["basal"]} == set(values),
    }
    result["milk_genes_basal_in_percent_of_luminal"] = {stage: shares(values, groups, stage) for stage in ("pregnant", "lactate")}
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
