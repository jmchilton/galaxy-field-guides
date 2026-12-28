# /// script
# requires-python = ">=3.12"
# dependencies = ["rdata==1.1.0", "numpy==2.5.5"]
# ///
"""Prepare the airway inputs and check within-line changes without Galaxy or DESeq2."""

import argparse
import csv
import gzip
import hashlib
import io
import shutil
import tarfile
import urllib.request
import warnings
from pathlib import Path

import numpy as np
import rdata

HERE = Path(__file__).resolve().parent
PLAN = HERE.parents[1] / "planning/guides/airway-paired-rnaseq"
AIRWAY = ("https://bioconductor.org/packages/3.24/data/experiment/src/contrib/airway_1.34.0.tar.gz",
          24756330, "e317068add8ee4e27089712e4c131dbee21452622781700fb08ce2a946e189bd")
GTF = ("https://ftp.ensembl.org/pub/release-75/gtf/homo_sapiens/Homo_sapiens.GRCh37.75.gtf.gz",
       39344043, "770f48d9aecd9bdecdf147fd141c23670b215bccbdbfa459048f45b02581c2ed")
GENE = "ENSG00000103196"


def check(ok, message):
    if not ok:
        raise SystemExit(message)


def verify(path, size, sha256):
    check(path.is_file(), f"Missing {path}. Use --prepare to fetch or create it.")
    check(path.stat().st_size == size, f"{path} should have {size} bytes")
    with path.open("rb") as stream:
        check(hashlib.file_digest(stream, "sha256").hexdigest() == sha256, f"SHA-256 mismatch for {path}")


def obtain(folder, prepare, url, size, sha256):
    path = folder / "sources" / url.rsplit("/", 1)[1]
    if prepare and not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".gz.part")
        request = urllib.request.Request(url, headers={"User-Agent": "Galaxy-Field-Guides/1.0"})
        with urllib.request.urlopen(request, timeout=90) as stream, part.open("wb") as out:
            shutil.copyfileobj(stream, out)
        verify(part, size, sha256)
        part.rename(path)
    else:
        verify(path, size, sha256)
    return path


def read_package(archive):
    with tarfile.open(archive) as tar:
        # rdata exposes the underlying slots of these Bioconductor classes.
        with warnings.catch_warnings():
            warnings.filterwarnings("ignore", message="Missing constructor for R class", category=UserWarning)
            data = io.BytesIO(tar.extractfile("airway/data/airway.RData").read())
            airway = rdata.read_rda(data)["airway"]
        table = io.TextIOWrapper(tar.extractfile("airway/inst/extdata/sample_table.csv"))
        samples = {row["Run"]: row for row in csv.DictReader(table)}
    matrix = airway.assays.data.listData["counts"]
    genes = airway.rowRanges.partitioning.NAMES
    check(np.array_equal(genes, airway.rowRanges.elementMetadata.listData["gene_id"]), "Gene labels disagree")
    check(matrix.shape == (63677, 8) and len(set(genes)) == 63677, "Unexpected gene or sample count")
    check(np.issubdtype(matrix.dtype, np.integer) and matrix.min() >= 0, "Expected nonnegative integers")
    return matrix, genes, airway.colData, samples


def export(folder, prepare, rows, matrix, genes, columns, samples):
    with (PLAN / "runs.tsv").open() as table:
        runs = {row["run_accession"]: row for row in csv.DictReader(table, delimiter="\t")}
    check(len(runs) == len(rows) == 8 and set(runs) == set(columns.rownames), "Run list mismatch")
    pairs = {}
    for i, row in enumerate(rows):
        run = columns.rownames[i]
        line, condition = row["cell_line"], row["Condition"]
        sample = samples[run]
        fields = ("Run", "cell", "dex", "albut", "SampleName", "BioSample")
        expected = (run, line, {"dex": "trt", "untreated": "untrt"}[condition], "untrt",
                    runs[run]["sample_alias"], runs[run]["sample_accession"])
        check(tuple(sample[k] for k in fields) == expected == tuple(columns.listData[k][i] for k in fields),
              f"{run} package and archive metadata disagree")
        check(runs[run]["sample_title"].lower() == f"{line}_{condition}".lower(), f"{run} title mismatch")
        check(row["file"] == run + ".tabular", f"Wrong filename for {run}")
        pairs.setdefault(line, {})[condition] = i
        path = folder / row["file"]
        values = (f"{g}\t{v}\n" for g, v in zip(genes, matrix[:, i], strict=True))
        content = ("gene_id\tcount\n" + "".join(values)).encode()
        check(hashlib.sha256(content).hexdigest() == row["sha256"], f"{run} export differs from counts.tsv")
        if prepare and not path.exists():
            path.write_bytes(content)
        verify(path, int(row["bytes"]), row["sha256"])
    check(len(pairs) == 4 and all(set(p) == {"untreated", "dex"} for p in pairs.values()), "Expected four pairs")
    return pairs


def annotation(archive, prepare, genes):
    path = archive.parent.parent / archive.stem
    if prepare and not path.exists():
        part = path.with_suffix(".gtf.part")
        with gzip.open(archive) as stream, part.open("wb") as out:
            shutil.copyfileobj(stream, out)
        part.rename(path)
    verify(path, 847928511, "84a3e413718ccfb793943a5c62b794042b51fc617808665518486b6a944156a4")
    ids = set()
    with path.open() as gtf:
        for line in gtf:
            if "\texon\t" in line:
                gene = line.split('gene_id "', 1)[1].split('"', 1)[0]
                ids.add(gene)
                if gene == GENE:
                    check('gene_name "CRISPLD2";' in line, "Unexpected gene name")
    check(ids == set(genes), "Exon gene IDs differ from the count matrix")


def report(matrix, genes, pairs):
    # Median of log ratios over genes positive in every sample.
    log_counts = np.log(matrix[(matrix > 0).all(axis=1)])
    size = np.exp(np.median(log_counts - log_counts.mean(axis=1, keepdims=True), axis=0))
    normalized = matrix[genes == GENE][0] / size
    print(f"{len(genes)} genes, {len(log_counts)} used for normalization")
    print("cell_line\tuntreated\tdex\tdex/untreated")
    for line, pair in pairs.items():
        control, dex = normalized[pair["untreated"]], normalized[pair["dex"]]
        print(f"{line}\t{control:.4f}\t{dex:.4f}\t{dex / control:.4f}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prepare", action="store_true", help="download and export missing files")
    parser.add_argument("--data", type=Path, default=HERE / "test-data")
    args = parser.parse_args()
    package = obtain(args.data, args.prepare, *AIRWAY)
    gtf = obtain(args.data, args.prepare, *GTF)
    with (PLAN / "counts.tsv").open() as table:
        rows = list(csv.DictReader(table, delimiter="\t"))
    matrix, genes, columns, samples = read_package(package)
    pairs = export(args.data, args.prepare, rows, matrix, genes, columns, samples)
    annotation(gtf, args.prepare, genes)
    report(matrix, genes, pairs)


if __name__ == "__main__":
    main()
