#!/usr/bin/env python3
"""Check the guide's biology without Galaxy, FastQC or MultiQC.

    python3 evals/workbook-import/independent_check.py <folder> > evals/workbook-import/independent.json

Downloads the 14 read files from Zenodo and the three published genomes from ENA into <folder>
(38 MB, kept for next time), then for each file:

- counts reads and works out the GC content of each read, and
- matches each forward read to the genomes by shared 25-base sequences. A read counts for a genome
  if it shares at least one 25-mer with that genome only.

Uses no code from the guide's tools, so agreement means more than a repeat of the same calculation.
"""

import gzip
import json
import sys
import urllib.request
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

READS = "https://zenodo.org/records/3263975/files"
GENOMES = {"RYC": "AP014858", "CKB-S1": "AP014887", "CKB-S2": "AP014888"}
LIBRARIES = {
    "RYC_B-VC": "DRX036147", "RYC_D101-VC": "DRX036148", "RYC_D3rd-VC": "DRX036149", "RYC_S-VC": "DRX036150",
    "RYC_VC-L": "DRX036151", "CKB-S1_7-LMG": "DRX036152", "CKB-S2_6-LMG": "DRX036164",
}
K = 25


def fetch(url, path):
    if not path.exists():
        partial = path.with_suffix(".part")
        urllib.request.urlretrieve(url, partial)
        partial.rename(path)
    return path


def sequences(path):
    with gzip.open(path, "rt") as fh:
        for number, line in enumerate(fh):
            if number % 4 == 1:
                yield line.strip()


def kmers(sequence):
    return {sequence[i:i + K] for i in range(len(sequence) - K + 1)}


def genome(path):
    sequence = "".join(line.strip() for line in path.read_text().splitlines() if not line.startswith(">")).upper()
    return sequence, sequence.translate(str.maketrans("ACGT", "TGCA"))[::-1]


def describe(job):
    name, mate, folder = job
    folder = Path(folder)
    index = {}
    if mate == 1:
        for phage, accession in GENOMES.items():
            for strand in genome(folder / f"{accession}.fasta"):
                for kmer in kmers(strand):
                    index.setdefault(kmer, set()).add(phage)
    histogram, matches, bases, gc_bases, reads = Counter(), Counter(), 0, 0, 0
    for read in sequences(folder / f"{LIBRARIES[name]}_{mate}.fastq.gz"):
        gc = read.count("G") + read.count("C")
        reads, bases, gc_bases = reads + 1, bases + len(read), gc_bases + gc
        histogram[round(100 * gc / len(read))] += 1
        if mate == 1:
            hits = Counter(p for kmer in kmers(read) for p in index.get(kmer, ()) if len(index[kmer]) == 1)
            matches[hits.most_common(1)[0][0] if len(hits) == 1 else "several" if hits else "none"] += 1
    result = {
        "reads": reads,
        "mean_gc": round(100 * gc_bases / bases, 1),
        "most_common_gc": histogram.most_common(1)[0][0],
        "percent_of_reads_with_gc_56_or_more": round(100 * sum(n for gc, n in histogram.items() if gc >= 56) / reads, 1),
    }
    if mate == 1:
        result["percent_of_reads_matching"] = {p: round(100 * matches[p] / reads, 1) for p in [*GENOMES, "several", "none"]}
    return f"{name}_{'forward' if mate == 1 else 'reverse'}", result


def main():
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for accession in GENOMES.values():
        fetch(f"https://www.ebi.ac.uk/ena/browser/api/fasta/{accession}", folder / f"{accession}.fasta")
    for experiment in LIBRARIES.values():
        for mate in (1, 2):
            fetch(f"{READS}/{experiment}_{mate}.fastq.gz", folder / f"{experiment}_{mate}.fastq.gz")
    genomes = {}
    for phage, accession in GENOMES.items():
        sequence = genome(folder / f"{accession}.fasta")[0]
        genomes[phage] = {"accession": accession, "bases": len(sequence),
                          "gc": round(100 * (sequence.count("G") + sequence.count("C")) / len(sequence), 1)}
    jobs = [(name, mate, str(folder)) for name in LIBRARIES for mate in (1, 2)]
    with ProcessPoolExecutor(3) as pool:
        files = dict(pool.map(describe, jobs))
    json.dump({"genomes": genomes, "files": files}, sys.stdout, indent=1)
    print()


if __name__ == "__main__":
    main()
