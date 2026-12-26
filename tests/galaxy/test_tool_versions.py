#!/usr/bin/env python3
"""Do both of our tool checks find an older version on a Galaxy that has several? Needs Node and Python, no Galaxy."""

import json
import subprocess
import sys
import threading
import types
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts/galaxy"))
sys.modules.setdefault("yaml", types.ModuleType("yaml"))  # only installing tools needs it
import server  # noqa: E402

SHED = "toolshed.g2.bx.psu.edu/repos/iuc/multiqc/multiqc"
INSTALLED = {SHED: ["1.24.1+galaxy0", "1.35+galaxy8"], "sort1": ["1.2.0"]}
ASKED = [(SHED, "1.24.1+galaxy0"), (SHED, "1.35+galaxy8"), (SHED, "1.35+galaxy9"), ("sort1", "1.2.0"),
         ("sort1", "1.1.0"), ("wc_gnu", "1.0.0")]


class Galaxy(BaseHTTPRequestHandler):
    """Like the real one, it answers with its newest version when it lacks the one asked for."""

    def do_GET(self):
        url = urlsplit(self.path)
        versions = INSTALLED.get(unquote(url.path.removeprefix("/api/tools/")))
        wanted = parse_qs(url.query).get("tool_version", [None])[0]
        self.send_response(200 if versions else 404)
        self.end_headers()
        if versions:
            self.wfile.write(json.dumps({"version": wanted if wanted in versions else versions[-1]}).encode())

    def log_message(self, *args):
        pass


class ToolVersions(unittest.TestCase):
    def setUp(self):
        self.galaxy = HTTPServer(("127.0.0.1", 0), Galaxy)
        self.addCleanup(self.galaxy.server_close)
        self.addCleanup(self.galaxy.shutdown)
        threading.Thread(target=self.galaxy.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.galaxy.server_port}"

    def test_both_checks_agree(self):
        server.URL = self.url
        present = [server.tool_present({"id": i, "version": v}, "key") for i, v in ASKED]
        script = """import { missingTools } from './scripts/lib/online.mjs';
const [url, asked] = JSON.parse(process.argv[1]);
const get = async (address) => { const a = await fetch(address); return { ok: a.ok, json: a.ok && (await a.json()) }; };
const found = asked.map(([id, version]) => missingTools(url, [{ id, version, name: id }], get));
console.log(JSON.stringify((await Promise.all(found)).map((missing) => !missing.length)));"""
        done = subprocess.run(["node", "--input-type=module", "-e", script, json.dumps([self.url, ASKED])],
                              cwd=REPO, check=True, capture_output=True, text=True)
        self.assertEqual(present, [True, True, False, True, False, False])
        self.assertEqual(json.loads(done.stdout), present)


if __name__ == "__main__":
    unittest.main()
