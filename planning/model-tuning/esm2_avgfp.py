"""Offline adapter for the fixed MaveDB avGFP fluorescence benchmark."""

import csv
import io
import json
import math
import random
import re
from collections import Counter
from dataclasses import dataclass
from hashlib import sha256
from itertools import product
from operator import index
from pathlib import Path

SCORE_SET = "urn:mavedb:00000080-a-2"
METADATA_SHA = "cd95b4270cf43d8b5504a419244822661093624956c4a0bf82b215767fa64db7"
SCORES_SHA = "712d9b11cd67bc0462ae012bb9a65ac53929954d3496baf32f1e4748bd1eab55"
REFERENCE_SHA = "dd295bd4496d5e13da909a2c59492f00f923f7957a774feeaafaf8c5c235828c"
SPLIT_SHA = "002303966626954cb220fe8346c949883ba99d1fe8d0937b89ed81a5baf959a3"

# The saved BioNeMo 2.7.1 notebook prints this order by tokenizer ID.
VOCAB = tuple("<cls> <pad> <eos> <unk> L A G V S E R T I D P K Q N F Y M H W C X B U Z O . - <null_1> <mask>".split())
TOKEN_ID = {token: idx for idx, token in enumerate(VOCAB)}
BOS, PAD, EOS, MASK = (TOKEN_ID[token] for token in ("<cls>", "<pad>", "<eos>", "<mask>"))
RESIDUES = dict(zip(
    "Ala Cys Asp Glu Phe Gly His Ile Lys Leu Met Asn Pro Gln Arg Ser Thr Val Trp Tyr".split(),
    "ACDEFGHIKLMNPQRSTVWY",
    strict=True,
))
MISSENSE = re.compile(r"p\.([A-Z][a-z]{2})([1-9][0-9]*)([A-Z][a-z]{2})")
CODONS = dict(zip(map("".join, product("TCAG", repeat=3)),
                  "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG"))


@dataclass(frozen=True)
class Measurement:
    accession: str
    position: int
    reference: str
    alternate: str
    fluorescence: float
    split: str


def verified_bytes(path, digest):
    data = Path(path).read_bytes()
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"Frozen avGFP input digest mismatch: {Path(path).name}")
    return data


def load_benchmark(metadata_path, scores_path):
    metadata = json.loads(verified_bytes(metadata_path, METADATA_SHA))
    if metadata["urn"] != SCORE_SET:
        raise ValueError("Unexpected MaveDB score set")
    dna = metadata["targetGenes"][0]["targetSequence"]["sequence"]
    translated = "".join(CODONS[dna[start:start + 3]] for start in range(0, len(dna), 3))
    reference = translated.removesuffix("*")
    if len(reference) != 237 or sha256(reference.encode()).hexdigest() != REFERENCE_SHA:
        raise ValueError("Unexpected avGFP assay translation")

    eligible = []
    for row in csv.DictReader(io.StringIO(verified_bytes(scores_path, SCORES_SHA).decode())):
        match = MISSENSE.fullmatch(row["hgvs_pro"])
        if not match:
            continue
        reference_code, number, alternate_code = match.groups()
        if reference_code not in RESIDUES or alternate_code not in RESIDUES:
            continue
        wild_type, alternate = RESIDUES[reference_code], RESIDUES[alternate_code]
        position = int(number)
        score = float(row["score"])
        if wild_type == alternate or reference[position - 1] != wild_type or not math.isfinite(score):
            raise ValueError("Invalid frozen single-substitution row")
        eligible.append((row["accession"], position, wild_type, alternate, score))

    positions = sorted({row[1] for row in eligible})
    random.Random(42).shuffle(positions)
    labels = ["train"] * 139 + ["validation"] * 46 + ["test"] * 48
    by_position = dict(zip(positions, labels, strict=True))
    split_tsv = "position\tsplit\n" + "".join(f"{p}\t{by_position[p]}\n" for p in sorted(positions))
    if sha256(split_tsv.encode()).hexdigest() != SPLIT_SHA:
        raise ValueError("Frozen avGFP position split digest mismatch")
    cohort = tuple(Measurement(*row, by_position[row[1]]) for row in eligible)
    if Counter(row.split for row in cohort) != {"train": 651, "validation": 218, "test": 215}:
        raise ValueError("Frozen avGFP cohort size mismatch")
    return reference, cohort


class SmokeAdapter:
    """Select one or two fixed training sites and join their saved logits."""

    def __init__(self, metadata_path, scores_path, site_count=2):
        if site_count not in (1, 2):
            raise ValueError("The smoke uses one or two training sites")
        self.reference, cohort = load_benchmark(metadata_path, scores_path)
        self.positions = tuple(sorted({row.position for row in cohort if row.split == "train"})[:site_count])
        self.measurements = tuple(row for row in cohort if row.position in self.positions)
        self.unmasked_ids = (BOS, *(TOKEN_ID[residue] for residue in self.reference), EOS)

    def write_inputs(self, destination):
        with Path(destination).open("x", encoding="utf-8", newline="") as handle:
            writer = csv.writer(handle)
            writer.writerow(["sequences"])
            for position in self.positions:
                writer.writerow([self.reference[:position - 1] + "<mask>" + self.reference[position:]])

    def scores(self, batches):
        """Consume input_ids[B,S] and token_logits[S,B,128], returning scores by accession."""
        logits_by_position = {}
        for batch in batches:
            input_ids = batch["input_ids"]
            logits = batch["token_logits"]
            if len(logits) != 1024 or len(logits[0]) != len(input_ids) or not len(input_ids):
                raise ValueError("Expected sequence-first BioNeMo logits")
            for row_index, ids_row in enumerate(input_ids):
                ids = tuple(map(index, ids_row))
                if len(ids) != len(logits) or ids.count(MASK) != 1:
                    raise ValueError("Expected exactly one mask in a padded BioNeMo input row")
                position = ids.index(MASK)
                expected = self.unmasked_ids[:position] + (MASK,) + self.unmasked_ids[position + 1:]
                if (position not in self.positions or ids[:len(expected)] != expected
                        or any(token != PAD for token in ids[len(expected):])):
                    raise ValueError("Input tokens do not match the masked assay reference")
                if position in logits_by_position:
                    raise ValueError(f"Duplicate masked row for site {position}")
                site_logits = logits[position][row_index]
                if len(site_logits) != 128:
                    raise ValueError("Expected BioNeMo's 128-channel padded vocabulary")
                real_logits = tuple(map(float, site_logits[:len(VOCAB)]))
                if not all(map(math.isfinite, real_logits)):
                    raise ValueError("Nonfinite logit in the tokenizer vocabulary")
                logits_by_position[position] = real_logits
        if set(logits_by_position) != set(self.positions):
            raise ValueError("Missing masked rows for the selected avGFP sites")

        scores = {}
        for row in self.measurements:
            logits = logits_by_position[row.position]
            # Both log probabilities use the same denominator, which cancels.
            scores[row.accession] = logits[TOKEN_ID[row.alternate]] - logits[TOKEN_ID[row.reference]]
        return scores
