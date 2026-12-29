"""Offline readiness check for the pinned BioNeMo 2.7.1 human BRCA1 panel."""

import argparse
from collections import Counter
from dataclasses import dataclass
from decimal import Decimal
from fractions import Fraction
import gzip
import hashlib
from itertools import groupby
import json
import math
from pathlib import Path
import random
import re
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ASSEMBLY = "GRCh37.p13"
CONTIG = "NC_000017.10"
WINDOW = 8192
CLASSES = {"LOF": 823, "INT": 249, "FUNC": 2821}
WORKBOOK_SHA256 = "0100fc651b6ec6015f02a5813660afdcf9cf3969790992104e99e74f7348d0fd"
REFERENCE_SHA256 = "d50b4616790d7352c5025bcf9070a4de4f76bab41c6d2dcd504382c67c5534fb"
COHORT_SHA256 = {
    "pipeline": "80cd075e343987e772a51d10def657f4ee4860f1b3ac679926a7f74b400e44ea",
    "full": "4d9c144d6d9fbd671a726fe87ad9d8118fb136985c98a1f03e4c6c74ee61c3bb",
}
FIELDS = ("chromosome", "position (hg19)", "reference", "alt", "function.score.mean", "func.class")
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


@dataclass(frozen=True)
class Variant:
    position: int
    ref: str
    alt: str
    label: str

    @property
    def reference_key(self):
        return CONTIG, self.position, self.ref

    @property
    def alternate_key(self):
        return (*self.reference_key, self.alt)


def verify_digest(path, expected, name):
    with path.open("rb") as source:
        actual = hashlib.file_digest(source, "sha256").hexdigest()
    if actual != expected:
        raise ValueError(f"{name} SHA-256 does not match the pinned source")


def read_variants(path):
    variants = []
    with ZipFile(path) as book:
        strings = ["".join(item.itertext()) for item in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        with book.open("xl/worksheets/sheet1.xml") as sheet:
            for _, row in ET.iterparse(sheet, events=("end",)):
                if not row.tag.endswith("}row"):
                    continue
                number = int(row.get("r"))
                if number < 3:
                    row.clear()
                    continue
                cells = {}
                for cell in row:
                    value = cell.find("s:v", NS)
                    if value is not None and value.text is not None:
                        column = re.match(r"[A-Z]+", cell.get("r")).group()
                        cells[column] = strings[int(value.text)] if cell.get("t") == "s" else value.text
                row.clear()
                if number == 3:
                    columns = {title: column for column, title in cells.items()}
                    selected = [columns[field] for field in FIELDS]
                    continue
                fields = [cells.get(column) for column in selected]
                if all(field is None for field in fields):
                    continue
                chrom, pos, ref, alt, score, label = fields
                if (
                    None in fields or chrom != "17" or int(pos) < 1 or
                    ref not in {"A", "C", "G", "T"} or alt not in {"A", "C", "G", "T"} or ref == alt or
                    not Decimal(score).is_finite() or label not in CLASSES
                ):
                    raise ValueError("Worksheet contains an ineligible BRCA1 row")
                variants.append(Variant(int(pos), ref, alt, label))
    if Counter(row.label for row in variants) != CLASSES:
        raise ValueError("Assay class counts changed")
    if len({row.alternate_key for row in variants}) != len(variants):
        raise ValueError("Worksheet contains duplicate allele keys")
    return variants


def verify_reference(path, variants):
    expected = {row.position: row.ref for row in variants}
    if len(expected) != len({row.reference_key for row in variants}):
        raise ValueError("Assay rows disagree about the REF at a shared position")
    positions = iter(sorted(expected))
    position = next(positions, None)
    length = 0
    with gzip.open(path, "rb") as fasta:
        if fasta.readline().split(maxsplit=1)[:1] != [f">{CONTIG}".encode("ascii")]:
            raise ValueError("Unexpected reference record")
        for line in fasta:
            bases = line.rstrip(b"\r\n")
            if bases.startswith(b">"):
                raise ValueError("Expected one reference record")
            end = length + len(bases)
            while position is not None and position <= end:
                if bases[position - length - 1] != ord(expected[position]):
                    raise ValueError("An assay REF does not match the pinned reference")
                position = next(positions, None)
            length = end
    if length != 81_195_210 or position is not None:
        raise ValueError("Unexpected reference length or position outside the reference")
    if any(not WINDOW // 2 < row.position <= length - WINDOW // 2 + 1 for row in variants):
        raise ValueError("A benchmark window would need clipping")


def notebook_permutation(size):
    """Legacy NumPy RandomState(42) shuffle with its integer seeding and masked draws."""
    words = [42]
    for index in range(1, 624):
        last = words[-1]
        words.append((1812433253 * (last ^ (last >> 30)) + index) & 0xffffffff)
    rng = random.Random()
    rng.setstate((3, (*words, 624), None))
    order = list(range(size))
    for index in range(size - 1, 0, -1):
        mask = (1 << index.bit_length()) - 1
        chosen = rng.getrandbits(32) & mask
        while chosen > index:
            chosen = rng.getrandbits(32) & mask
        order[index], order[chosen] = order[chosen], order[index]
    return order


def sample_pipeline(variants):
    positives = [row for row in variants if row.label == "LOF"]
    negatives = [row for row in variants if row.label != "LOF"]
    count = (len(positives) + 19) // 20
    sample = [group[index] for group in (positives, negatives) for index in notebook_permutation(len(group))[:count]]
    return [sample[index] for index in notebook_permutation(len(sample))]


def cohort_info(variants):
    digest = hashlib.sha256(b"brca1-bionemo-2.7.1-cohort-v1\n")
    for row in variants:
        digest.update(f"{ASSEMBLY}\t{CONTIG}\t{row.position}\t{row.ref}\t{row.alt}\t{row.label}\n".encode("ascii"))
    return {
        "rows": len(variants),
        "reference_keys": len({row.reference_key for row in variants}),
        "classes": dict(Counter(row.label for row in variants)),
        "sha256": digest.hexdigest(),
    }


def score_index(records, expected, checkpoint):
    scores = {}
    for source, key, score in records:
        if source != checkpoint:
            raise ValueError("Mixed checkpoint scores")
        if key in scores:
            raise ValueError("Duplicate score key")
        if not math.isfinite(score):
            raise ValueError("Nonfinite score")
        scores[key] = score
    if scores.keys() != expected:
        raise ValueError("Missing or unexpected score key")
    return scores


def joined_deltas(variants, reference_scores, alternate_scores, checkpoint):
    references = score_index(reference_scores, {row.reference_key for row in variants}, checkpoint)
    alternates = score_index(alternate_scores, {row.alternate_key for row in variants}, checkpoint)
    return [alternates[row.alternate_key] - references[row.reference_key] for row in variants]


def score_ranks(rows):
    """Mann–Whitney U from the average ranks of tied values."""
    positives = sum(label for label, _ in rows)
    negatives = len(rows) - positives
    if not positives or not negatives:
        raise ValueError("AUROC needs both assay classes")
    below = doubled = 0
    for _, tied in groupby(sorted(rows, key=lambda row: row[1]), key=lambda row: row[1]):
        group = list(tied)
        doubled += (2 * below + len(group) + 1) * sum(label for label, _ in group)
        below += len(group)
    return Fraction(doubled - positives * (positives + 1), 2 * positives * negatives)


def score_pairs(rows):
    """Independent enumeration of positive–negative wins with half credit for ties."""
    positives = [score for label, score in rows if label]
    negatives = [score for label, score in rows if not label]
    points = sum(2 if positive > negative else positive == negative
                 for positive in positives for negative in negatives)
    return Fraction(points, 2 * len(positives) * len(negatives))


def verify_mock_scores(variants):
    for checkpoint, stride in (("starting", 3), ("tuned", 11)):
        expected = [(index * stride) % 41 - 20 for index in range(len(variants))]
        values = {row.reference_key: -100 - row.position % 19 for row in variants}
        refs = [(checkpoint, key, score) for key, score in sorted(values.items(), reverse=True)]
        alts = [(checkpoint, row.alternate_key, values[row.reference_key] + delta)
                for row, delta in reversed(list(zip(variants, expected, strict=True)))]
        deltas = joined_deltas(variants, refs, alts, checkpoint)
        if deltas != expected:
            raise ValueError("The keyed join changed a fabricated delta")
        signed = [(row.label == "LOF", -delta) for row, delta in zip(variants, deltas, strict=True)]
        if score_ranks(signed) != score_pairs(signed):
            raise ValueError("Signed AUROC calculations disagree")

        source, key, _ = alts[0]
        bad_tables = (
            (alts[1:], "Missing or unexpected score key"),
            ([*alts, alts[0]], "Duplicate score key"),
            ([*alts, (source, ("unexpected",), -100)], "Missing or unexpected score key"),
            ([("different checkpoint", key, -100), *alts[1:]], "Mixed checkpoint scores"),
            ([(source, key, float("nan")), *alts[1:]], "Nonfinite score"),
        )
        for broken, message in bad_tables:
            try:
                joined_deltas(variants, refs, broken, checkpoint)
            except ValueError as error:
                if str(error) == message:
                    continue
                raise
            raise ValueError(f"Malformed score table was accepted: {message}")


def verify_score_sign():
    # These are fabricated delta scores with an independently countable tie.
    deltas = [(True, -4), (True, -2), (False, -2), (False, 0)]
    signed = [(label, -delta) for label, delta in deltas]
    paired = [(True, 4), (True, 3), (False, 2), (False, 0)]
    for calculate in (score_ranks, score_pairs):
        baseline = calculate(signed)
        if baseline != Fraction(7, 8) or calculate(deltas) != Fraction(1, 8):
            raise ValueError("The positive assay class or score direction is wrong")
        if calculate(paired) - baseline != Fraction(1, 8):
            raise ValueError("The paired AUROC change is wrong")


def main():
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument("--workbook", required=True, type=Path)
    arguments.add_argument("--reference", required=True, type=Path)
    args = arguments.parse_args()
    try:
        verify_digest(args.workbook, WORKBOOK_SHA256, "Workbook")
        verify_digest(args.reference, REFERENCE_SHA256, "Chromosome 17 reference")
        full = read_variants(args.workbook)
        verify_reference(args.reference, full)
        cohorts = {"pipeline": sample_pipeline(full), "full": full}
        info = {name: cohort_info(rows) for name, rows in cohorts.items()}
        if {name: result["sha256"] for name, result in info.items()} != COHORT_SHA256:
            raise ValueError("A frozen cohort digest changed")
        verify_score_sign()
        for rows in cohorts.values():
            verify_mock_scores(rows)
    except (OSError, ValueError) as error:
        arguments.exit(1, f"BRCA1 preflight failed: {error}\n")
    print(json.dumps({
        "cohorts": info,
        "reference_concordance": "pass",
        "fabricated_score_joins_and_signed_auroc": "pass",
    }, indent=2))


if __name__ == "__main__":
    main()
