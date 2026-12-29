"""Offline fixtures for the launch guard and the saved Evo2 result."""

import copy
import io
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from urllib.request import ProxyHandler

import yaml

from replay import (
    ARCHIVE_ATTESTATION, EXPLORATION, GALAXY_COMMIT, SPLIT_ATTESTATION, WORKFLOW_SHA,
    Evo2Replay, InvocationGate, LoopbackGalaxy, NoRedirect, capture_receipt, check_workflow,
    qualify_saved, record_run, save_pending,
)

ORIGIN = "http://127.0.0.1:18264"
WORKFLOW, HISTORY, DATASET = "a11", "b22", "c33"
TARGET = f"{ORIGIN}/api/workflows/{WORKFLOW}/invocations"


def browser_payload():
    # WorkflowRunFormSimple.onExecute and FormData.createValue in Galaxy fe84c387a65.
    return {
        "history_id": HISTORY,
        "inputs_by": "step_index",
        "inputs": {"0": {"batch": False, "product": False,
                         "values": [{"src": "hda", "id": DATASET, "map_over_type": None}]}, "1": "2", "2": "1"},
        "version": 0,
        "replacement_dict": {},
        "on_complete": None,
        "batch": True,
        "use_cached_job": False,
        "require_exact_tool_versions": False,
    }


class RouteFixture:
    def __init__(self, body, url=TARGET, method="POST", response_status=200):
        self.response_status = response_status
        self.synthetic_status = None
        self.request = SimpleNamespace(url=url, method=method, post_data=json.dumps(body))
        self.aborted = self.continued = self.fulfilled = False
        self.forwarded = None

    def abort(self):
        self.aborted = True

    def continue_(self):
        self.continued = True

    def fetch(self, **kwargs):
        self.forwarded = kwargs
        return SimpleNamespace(status=self.response_status)

    def fulfill(self, *, response=None, status=None):
        self.fulfilled = response is not None
        self.synthetic_status = status


def armed_gate(launch_lock=None):
    gate = InvocationGate(ORIGIN, launch_lock)
    gate.phase = "import"
    gate.arm(WORKFLOW, HISTORY, DATASET)
    return gate


class ReplayFixtures(unittest.TestCase):
    def test_one_exact_forward_then_duplicate_blocked(self):
        gate = armed_gate()
        route = RouteFixture(browser_payload())
        gate.handle(route)
        self.assertTrue(route.fulfilled)
        payload = json.loads(route.forwarded["post_data"])
        self.assertEqual(payload["inputs"], browser_payload()["inputs"])
        self.assertIs(payload["require_exact_tool_versions"], True)
        self.assertIs(payload["use_cached_job"], False)
        self.assertEqual(route.forwarded["max_redirects"], 0)
        self.assertEqual(route.forwarded["max_retries"], 0)
        duplicate = RouteFixture(browser_payload())
        gate.handle(duplicate)
        self.assertTrue(duplicate.aborted)
        self.assertIsNone(duplicate.forwarded)

    def test_wrong_caps_never_forward_even_with_valid_input(self):
        for key, value in (("1", "100"), ("2", "2"), ("1", True), ("1", [2, 100]), ("2", "1.0")):
            with self.subTest(key=key, value=value):
                body = browser_payload()
                body["inputs"][key] = value
                self.assert_blocked(armed_gate(), RouteFixture(body))

    def test_wrong_history_revision_and_overrides_never_forward(self):
        for changes in (
            {"history_id": "bad"}, {"version": 1}, {"new_history_name": "extra"},
            {"parameters": {"5": {"max_steps": 100}}}, {"replacement_dict": {"steps": "100"}},
            {"on_complete": [{"export_to_file_source": {}}]},
        ):
            with self.subTest(changes=changes):
                self.assert_blocked(armed_gate(), RouteFixture({**browser_payload(), **changes}))

    def test_wrong_dataset_and_batch_selection_never_forward(self):
        for choice in (
            {"values": [{"id": "bad", "src": "hda"}]},
            {"values": [{"id": DATASET, "src": "hdca"}]},
            {"values": [{"id": DATASET, "src": "hda", "map_over_type": "list"}]},
            {"values": [{"id": DATASET, "src": "hda"}, {"id": "bad", "src": "hda"}]},
            {"batch": True, "values": [{"id": DATASET, "src": "hda"}]},
        ):
            with self.subTest(choice=choice):
                body = browser_payload()
                body["inputs"]["0"] = choice
                self.assert_blocked(armed_gate(), RouteFixture(body))

    def test_direct_tools_wrong_workflow_and_foreign_origin_blocked(self):
        for url in (f"{ORIGIN}/api/tools", f"{ORIGIN}/api/tool_requests",
                    f"{ORIGIN}/api/workflows/dead/invocations", f"{TARGET}?workflow_version=1",
                    "http://127.0.0.1:8262/api/workflows/a11/invocations"):
            with self.subTest(url=url):
                self.assert_blocked(armed_gate(), RouteFixture(browser_payload(), url=url))
        self.assert_blocked(InvocationGate(ORIGIN), RouteFixture(browser_payload()))

    def test_redirect_is_never_returned_to_the_browser(self):
        gate = armed_gate()
        redirect = RouteFixture(browser_payload(), response_status=307)
        gate.handle(redirect)
        self.assertFalse(redirect.fulfilled)
        self.assertEqual(redirect.synthetic_status, 502)
        self.assertIn("redirected", gate.rejected)
        duplicate = RouteFixture(browser_payload())
        gate.handle(duplicate)
        self.assertTrue(duplicate.aborted)
        self.assertIsNone(duplicate.forwarded)

    def test_phase_allows_only_the_required_setup_verbs(self):
        for phase, method, path in (
            ("login", "POST", "/user/login"),
            ("history", "GET", "/history/create_new_current"),
            ("history", "PUT", "/api/histories/b22"),
            ("upload", "POST", "/api/tools/fetch"),
            ("upload", "POST", "/api/upload/resumable_upload"),
            ("upload", "PATCH", "/api/upload/resumable_upload/001"),
            ("import", "POST", "/api/workflows"),
        ):
            with self.subTest(phase=phase, path=path):
                gate = InvocationGate(ORIGIN)
                gate.phase = phase
                allowed = RouteFixture({}, url=f"{ORIGIN}{path}", method=method)
                gate.handle(allowed)
                self.assertTrue(allowed.continued)
                wrong_verb = RouteFixture({}, url=f"{ORIGIN}{path}", method="DELETE")
                self.assert_blocked(gate, wrong_verb)

    def test_api_reads_use_the_same_no_proxy_no_redirect_opener(self):
        with patch("replay.urllib.request.build_opener") as build:
            galaxy = LoopbackGalaxy(ORIGIN, "fixture-only")
            proxy, redirect = build.call_args.args
            self.assertIsInstance(proxy, ProxyHandler)
            self.assertEqual(proxy.proxies, {})
            self.assertIsInstance(redirect, NoRedirect)
            self.assertIsNone(redirect.redirect_request(None, None, 302, "", {}, "http://192.0.2.3/"))
            build.return_value.open.return_value = io.BytesIO(b"reference")
            self.assertEqual(galaxy.read("datasets/c33/display", to_ext="fasta"), b"reference")
            request = build.return_value.open.call_args.args[0]
            self.assertEqual(request.full_url, f"{ORIGIN}/api/datasets/c33/display?to_ext=fasta")
            self.assertEqual(request.get_method(), "GET")
            self.assertEqual(request.get_header("X-api-key"), "fixture-only")

    def test_private_brev_record_uses_local_server_and_pinned_source(self):
        def write_fixture(folder, slug, facts, *args, **kwargs):
            record = {"galaxy": {**facts, "server": "local"}, "summary": "Example record."}
            (folder / "run.yml").write_text(yaml.safe_dump(record))

        with tempfile.TemporaryDirectory() as scratch, patch("replay.write_run", side_effect=write_fixture):
            folder = Path(scratch)
            record_run(folder, "7683415", [], None)
            raw = (folder / "run.yml").read_text()
            record = yaml.safe_load(raw)
        self.assertEqual(record["galaxy"]["server"], "local")
        self.assertEqual(record["galaxy"]["commit"], GALAXY_COMMIT)
        self.assertEqual(record["summary"], "Isolated AWS Brev Galaxy. Example record.")
        self.assertNotIn(ORIGIN, raw)

    def test_persistent_guard_blocks_a_second_process_and_keeps_private_mode(self):
        with tempfile.TemporaryDirectory() as scratch:
            lock = Path(scratch) / "launch.json"
            first, second = armed_gate(lock), armed_gate(lock)
            route = RouteFixture(browser_payload())
            first.handle(route)
            self.assertTrue(route.fulfilled)
            self.assertEqual(lock.stat().st_mode & 0o777, 0o600)
            self.assert_blocked(second, RouteFixture(browser_payload()))
            with self.assertRaisesRegex(AssertionError, "already has a guarded launch"):
                armed_gate(lock)

    def test_missing_history_control_uses_guarded_recovery(self):
        replay = object.__new__(Evo2Replay)
        replay.page = MagicMock()
        replay.note = MagicMock()
        replay.page.locator.return_value.first.is_visible.return_value = True
        label = replay.page.get_by_text.return_value.first
        label.is_visible.return_value = False
        replay.same_history("Send results to a new history")
        label.click.assert_not_called()
        replay.note.assert_called_once()

    def test_visible_history_control_is_switched_off(self):
        replay = object.__new__(Evo2Replay)
        replay.page = MagicMock()
        replay.page.locator.return_value.first.is_visible.return_value = True
        label = replay.page.get_by_text.return_value.first
        label.is_visible.return_value = True
        ancestor = label.locator.return_value
        ancestor.count.return_value = 1
        ancestor.get_attribute.return_value = "send-to-new-history"
        checkbox = replay.page.locator.return_value
        checkbox.count.return_value = 1
        checkbox.is_checked.side_effect = [True, False]
        replay.same_history("Send results to a new history")
        label.click.assert_called_once()

    def test_workflow_graph_requires_corrected_probe_and_restore_output(self):
        state = load_fixture("relay-format.json")["state"]
        workflow = next(iter(state["workflows"].values()))
        check_workflow(workflow)
        for key, value in (("version", "2.7.1+galaxy1"), ("outputs", []), ("connections", {})):
            with self.subTest(plant=key):
                wrong = copy.deepcopy(workflow)
                wrong["steps"][-1][key] = value
                with self.assertRaisesRegex(AssertionError, "workflow graph"):
                    check_workflow(wrong)

    def test_saved_receipt_binds_exact_observed_output_and_split_attestation(self):
        body = load_fixture("relay-format.json")
        _, receipt, raw_restore, indexed = capture_receipt(body["state"], body["splits"])
        self.assertEqual(raw_restore, (EXPLORATION / "restore.json").read_bytes())
        self.assertEqual(indexed, load_fixture("split-attestation.json"))
        self.assertEqual(receipt["restore_hda"], load_fixture("lineage.json")["restore_hda"])
        self.assertEqual(receipt["restore_claimed_sha256"], load_fixture("archive-attestation.json")["sha256"])
        self.assertNotIn("verified_trained_sha256", receipt)
        jobs = {job["tool"]: job for job in body["state"]["jobs"].values()}
        jobs["evo2_probe"]["inputs"]["checkpoint"] = jobs["evo2_convert"]["outputs"]["checkpoint"]
        with self.assertRaisesRegex(AssertionError, "pinned Galaxy edges"):
            capture_receipt(body["state"], body["splits"])

    def test_qualification_refuses_wrong_archive_before_grading(self):
        with tempfile.TemporaryDirectory() as scratch:
            folder = Path(scratch)
            stage_pending(folder)
            archive = load_fixture("archive-attestation.json")
            archive["sha256"] = "0" * 64
            external = folder / "operator-archive.json"
            external.write_text(json.dumps(archive))
            with patch("replay.subprocess.run") as grade:
                with self.assertRaisesRegex(AssertionError, "Independent archive attestation"):
                    qualify_saved(folder, external, Path("checker"))
                grade.assert_not_called()
            self.assertFalse((folder / ARCHIVE_ATTESTATION).exists())
            self.assertEqual(yaml.safe_load((folder / "run.yml").read_text())["result"], "blocked")

    def test_qualification_keeps_the_exact_attestation_and_only_then_advances_run(self):
        with tempfile.TemporaryDirectory() as scratch:
            folder = Path(scratch)
            stage_pending(folder)
            archive = load_fixture("archive-attestation.json")
            external = folder / "operator-archive.json"
            external.write_text(json.dumps(archive))

            def offline_grade(*args, **kwargs):
                target = Path(kwargs["env"]["CHECKS_JSON"])
                target.write_text('[{"check":"fixture grade","passed":true}]')
                return SimpleNamespace(returncode=0)

            with patch("replay.subprocess.run", side_effect=offline_grade):
                qualify_saved(folder, external, Path("checker"))
            self.assertEqual(json.loads((folder / ARCHIVE_ATTESTATION).read_text()), archive)
            self.assertEqual(json.loads((folder / "replay-receipt.json").read_text())["verified_trained_sha256"], archive["sha256"])
            self.assertEqual(yaml.safe_load((folder / "run.yml").read_text())["result"], "pass")

    def assert_blocked(self, gate, route):
        gate.handle(route)
        self.assertTrue(route.aborted)
        self.assertFalse(route.continued)
        self.assertIsNone(route.forwarded)
        self.assertFalse(gate.forwarded)


def load_fixture(name):
    return json.loads((EXPLORATION / name).read_text())


def stage_pending(folder):
    fixture = load_fixture("relay-format.json")
    body, receipt, raw_restore, indexed = capture_receipt(fixture["state"], fixture["splits"])
    receipt["workflow_file_sha256"] = WORKFLOW_SHA
    save_pending(folder, body, receipt, raw_restore, indexed, {})
    (folder / "run.yml").write_text("guide: evo2-finetuning\nkind: replay\nresult: blocked\ndepartures: []\n")


if __name__ == "__main__":
    unittest.main()
