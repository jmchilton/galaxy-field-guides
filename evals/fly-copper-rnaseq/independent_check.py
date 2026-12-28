"""Verify the fly inputs and screen for MtnA independently of Galaxy. See README.md."""

import argparse
import csv
import gzip
import hashlib
import shutil
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
MANIFEST = HERE.parents[1] / "planning/guides/fly-copper-rnaseq/runs.tsv"
UCSC = "https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/"
FASTA = (UCSC + "GCF_000001215.4.fa.gz", 46805731, "c3226c7ab0057297fa9f42d5a3b952f8")
GTF = (UCSC + "genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz",
       5139617, "dcc1569a007289b361e28fe3d8253eee")


def verify(path, size, md5):
    if not path.is_file():
        sys.exit(f"{path} is missing. Run with --prepare to fetch the inputs.")
    if path.stat().st_size != size:
        sys.exit(f"{path}: expected {size} bytes, found {path.stat().st_size}")
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "md5").hexdigest() != md5:
            sys.exit(f"{path}: MD5 mismatch")


def source(folder, prepare, url, size, md5):
    path = folder / url.rsplit("/", 1)[1]
    if prepare and not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".gz.part")
        offset = part.stat().st_size if part.exists() else 0
        if offset < size:
            request = urllib.request.Request(url, headers={"Range": f"bytes={offset}-"} if offset else {})
            with urllib.request.urlopen(request, timeout=45) as response:
                if response.status == 206 and not response.headers.get("Content-Range", "").startswith(f"bytes {offset}-"):
                    sys.exit(f"{path}: unexpected byte range")
                with part.open("ab" if response.status == 206 else "wb") as out:
                    shutil.copyfileobj(response, out)
        verify(part, size, md5)
        part.rename(path)
    else:
        verify(path, size, md5)
    return path


def prefixes(fasta):
    # MtnA is on the minus strand. R1 in a reverse-stranded library reads the plus strand.
    with gzip.open(fasta) as stream:
        for line in stream:
            if line.strip() == b">NT_033777.3":
                break
        chrom = bytearray()
        for line in stream:
            if line.startswith(b">"):
                break
            chrom.extend(line.strip().upper())
    if len(chrom) < 9784370:
        sys.exit("Missing MtnA region on NT_033777.3")
    # Shared exon intervals in the RefSeq GTF, one-based inclusive.
    return {bytes(chrom[i:i + 31]) for start, end in [(9783778, 9783959), (9784224, 9784370)]
            for i in range(start - 1, end - 30)}


def count(row, paths, targets):
    run = row["run_accession"]
    hits = pairs = 0
    with gzip.open(paths[0]) as r1, gzip.open(paths[1]) as r2:
        for pairs, (a, b) in enumerate(zip(r1, r2, strict=True), 1):
            if a.split()[0] != b.split()[0]:
                sys.exit(f"{run}: mismatched mates at pair {pairs}")
            hits += next(r1)[:31] in targets
            next(r2)  # R2 sequence
            next(r1), next(r2)  # skip the two + lines
            if next(r1) != b"?" * 38 + b"\n" or next(r2) != b"?" * 38 + b"\n":
                sys.exit(f"{run}: unexpected quality string at pair {pairs}")
    if pairs != int(row["read_count"]):
        sys.exit(f"{run}: expected {row['read_count']} pairs, found {pairs}")
    _, strain, treatment, _ = row["sample_alias"].split("_")
    condition = {"NA": "control", "Cu": "copper"}[treatment]
    print(run, strain, condition, pairs, hits, f"{hits * 1e6 / pairs:.1f}", sep="\t", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prepare", action="store_true", help="fetch any missing files before checking")
    parser.add_argument("--references", type=Path, default=HERE / "test-data", help="folder for UCSC archives")
    args = parser.parse_args()
    data = HERE / "test-data"
    fasta = source(args.references, args.prepare, *FASTA)
    archive = source(args.references, args.prepare, *GTF)
    gtf = data / "fly.gtf"
    if args.prepare and not gtf.exists():
        data.mkdir(parents=True, exist_ok=True)
        with gzip.open(archive) as stream:
            with gtf.with_suffix(".gtf.part").open("wb") as out:
                shutil.copyfileobj(stream, out)
        gtf.with_suffix(".gtf.part").rename(gtf)
    verify(gtf, 90825251, "97255d7c4ad42acf4dea44e78baaff0a")
    with MANIFEST.open() as table:
        rows = list(csv.DictReader(table, delimiter="\t"))
    if {r["run_accession"] for r in rows} != {f"SRR2524230{i}" for i in range(8)} or len(rows) != 8:
        sys.exit("Expected eight distinct runs SRR25242300 through SRR25242307")
    inputs = []
    for row in rows:
        fields = (row[k].split(";") for k in ("fastq_https", "fastq_bytes", "fastq_md5"))
        paths = [source(data, args.prepare, url, int(size), md5) for url, size, md5 in zip(*fields, strict=True)]
        if [p.name for p in paths] != [f"{row['run_accession']}_{m}.fastq.gz" for m in (1, 2)]:
            sys.exit(f"Unexpected mate order for {row['run_accession']}")
        inputs.append((row, paths))
    targets = prefixes(fasta)
    print("run\tstrain\tcondition\tpairs\thits\thits_per_million_R1")
    for row, paths in inputs:
        count(row, paths, targets)
    print("Every ENA base has quality '?' (Q30). These files cannot show variation in base quality.", file=sys.stderr)


if __name__ == "__main__":
    main()
