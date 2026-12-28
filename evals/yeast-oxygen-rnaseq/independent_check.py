"""Check the yeast inputs and screen for ANB1 and HEM13 independently of Galaxy."""

import argparse
import csv
import gzip
import hashlib
import shutil
import sys
import urllib.request
from collections import Counter
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent
MANIFEST = HERE.parents[1] / "planning/guides/yeast-oxygen-rnaseq/runs.tsv"
FASTA = ("https://hgdownload.soe.ucsc.edu/goldenPath/sacCer3/bigZips/sacCer3.fa.gz",
         3820548, "4a2c1e56c14eb8b0e2fac3992a7260ed")
GTF = ("https://zenodo.org/records/13987631/files/Saccharomyces_cerevisiae.R64-1-1.113.gtf",
       10588901, "4acc763c343072dba17fcda96bdfe580")
GENES = {"YJR047C": "ANB1", "YDR044W": "HEM13"}


def source(folder, prepare, url, size, md5, name=None):
    path = folder / (name or url.rsplit("/", 1)[1])
    candidate = path
    if prepare and not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        candidate = path.with_name(path.name + ".part")
        offset = candidate.stat().st_size if candidate.exists() else 0
        if offset < size:
            request = urllib.request.Request(url, headers={"Range": f"bytes={offset}-"} if offset else {})
            with urllib.request.urlopen(request, timeout=45) as response:
                if response.status == 206 and not response.headers.get("Content-Range", "").startswith(f"bytes {offset}-"):
                    sys.exit(f"{path}: unexpected byte range")
                with candidate.open("ab" if response.status == 206 else "wb") as out:
                    shutil.copyfileobj(response, out)
    if not candidate.is_file():
        sys.exit(f"{path} is missing. Run with --prepare to fetch the inputs.")
    if candidate.stat().st_size != size:
        sys.exit(f"{candidate}: expected {size} bytes, found {candidate.stat().st_size}")
    with candidate.open("rb") as stream:
        if hashlib.file_digest(stream, "md5").hexdigest() != md5:
            sys.exit(f"{candidate}: MD5 mismatch")
    if candidate != path:
        candidate.rename(path)
    return path


def reverse_complement(word):
    return word.translate(bytes.maketrans(b"ACGT", b"TGCA"))[::-1]


def unique_prefixes(fasta, gtf):
    genome = {}
    with gzip.open(fasta) as stream:
        for line in stream:
            if line.startswith(b">"):
                chrom = line[1:].strip().decode()
                genome[chrom] = bytearray()
            else:
                genome[chrom].extend(line.strip().upper())
    genome = {chrom: bytes(seq) for chrom, seq in genome.items()}
    targets = {}
    with gtf.open() as stream:
        for row in csv.reader(stream, delimiter="\t"):
            if row[0].startswith("#") or row[2] != "exon":
                continue
            gene = GENES.get(row[8].split('"')[1])
            if gene:
                exon = genome[row[0]][int(row[3]) - 1:int(row[4])]
                for i in range(len(exon) - 30):
                    word = exon[i:i + 31]
                    targets[word] = targets[reverse_complement(word)] = gene
    # Count only target words while scanning both orientations across all chromosomes.
    copies = Counter()
    for seq in genome.values():
        for i in range(len(seq) - 30):
            word = seq[i:i + 31]
            if word in targets:
                copies[word] += 1
                copies[reverse_complement(word)] += 1
    unique = {word: gene for word, gene in targets.items() if copies[word] == 1}
    if set(unique.values()) != set(GENES.values()):
        sys.exit("Missing unique prefixes for at least one gene")
    return unique


def screen(row, paths, targets):
    run = row["run_accession"]
    hits = Counter()
    pairs = 0
    with gzip.open(paths[0]) as r1, gzip.open(paths[1]) as r2:
        for pairs, (a, b) in enumerate(zip(r1, r2, strict=True), 1):
            if a.split()[0] != b.split()[0]:
                sys.exit(f"{run}: mismatched mates at pair {pairs}")
            gene = targets.get(next(r1)[:31])
            if gene:
                hits[gene] += 1
            next(r2)  # R2 sequence
            for _ in range(2):  # + line and qualities
                next(r1)
                next(r2)
    if pairs != int(row["read_count"]):
        sys.exit(f"{run}: expected {row['read_count']} pairs, found {pairs}")
    return {gene: hits[gene] * 1e6 / pairs for gene in GENES.values()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prepare", action="store_true", help="fetch any missing files before checking")
    parser.add_argument("--references", type=Path, default=HERE / "test-data", help="folder for sacCer3.fa.gz")
    args = parser.parse_args()
    data = HERE / "test-data"
    fasta = source(args.references, args.prepare, *FASTA)
    gtf = source(data, args.prepare, *GTF, name="yeast.gtf")
    with MANIFEST.open() as table:
        rows = list(csv.DictReader(table, delimiter="\t"))
    if sorted(r["run_accession"] for r in rows) != [f"SRR5220{i}" for i in range(175, 181)]:
        sys.exit("Expected six distinct runs SRR5220175 through SRR5220180")
    inputs = []
    for row in rows:
        fields = (row[k].split(";") for k in ("fastq_https", "fastq_bytes", "fastq_md5"))
        paths = [source(data, args.prepare, url, int(size), md5) for url, size, md5 in zip(*fields, strict=True)]
        if [p.name for p in paths] != [f"{row['run_accession']}_{m}.fastq.gz" for m in (1, 2)]:
            sys.exit(f"Unexpected mate order for {row['run_accession']}")
        inputs.append((row, paths))
    targets = unique_prefixes(fasta, gtf)
    groups = {"air": [], "argon": []}
    print("run\tcondition\tpairs\tANB1_per_million_R1\tHEM13_per_million_R1")
    for row, paths in inputs:
        group = {"BY": "air", "ArgonST": "argon"}[row["sample_title"].split()[0]]
        rates = screen(row, paths, targets)
        groups[group].append(rates)
        print(row["run_accession"], group, row["read_count"], *(f"{r:.1f}" for r in rates.values()), sep="\t")
    for group, results in groups.items():
        if len(results) != 3:
            sys.exit(f"Expected three samples for {group}")
        averages = [mean(r[gene] for r in results) for gene in GENES.values()]
        print("mean", group, "-", *(f"{r:.1f}" for r in averages), sep="\t")


if __name__ == "__main__":
    main()
