"""Check the fixed avGFP adapter with fabricated logits and frozen assay files."""
import csv
import sys
import tempfile
import unittest
from pathlib import Path

from esm2_avgfp import TOKEN_ID, SmokeAdapter


def fabricated_batch(adapter, positions):
    inputs = []
    unused = [0.0] * 128
    logits = [[unused for _ in positions] for _ in range(1024)]
    for row, position in enumerate(positions):
        residues = [TOKEN_ID[residue] for residue in adapter.reference]
        residues[position - 1] = 32
        inputs.append([0, *residues, 2] + [1] * (1024 - len(residues) - 2))
        logits[position][row] = [position * token for token in range(33)] + [float("nan")] * 95
    return {"input_ids": inputs, "token_logits": logits}


class SmokeTests(unittest.TestCase):
    def test_csv_has_single_mask_at_each_frozen_training_site(self):
        self.assertEqual(self.adapter.positions, (2, 4))
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "smoke.csv"
            self.adapter.write_inputs(path)
            with path.open() as file:
                rows = list(csv.DictReader(file))
        self.assertEqual(len(rows), 2)
        for row, position in zip(rows, self.adapter.positions, strict=True):
            sequence = row["sequences"]
            self.assertEqual(sequence.count("<mask>"), 1)
            self.assertEqual(sequence.index("<mask>"), position - 1)
            self.assertEqual(sequence.replace("<mask>", self.adapter.reference[position - 1]),
                             self.adapter.reference)

    def test_shuffled_rows_and_shards_score_the_same_measured_accessions(self):
        self.assertEqual(len(self.adapter.measurements), 11)
        self.assertTrue(all(row.split == "train" for row in self.adapter.measurements))
        expected = {
            row.accession: row.position * (TOKEN_ID[row.alternate] - TOKEN_ID[row.reference])
            for row in self.adapter.measurements
        }
        reverse = self.adapter.positions[::-1]
        self.assertEqual(self.adapter.scores([fabricated_batch(self.adapter, reverse)]), expected)
        self.assertEqual(self.adapter.scores(fabricated_batch(self.adapter, (site,)) for site in reverse), expected)

    def test_rejects_missing_duplicate_and_invalid_input_tokens(self):
        first = fabricated_batch(self.adapter, self.adapter.positions[:1])
        with self.assertRaisesRegex(ValueError, "Missing masked rows"):
            self.adapter.scores([first])
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            self.adapter.scores([first, first])
        first["input_ids"][0][0] = 1
        with self.assertRaisesRegex(ValueError, "do not match"):
            self.adapter.scores([first])
        first["input_ids"][0][0] = 32
        with self.assertRaisesRegex(ValueError, "exactly one mask"):
            self.adapter.scores([first])

    def test_single_site_rejects_nonfinite_vocab_and_wrong_axes(self):
        adapter = self.single_site
        site, = adapter.positions
        one = fabricated_batch(adapter, (site,))
        self.assertEqual(len(adapter.scores([one])), len(adapter.measurements))
        logits = one["token_logits"]
        logits[site][0][5] = float("nan")
        with self.assertRaisesRegex(ValueError, "Nonfinite"):
            adapter.scores([one])
        one["token_logits"] = [[token[0] for token in logits]]
        with self.assertRaisesRegex(ValueError, "sequence-first"):
            adapter.scores([one])


if __name__ == "__main__":
    metadata, scores = sys.argv[1:]
    SmokeTests.adapter = SmokeAdapter(metadata, scores)
    SmokeTests.single_site = SmokeAdapter(metadata, scores, site_count=1)
    unittest.main(argv=sys.argv[:1])
