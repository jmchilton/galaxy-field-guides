#!/usr/bin/env python3
"""Is Galaxy in the state the workbook guide promises? Needs only Python.

    python3 evals/workbook-import/checks.py --account <account file>                   # everything
    python3 evals/workbook-import/checks.py --account <account file> --stage grouped   # after section 2
    python3 evals/workbook-import/checks.py --account <account file> --save state.json # keep what was read
    python3 evals/workbook-import/checks.py --state state.json                         # check a saved state

Exits 1 if a check fails. Stages: grouped (section 2), quality (3 and 4), task (the final task). The stage first belongs to the
pages up to a725e85, which started with an import of three libraries.
"""

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts/galaxy"))
from state import Checks, Galaxy, group_sizes, history_state, newest  # noqa: E402

HISTORY = "Phage libraries"
READS = "https://zenodo.org/records/3263975/files"
# library: (phage, isolation site, experiment, read pairs)
LIBRARIES = {
    "B-VC": ("RYC", "Bise, Okinawa", "DRX036147", 7061),
    "D101-VC": ("RYC", "Bise, Okinawa", "DRX036148", 10819),
    "D3rd-VC": ("RYC", "Bise, Okinawa", "DRX036149", 10317),
    "S-VC": ("RYC", "Bise, Okinawa", "DRX036150", 11963),
    "VC-L": ("RYC", "Bise, Okinawa", "DRX036151", 23680),
    "7-LMG": ("CKB-S1", "Sesoko, Okinawa", "DRX036152", 13252),
    "6-LMG": ("CKB-S2", "Sesoko, Okinawa", "DRX036164", 8758),
}
STAGES = ["grouped", "quality", "task"]


# What to keep from the text of a dataset

def parse_fastqc(text):
    """Total Sequences, and the number of reads at each GC percentage."""
    total = next(int(line.split("\t")[1]) for line in text.splitlines() if line.startswith("Total Sequences"))
    table = text.split(">>Per sequence GC content")[1].split(">>END_MODULE")[0].splitlines()[2:]
    return {"reads": total, "gc_counts": [round(float(line.split("\t")[1]), 1) for line in table]}


def parse_samples(text):
    return {"samples": sorted(line.split("\t")[0] for line in text.splitlines()[1:] if line)}


CONTENTS = [
    (lambda name, d: "/fastqc/" in (d["tool"] or "") and d["ext"] == "txt", parse_fastqc),
    (lambda name, d: "/multiqc/" in (d["tool"] or "") and d["ext"] == "tabular", parse_samples),
]


# The checks

def reads_in_place(c, label, collection, expected):
    """expected: {(name, …): link}. Read counts can't show a swapped pair, because both files have the
    same number of reads. The address each file came from can."""
    found = {tuple(e["path"]): e["source"] for e in collection["elements"]}
    c.equal(f"{label}: names", sorted(found), sorted(expected))
    wrong = {"/".join(p): found[p] for p in expected if p in found and found[p] != expected[p]}
    c.true(f"{label}: every file is in its place", found and not wrong, f"wrong or unknown source: {wrong}")
    c.equal(f"{label}: files", len(found), len(expected))
    c.equal(f"{label}: all files are ok", sorted({e["state"] for e in collection["elements"]}), ["ok"])
    c.equal(f"{label}: datatype", sorted({e["ext"] for e in collection["elements"]}), ["fastqsanger.gz"])


def sources(path_of, libraries=None):
    return {(*path_of(name, info), read): f"{READS}/{info[2]}_{mate}.fastq.gz"
            for name, info in (libraries or LIBRARIES).items() for mate, read in ((1, "forward"), (2, "reverse"))}


def check_first(c, state):
    found = newest(state, "RYC first three")
    c.true("first import: the collection exists", found, "no collection named 'RYC first three'")
    if found:
        c.equal("first import: structure", found["type"], "list:paired")
        three = {name: LIBRARIES[name] for name in ("B-VC", "D101-VC", "D3rd-VC")}
        reads_in_place(c, "first import", found, sources(lambda name, _: (name,), three))


def check_grouped(c, state):
    found = newest(state, "Phage libraries by isolate")
    c.true("all libraries: the collection exists", found, "no collection named 'Phage libraries by isolate'")
    if found:
        c.equal("all libraries: structure", found["type"], "list:list:paired")
        if found["type"] == "list:list:paired":
            c.equal("all libraries: groups", group_sizes(found), dict(Counter(info[0] for info in LIBRARIES.values())))
        reads_in_place(c, "all libraries", found, sources(lambda name, info: (info[0], name)))


def smooth(counts):
    """Percent of reads at each GC value, averaged over five neighboring values."""
    total = sum(counts)
    return [100 * sum(counts[max(0, i - 2):i + 3]) / 5 / total for i in range(len(counts))]


def second_peak(counts):
    """(highest value from 58 to 68, how many times higher than the lowest value from 50 to 60)"""
    curve = smooth(counts)
    high, low = max(curve[58:69]), min(curve[50:61])
    return round(high, 2), round(high / low, 2) if low else 0


def check_quality(c, state):
    names = {f"{info[0]}_{name}_{read}": info for name, info in LIBRARIES.items() for read in ("forward", "reverse")}
    raw = newest(state, test=lambda x: x["elements"] and all("reads" in (e.get("content") or {}) for e in x["elements"]))
    c.true("FastQC: raw data exists", raw, "no finished FastQC RawData collection")
    if raw:
        found = {"/".join(e["path"]): e["content"] for e in raw["elements"]}
        c.equal("FastQC: names", sorted(found), sorted(names))
        c.true("FastQC: version", all("/fastqc/0.74+galaxy1" in e["tool"] for e in raw["elements"]), raw["elements"][0]["tool"])
        if sorted(found) == sorted(names):
            c.equal("FastQC: reads in each file", {n: v["reads"] for n, v in found.items()}, {n: i[3] for n, i in names.items()})
            check_curves(c, {n: v["gc_counts"] for n, v in found.items()})
    reports = [d for d in state["datasets"] if "samples" in (d.get("content") or {})]
    c.true("MultiQC: report exists", reports, "no finished MultiQC statistics")
    if reports:
        report = max(reports, key=lambda d: d["number"])
        c.equal("MultiQC: samples", report["content"]["samples"], sorted(names))
        c.true("MultiQC: version", "/multiqc/1.35+galaxy8" in report["tool"], report["tool"])


def check_curves(c, counts):
    """The limits sit between the values of the first run: see runs/workbook-import/2026-12-26-explore-1/findings.md."""
    peak = {name: max(range(len(v)), key=smooth(v).__getitem__) for name, v in counts.items()}
    c.true("GC: the RYC files peak at 38 to 41", all(38 <= p <= 41 for n, p in peak.items() if n.startswith("RYC")), str(peak))
    c.true("GC: the 7-LMG files peak at 62 to 67", all(62 <= p <= 67 for n, p in peak.items() if "7-LMG" in n), str(peak))
    c.true("GC: the 6-LMG files peak at 45 to 48", all(45 <= p <= 48 for n, p in peak.items() if "6-LMG" in n), str(peak))
    bumps = {name: second_peak(v) for name, v in counts.items()}
    c.true("GC: both 6-LMG files have a second peak", all(h > 1 and r > 1.4 for n, (h, r) in bumps.items() if "6-LMG" in n), str(bumps))
    c.true("GC: no RYC file has one", all(h < 0.5 for n, (h, _) in bumps.items() if n.startswith("RYC")), str(bumps))


def check_task(c, state):
    """The final task asks for groups by isolation site. The reader may choose any collection name."""
    found = newest(state, test=lambda x: x["type"] == "list:list:paired" and x["name"] != "Phage libraries by isolate"
                   and all(e["source"] for e in x["elements"]) and all((e["tool"] or "").startswith("__DATA_FETCH__") for e in x["elements"]))
    c.true("final task: a second grouped collection exists", found, "no other imported collection with two levels of groups")
    if found:
        c.equal("final task: groups", group_sizes(found), dict(Counter(info[1] for info in LIBRARIES.values())))
        reads_in_place(c, "final task", found, sources(lambda name, info: (info[1], name)))


CHECKS = {"first": check_first, "grouped": check_grouped, "quality": check_quality, "task": check_task}


def run_checks(state, stages):
    c = Checks()
    for stage in stages:
        CHECKS[stage](c, state)
    return c


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    where = parser.add_mutually_exclusive_group(required=True)
    where.add_argument("--account", help="account file made by server.py new-account")
    where.add_argument("--state", type=Path, help="state saved earlier with --save")
    parser.add_argument("--history", default=HISTORY)
    parser.add_argument("--stage", action="append", choices=list(CHECKS), help="repeat for more than one")
    parser.add_argument("--save", type=Path)
    parser.add_argument("--without", action="append", default=[], choices=list(LIBRARIES), help="a library the held-out sheet leaves out")
    args = parser.parse_args()
    for name in args.without:
        del LIBRARIES[name]
    state = json.loads(args.state.read_text()) if args.state else history_state(Galaxy.from_account(args.account), args.history, CONTENTS)
    if args.save:
        args.save.write_text(json.dumps(state, indent=1) + "\n")
    c = run_checks(state, args.stage or STAGES)
    c.report()
    sys.exit(1 if c.failed else 0)


if __name__ == "__main__":
    main()
