#!/usr/bin/env python3
"""Can a checker tell a right history from one with crossed links? Needs only Python, and no Galaxy.

two-runs.json was captured from a real Galaxy: two histories, each with a sample sheet of three samples and a run of
one workflow, and a notebook about the first. The functions below are what a guide's checker would do.
"""

import copy
import json
import os
import sys
import unittest
import urllib.error
import urllib.request
import urllib.response
from email.message import Message
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryFile
from unittest.mock import patch

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parents[1] / "scripts/galaxy"))
from capture import directives, find, made_by, shown, value  # noqa: E402
from orbit_loopback import loopback_opener  # noqa: E402

SAVED = json.loads((HERE / "two-runs.json").read_text())


def conditions(state, history):
    """{sample: condition} for the files that the workflow really read, by way of its jobs."""
    run = next(i for i in state["invocations"].values() if i["history"] == history["id"])
    sheet = find(state, next(x for x in run["inputs"] if x["label"] == "Samples"))
    column = [c["name"] for c in sheet["columns"]].index("condition")
    sample = {e["dataset"]: e["path"][0] for e in sheet["elements"]}
    read = [state["jobs"][job]["inputs"]["input"]["id"] for step in run["steps"] for job in step["jobs"]]
    return {sample[x]: sheet["rows"][sample[x]][column] for x in read}


def report_is_about(state, invocation_id):
    """Does the report show the results of its own run?"""
    run = state["invocations"][invocation_id]
    results = [x for x in run["report"]["shows"] if "output" in x["arguments"]]
    return bool(results) and all(shown(state, x) == find(state, run["outputs"][x["arguments"]["output"]]) for x in results)


class Captured(unittest.TestCase):
    def setUp(self):
        self.state = copy.deepcopy(SAVED)
        self.first, self.second = self.state["histories"]

    def test_conditions_reach_the_jobs(self):
        for history in (self.first, self.second):
            self.assertEqual(conditions(self.state, history), {"wt_1": "wt", "wt_2": "wt", "chd1_1": "chd1"})

    def test_swapped_condition(self):
        rows = self.first["collections"][0]["rows"]
        rows["wt_1"], rows["chd1_1"] = rows["chd1_1"], rows["wt_1"]
        self.assertEqual(conditions(self.state, self.first)["wt_1"], "chd1")

    def test_settings_of_each_run(self):
        marks = [run["parameters"]["Mark"] for run in self.state["invocations"].values()]
        self.assertEqual(marks, ["luminal", "basal"])
        for run, mark in zip(self.state["invocations"].values(), marks):
            self.assertEqual({self.state["jobs"][j]["parameters"]["exp"] for s in run["steps"] for j in s["jobs"]}, {mark})

    def test_results_belong_to_their_run(self):
        first, second = self.state["invocations"]
        output = self.state["invocations"][second]["outputs"]["marked"]
        self.assertEqual(made_by(self.state, output), second)
        self.assertNotEqual(made_by(self.state, output), first)
        self.assertIsNone(made_by(self.state, self.state["invocations"][first]["inputs"][0]))

    def test_report_that_shows_the_first_run(self):
        first, second = self.state["invocations"]
        self.assertTrue(report_is_about(self.state, second))
        for reference in self.state["invocations"][second]["report"]["shows"]:
            reference["arguments"]["invocation_id"] = first
        self.assertFalse(report_is_about(self.state, second))

    def test_notebook(self):
        names = [shown(self.state, x)["name"] for x in self.state["pages"][0]["shows"]]
        self.assertEqual(names, ["wt_1", "Add column on collection 4", "chd1_1"])
        self.state["pages"][0]["shows"][0]["arguments"]["history_dataset_id"] = "0" * 16
        self.assertIsNone(shown(self.state, self.state["pages"][0]["shows"][0]))

    def test_workflow_keeps_its_connections(self):
        workflow = next(iter(self.state["workflows"].values()))
        self.assertEqual({name: x["id"] for name, x in workflow["steps"][2]["connections"].items()}, {"input": 0, "exp": 1})
        self.assertEqual(workflow["steps"][2]["outputs"], [{"name": "out_file1", "label": "marked"}])

    def test_nothing_private(self):
        text = (HERE / "two-runs.json").read_text()
        for word in ("@", "/home/", "api_key", "username"):
            self.assertNotIn(word, text)


class Reading(unittest.TestCase):
    def test_same_id_of_another_kind(self):
        state = {"histories": [{"datasets": [{"id": "a", "name": "file"}], "collections": [{"id": "a", "name": "list"}]}]}
        self.assertEqual(find(state, {"src": "hdca", "id": "a"})["name"], "list")
        self.assertIsNone(find(state, None))

    def test_directives(self):
        text = '```galaxy\nhistory_dataset_as_image(history_dataset_id=ab12, title="A (b), c")\n```\nText with name(x=1).\n${galaxy history_dataset_name(input=\'Counts\', invocation_id=c)}'
        self.assertEqual(directives(text), [
            {"directive": "history_dataset_as_image", "arguments": {"history_dataset_id": "ab12", "title": "A (b), c"}},
            {"directive": "history_dataset_name", "arguments": {"input": "Counts", "invocation_id": "c"}}])
        self.assertEqual(directives(None), [])

    def test_values_in_values(self):
        self.assertEqual(value('{"cond": "{\\"mode\\": \\"a\\", \\"__current_case__\\": 1}", "n": "\\"7\\""}'), {"cond": {"mode": "a"}, "n": "7"})
        self.assertEqual(value('{"values": [{"id": 110, "src": "hdca"}]}'), {"values": [{"src": "hdca"}]})
        self.assertEqual(value("{not json"), "{not json")


class OrbitTransport(unittest.TestCase):
    def setUp(self):
        self.file = self.enterContext(TemporaryFile())
        found = os.fstat(self.file.fileno())
        self.url = "http://127.0.0.1:18263"
        self.binding = {"origin": self.url, "device": str(found.st_dev),
                        "inode": str(found.st_ino), "changedNs": str(found.st_ctime_ns)}
        self.requests = []
        self.status = 200

        def reply(_, request):
            self.requests.append((request.full_url, request.get_header("X-api-key")))
            headers = Message()
            if self.status == 302:
                headers["Location"] = "http://other.invalid/sink"
            response = urllib.response.addinfourl(BytesIO(b"{}"), headers, request.full_url, self.status)
            response.msg = "stub"
            return response

        self.enterContext(patch.dict(os.environ, {"http_proxy": "http://proxy.invalid", "no_proxy": ""}))
        self.enterContext(patch.object(urllib.request.HTTPHandler, "http_open", reply))
        self.enterContext(patch.object(urllib.request.HTTPSHandler, "https_open", reply))
        self.enterContext(patch.object(urllib.request, "_opener", loopback_opener(self.binding, self.file.fileno())))

    def request(self, url):
        # The airway checker also uses urlopen directly to stream its large input.
        return urllib.request.urlopen(urllib.request.Request(url, headers={"x-api-key": "synthetic-key"}))

    def test_direct_urllib_request_and_redirect(self):
        dataset = f"{self.url}/api/datasets/stub/display"
        with self.request(dataset) as output:
            self.assertEqual(output.read(), b"{}")
        self.status = 302
        with self.assertRaises(urllib.error.HTTPError) as rejected:
            self.request(dataset)
        rejected.exception.close()
        self.assertEqual(rejected.exception.code, 302)
        self.assertEqual(self.requests, [(dataset, "synthetic-key"), (dataset, "synthetic-key")])

    def test_foreign_host_port_and_scheme_never_reach_transport(self):
        for url in ("http://other.invalid", "http://127.0.0.1:18264", "https://127.0.0.1:18263"):
            with self.subTest(url=url), self.assertRaises(urllib.error.URLError):
                self.request(url)
        self.assertEqual(self.requests, [])

    def test_changed_inode_contents_are_rejected_before_transport(self):
        self.file.write(b"{}")
        self.file.flush()
        with self.assertRaisesRegex(urllib.error.URLError, "file changed"):
            self.request(f"{self.url}/api/histories")
        self.assertEqual(self.requests, [])


if __name__ == "__main__":
    unittest.main()
