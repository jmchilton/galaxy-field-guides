#!/usr/bin/env python3
"""Check the guide's biology without Galaxy, FastQC or MultiQC.

    python3 evals/workbook-import/independent_check.py <folder> > evals/workbook-import/independent.json

Downloads the 14 read files from Zenodo and the three published genomes from ENA into <folder>
(75 MB, kept for next time), then for each file:

- counts reads and works out the GC content of each read, and
- matches each forward read to the genomes by shared 25-base sequences. A read counts for a genome
  if it shares at least one 25-mer with that genome only.

Three more calculations explain what the GC content alone doesn't:

- why reverse reads run high: the GC content of each read of 7-LMG beside that of the piece of the genome
  under it, and the share of wrong bases along the read. The reads are placed without gaps, so a
  missing or extra base makes the values after it too high.
- what the thin tail of B-VC near 60% GC is.
- what the reads of S-VC are that match none of the three phages: 25-mers shared with six published
  genomes of the host, Vibrio coralliilyticus, and with PhiX, which many labs add to a sequencing run.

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
# Two chromosomes for each strain: OCN014, RE98, SNUTY-1, 58, SCSIO 43001, Rb102
HOST = ["CP009264", "CP009265", "CP009617", "CP009618", "CP020453", "CP020454", "CP016556", "CP016557",
        "CP024627", "CP024628", "CP120719", "CP120720"]
PHIX = "J02482"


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


def gc_percent(sequence):
    return 100 * (sequence.count("G") + sequence.count("C")) / len(sequence)


def reads_beside_genome(name, phage, mate, folder, window=50):
    """GC content of the reads and of the genome under them, and the share of wrong bases along the read."""
    places = {}
    strands = genome(folder / f"{GENOMES[phage]}.fasta")
    for number, strand in enumerate(strands):
        for i in range(len(strand) - K + 1):
            places.setdefault(strand[i:i + K], (number, i))
    placed, read_gc, genome_gc, wrong, compared = 0, 0, 0, Counter(), Counter()
    for read in sequences(folder / f"{LIBRARIES[name]}_{mate}.fastq.gz"):
        hit = next(((places[read[i:i + K]], i) for i in range(len(read) - K + 1) if read[i:i + K] in places), None)
        if not hit:
            continue
        (strand, position), offset = hit
        start = position - offset
        if start < 0 or start + len(read) > len(strands[strand]):
            continue
        under = strands[strand][start:start + len(read)]
        placed, read_gc, genome_gc = placed + 1, read_gc + gc_percent(read), genome_gc + gc_percent(under)
        for i, (a, b) in enumerate(zip(read, under)):
            compared[i // window] += 1
            wrong[i // window] += a != b
    return {"reads_placed": placed, "mean_gc_of_reads": round(read_gc / placed, 1), "mean_gc_of_genome_under_them": round(genome_gc / placed, 1),
            "percent_wrong_in_each_50_bases": [round(100 * wrong[w] / compared[w], 1) for w in sorted(compared)]}


def unmatched_reads(name, folder):
    """What the forward reads are that share nothing with the three phages. Indexes the reads, not the genomes, to need little memory."""
    phages = {kmer for a in GENOMES.values() for strand in genome(folder / f"{a}.fasta") for kmer in kmers(strand)}
    total, left = 0, []
    for read in sequences(folder / f"{LIBRARIES[name]}_1.fastq.gz"):
        total += 1
        if not any(read[i:i + K] in phages for i in range(len(read) - K + 1)):
            left.append(read)
    owners = {}
    for number, read in enumerate(left):
        for kmer in kmers(read):
            owners.setdefault(kmer, []).append(number)

    def matching(accessions):
        found = set()
        for accession in accessions:
            for strand in genome(folder / f"{accession}.fasta"):
                for i in range(len(strand) - K + 1):
                    found.update(owners.get(strand[i:i + K], ()))
        return found

    host, phix = matching(HOST), matching([PHIX])
    return {"forward_reads": total, "match_none_of_the_phages": len(left), "of_these_match_the_host": len(host), "of_these_match_phix": len(phix - host),
            "mean_gc_of_the_unmatched": round(sum(map(gc_percent, left)) / len(left), 1)}


def high_gc_reads(name, folder, limit=56):
    """Are the forward reads with a high GC content good reads? Mean quality, and how many match no phage."""
    phages = {p: {kmer for strand in genome(folder / f"{a}.fasta") for kmer in kmers(strand)} for p, a in GENOMES.items()}
    high, unmatched, quality, ryc_quality = 0, 0, 0, []
    with gzip.open(folder / f"{LIBRARIES[name]}_1.fastq.gz", "rt") as fh:
        while fh.readline():
            read, _, scores = fh.readline().strip(), fh.readline(), fh.readline().strip()
            mean = sum(map(ord, scores)) / len(scores) - 33
            found = {p for p, known in phages.items() if not known.isdisjoint(kmers(read))}
            if "RYC" in found:
                ryc_quality.append(mean)
            if gc_percent(read) >= limit:
                high, unmatched, quality = high + 1, unmatched + (not found), quality + mean
    return {"reads_with_gc_of_56_or_more": high, "of_these_match_no_phage": unmatched, "their_mean_quality": round(quality / high, 1),
            "mean_quality_of_reads_matching_ryc": round(sum(ryc_quality) / len(ryc_quality), 1)}


def main():
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for accession in [*GENOMES.values(), *HOST, PHIX]:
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
    with ProcessPoolExecutor(1) as pool:
        files = dict(pool.map(describe, jobs))
    errors = {f"7-LMG_{read}": reads_beside_genome("CKB-S1_7-LMG", "CKB-S1", mate, folder) for mate, read in ((1, "forward"), (2, "reverse"))}
    unmatched = {name: unmatched_reads(name, folder) for name in ("RYC_S-VC", "RYC_D101-VC")}
    json.dump({"genomes": genomes, "files": files, "reads_beside_genome": errors, "unmatched_reads": unmatched,
               "high_gc_reads": {"RYC_B-VC": high_gc_reads("RYC_B-VC", folder)}}, sys.stdout, indent=1)
    print()


if __name__ == "__main__":
    main()
