"""Test this guide's checker with copies of the saved exploratory history."""

import unittest

from checks import SPEC
import pe_tests


class TestHistory(pe_tests.PairedChecks):
    spec = SPEC

    def test_swap_counts_preserving_mean(self):
        table = pe_tests.find(self.data, self.run["outputs"][pe_tests.NORMALIZED])["table"]
        row = table["rows"][0]
        row[1], row[2] = row[2], row[1]
        self.fails("MtnA normalized counts agree by accession")


if __name__ == "__main__":
    unittest.main()
