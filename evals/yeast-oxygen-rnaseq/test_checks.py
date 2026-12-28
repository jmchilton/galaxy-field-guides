"""Test this guide's checker with copies of the saved exploratory history."""

import copy
import json
import unittest
from pathlib import Path

from checks import SPEC
import pe_tests


class TestHistory(pe_tests.PairedChecks):
    spec = SPEC

    def extract(self, gene):
        return next(job for job in self.data["jobs"].values()
                    if job["tool"] == "Filter1" and gene in job["parameters"]["cond"])

    def test_filtered_instead_of_full(self):
        self.extract("YDR044W")["inputs"]["input"] = self.run["outputs"]["Significantly differentially expressed genes"]
        self.fails("YDR044W filter used the full results of this run")

    def test_swapped_extracts(self):
        first, second = self.extract("YJR047C"), self.extract("YDR044W")
        first["outputs"], second["outputs"] = second["outputs"], first["outputs"]
        self.fails("YJR047C extract preserves the header and one complete row")

    def test_newer_filter_failed(self):
        failed = copy.deepcopy(self.extract("YDR044W"))
        failed.update(created="2099-01-01", state="error", outputs={})
        self.data["jobs"]["retry"] = failed
        self.fails("YDR044W extract preserves the header and one complete row")

    def test_extra_row(self):
        result = pe_tests.find(self.data, self.extract("YJR047C")["outputs"]["out_file1"])
        result["table"]["lines"] += 1
        self.fails("YJR047C extract preserves the header and one complete row")

    def test_altered_p_value(self):
        result = pe_tests.find(self.data, self.extract("YDR044W")["outputs"]["out_file1"])
        result["table"]["rows"][0][6] = "NA"
        self.fails("YDR044W extract preserves the header and one complete row")

    def test_missing_build(self):
        # A real partial success. DESeq2 completed but 18 coverage jobs failed.
        self.data = json.loads((Path(__file__).parent / "wrong_states/missing-build.json").read_text())
        self.fails("Newest invocation finished")


if __name__ == "__main__":
    unittest.main()
