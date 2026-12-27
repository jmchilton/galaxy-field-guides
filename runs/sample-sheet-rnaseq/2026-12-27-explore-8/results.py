"""Write results.json from the output of the DESeq2 script, one entry for each case of cases.py."""
import csv, glob, json, os
f = lambda x: None if x in ("NA", "") else float(x)
out = {}
for d in sorted(glob.glob("cases/*")):
    case, e = os.path.basename(d), {"stopped": open(d + "/exit").read().strip() != "0"}
    if e["stopped"]:
        e["message"] = [l for l in open(d + "/log").read().split("\n") if l.strip()][-9:]
    else:
        rows = [r for r in csv.reader(open(d + "/out.tsv"), delimiter="\t") if len(r) > 6]
        norm = {r[0]: r[1:] for r in csv.reader(open(d + "/norm.tsv"), delimiter="\t")}
        listed = [r for r in rows if f(r[6]) is not None and f(r[6]) < 0.1 and abs(f(r[2])) > 0.5]
        e.update(genes=len(rows), listed=len(listed), higher=sum(f(r[2]) > 0 for r in listed), first=[r[0] for r in listed[:14]])
        if "YER164W" in norm:
            e["CHD1"] = [round(float(x), 1) for x in norm["YER164W"]]
        if case.startswith("sim_") and "null" not in case:
            e["listed_and_really_changed"] = sum(int(r[0][1:]) < 300 for r in listed)
        if case == "sim_outlier":
            e["spoiled_genes"] = [r[:3] + r[5:7] for r in rows if r[0] in ("g401", "g403", "g405")]
    out[case] = e
json.dump(out, open("results.json", "w"), indent=1)
