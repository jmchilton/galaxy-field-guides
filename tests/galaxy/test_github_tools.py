#!/usr/bin/env python3
"""Does install-tools --from-github find a repository whose folder has another name? Needs Git, no Galaxy."""

import json
import subprocess
import sys
import tempfile
import types
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts/galaxy"))
sys.modules.setdefault("yaml", types.SimpleNamespace(safe_load=json.loads))  # JSON is YAML, so the test needs no pyyaml
import server  # noqa: E402

FOLDERS = {
    "tools/heatmap2": {"name": "ggplot2_heatmap2", "owner": "iuc"},
    "tools/datamash": {"auto_tool_repositories": {"name_template": "{{ tool_id }}"}, "owner": "iuc"},
    "tools/heat": {"name": "heat", "owner": "iuc"},
    "tools/fastqc": {"name": "fastqc", "owner": "devteam"},
}


class FindRepository(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.checkout = Path(folder.name)
        for path, shed in FOLDERS.items():
            (self.checkout / path).mkdir(parents=True)
            (self.checkout / path / ".shed.yml").write_text(json.dumps(shed))
        git = ["git", "-c", "user.name=test", "-c", "user.email=test@example.org"]
        for command in (["init", "-q"], ["add", "."], ["commit", "-qm", "tools"]):
            subprocess.run([*git, *command], cwd=self.checkout, check=True)

    def find(self, owner, name, tool):
        return server.find_repository([self.checkout], owner, name, tool)[1]

    def test_finds(self):
        for owner, name, tool, folder in [("devteam", "fastqc", "fastqc", "tools/fastqc"), ("iuc", "ggplot2_heatmap2", "ggplot2_heatmap2", "tools/heatmap2"),
                                          ("iuc", "datamash_ops", "datamash_ops", "tools/datamash")]:
            self.assertEqual(self.find(owner, name, tool), folder)

    def test_refuses(self):
        for owner, name, tool in [("iuc", "fastqc", "fastqc"), ("iuc", "heatmap2", "heatmap2"), ("iuc", "datamash_reverse", "datamash_ops")]:
            with self.assertRaises(SystemExit):
                self.find(owner, name, tool)


if __name__ == "__main__":
    unittest.main()
