#!/usr/bin/env python3
"""Is Galaxy in the state the workbook guide promises? Needs only Python.

    python3 evals/workbook-import/checks.py --account <account file>                   # everything
    python3 evals/workbook-import/checks.py --account <account file> --stage grouped   # after section 2
    python3 evals/workbook-import/checks.py --account <account file> --save state.json # keep what was read
    python3 evals/workbook-import/checks.py --state state.json                         # check a saved state

Exits 1 if a check fails. Stages: grouped (section 2), quality (3 and 4), task (the final task).
"""

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts/galaxy"))
from capture import Capture  # noqa: E402
from state import Checks, Galaxy, group_sizes, history_state, newest  # noqa: E402

HISTORY = "Phage libraries"
GROUPED = "Libraries by phage"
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
    """Total Sequences, and the height of FastQC's GC curve at each percentage. FastQC weights the reads, so these aren't numbers of reads."""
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


def sources(path_of):
    return {(*path_of(name, info), read): f"{READS}/{info[2]}_{mate}.fastq.gz"
            for name, info in LIBRARIES.items() for mate, read in ((1, "forward"), (2, "reverse"))}


def check_grouped(c, state):
    found = newest(state, GROUPED)
    c.true("all libraries: the collection exists", found, f"no collection named {GROUPED!r}")
    if found:
        c.equal("all libraries: structure", found["type"], "list:list:paired")
        if found["type"] == "list:list:paired":
            c.equal("all libraries: groups", group_sizes(found), dict(Counter(info[0] for info in LIBRARIES.values())))
        reads_in_place(c, "all libraries", found, sources(lambda name, info: (info[0], name)))


def smooth(counts):
    """Percent of the whole curve at each GC value, averaged over five neighboring values."""
    total = sum(counts)
    return [100 * sum(counts[max(0, i - 2):i + 3]) / 5 / total for i in range(len(counts))]


def second_hump(counts, start, end):
    """The clearest hump from `start` to `end` that is apart from the main one, as {at, percent, rise, fall}.

    rise: how many times higher it is than the lowest point between it and the main hump.
    fall: how many times higher it is than the lowest of the next 15 points on its far side.
    On one hump, a shoulder or a long tail, the lowest point in between is the point itself, so the rise is 1.
    """
    curve = smooth(counts)
    main = max(range(len(curve)), key=curve.__getitem__)

    def look(i):
        between = curve[main:i + 1] if i > main else curve[i:main + 1]
        beyond = curve[i:i + 16] if i > main else curve[max(0, i - 15):i + 1]
        return {"at": i, "percent": round(curve[i], 2), "rise": round(curve[i] / max(min(between), 0.001), 2),
                "fall": round(curve[i] / max(min(beyond), 0.001), 2)}

    # The highest one that stands apart. If none does, the highest point
    return max(map(look, range(start, end + 1)), key=lambda hump: (stands_apart(hump), hump["percent"]))


def stands_apart(hump):
    return hump["rise"] > 1.4 and hump["fall"] > 1.4


def is_clear(hump):
    """The limits sit between 6-LMG (at least 1.4%, rise 1.6) and the bumps in the tails of the RYC files, which are all below 0.5%."""
    return hump["percent"] > 1 and stands_apart(hump)


def newest_output(items, tool, ext, name):
    """The newest output of this tool, finished or not, so that a newer result that failed isn't passed over.
    An item with no files in it has no tool, so its name has to do."""
    def fits(item):
        files = item.get("elements", [item])
        return any(f"/{tool}/" in (f["tool"] or "") and f["ext"] == ext for f in files) or not files and re.fullmatch(name, item["name"])
    return max(filter(fits, items), key=lambda item: item["number"], default=None)


def finished(c, label, item, size=1):
    """Does it exist, and did every job behind it end well?"""
    c.true(f"{label} exists", item, "no such item in the history")
    states = Counter(f["state"] for f in item.get("elements", [item])) if item else {}
    c.equal(f"{label} is ok", dict(states), {"ok": size})
    return bool(item) and dict(states) == {"ok": size}


def check_quality(c, state):
    names = {f"{info[0]}_{name}_{read}": info for name, info in LIBRARIES.items() for read in ("forward", "reverse")}
    raw = newest_output(state["collections"], "fastqc", "txt", "FastQC on .*: RawData")
    pages = newest_output(state["collections"], "fastqc", "html", "FastQC on .*: Webpage")
    finished(c, "FastQC: Webpage", pages, len(names))
    if finished(c, "FastQC: RawData", raw, len(names)):
        found = {"/".join(e["path"]): e["content"] for e in raw["elements"]}
        c.equal("FastQC: names", sorted(found), sorted(names))
        c.true("FastQC: version", all("/fastqc/0.74+galaxy1" in e["tool"] for e in raw["elements"]), raw["elements"][0]["tool"])
        if sorted(found) == sorted(names):
            c.equal("FastQC: reads in each file", {n: v["reads"] for n, v in found.items()}, {n: i[3] for n, i in names.items()})
            check_curves(c, {n: v["gc_counts"] for n, v in found.items()})
    report = newest_output(state["datasets"], "multiqc", "html", "MultiQC on .*: Webpage")
    stats = newest_output(state["datasets"], "multiqc", "tabular", "MultiQC on .*: Stats")
    finished(c, "MultiQC: Webpage", report)
    if finished(c, "MultiQC: Stats", stats):
        c.equal("MultiQC: samples", stats["content"]["samples"], sorted(names))
        c.true("MultiQC: version", "/multiqc/1.35+galaxy8" in stats["tool"], stats["tool"])
    if raw and report and stats:
        # Galaxy names each result after the number of its input
        wanted = f"MultiQC on collection {raw['number']}: "
        c.equal("MultiQC: made from the newest FastQC RawData", [report["name"], stats["name"]], [wanted + "Webpage", wanted + "Stats"])


def check_curves(c, counts):
    """The limits sit between the values of the first run: see runs/workbook-import/2026-12-26-explore-1/findings.md."""
    peak = {name: max(range(len(v)), key=smooth(v).__getitem__) for name, v in counts.items()}
    c.true("GC: the RYC files peak at 38 to 41", all(38 <= p <= 41 for n, p in peak.items() if n.startswith("RYC")), str(peak))
    c.true("GC: the 7-LMG files peak at 62 to 67", all(62 <= p <= 67 for n, p in peak.items() if "7-LMG" in n), str(peak))
    c.true("GC: the 6-LMG files peak at 45 to 48", all(45 <= p <= 48 for n, p in peak.items() if "6-LMG" in n), str(peak))
    # Look for a second hump where the other phage has its main one
    humps = {name: second_hump(v, 40, 52) if "7-LMG" in name else second_hump(v, 58, 68) for name, v in counts.items()}
    c.true("GC: both 6-LMG files have a second hump", all(is_clear(h) for n, h in humps.items() if "6-LMG" in n), str(humps))
    c.true("GC: no other file has one", not any(is_clear(h) for n, h in humps.items() if "6-LMG" not in n), str(humps))
    tails = {name: round(max(smooth(v)[56:]), 2) for name, v in counts.items() if name.startswith("RYC")}
    c.true("GC: the tails of the RYC files stay below 0.5%", max(tails.values()) < 0.5, str(tails))


def check_task(c, state):
    """The final task asks for groups by isolation site. The reader may choose any collection name."""
    found = newest(state, test=lambda x: x["type"] == "list:list:paired" and x["name"] != GROUPED
                   and all(e["source"] for e in x["elements"]) and all((e["tool"] or "").startswith("__DATA_FETCH__") for e in x["elements"]))
    c.true("final task: a second grouped collection exists", found, "no other imported collection with two levels of groups")
    if found:
        c.equal("final task: groups", group_sizes(found), dict(Counter(info[1] for info in LIBRARIES.values())))
        reads_in_place(c, "final task", found, sources(lambda name, info: (info[1], name)))


def read_state(galaxy, history=HISTORY):
    """The history as the checks above read it, and what `capture.py` saves of it, which has the settings of each job."""
    return {**Capture(galaxy).everything([history]), **history_state(galaxy, history, CONTENTS)}


def save_state(state, path):
    path.write_text(json.dumps(state, indent=1).replace(str(Path.home()), "~") + "\n")


CHECKS = {"grouped": check_grouped, "quality": check_quality, "task": check_task}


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
    state = json.loads(args.state.read_text()) if args.state else read_state(Galaxy.from_account(args.account), args.history)
    if args.save:
        save_state(state, args.save)
    c = run_checks(state, args.stage or STAGES)
    c.report()
    sys.exit(1 if c.failed else 0)


if __name__ == "__main__":
    main()
