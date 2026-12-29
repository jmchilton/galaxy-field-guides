"""Offline fixtures for the launch guard and the saved Evo2 result."""

import copy
import io
import json
import re
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from urllib.request import ProxyHandler
from xml.etree import ElementTree

import yaml

from replay import (
    ARCHIVE_ATTESTATION, EXPLORATION, GALAXY_COMMIT, GALAXY_VERSION, OUTPUTS, REFERENCE,
    SPLIT_ATTESTATION, WORKFLOW_NAME, WORKFLOW_SHA,
    Evo2Replay, InvocationGate, LoopbackGalaxy, NoRedirect, capture_receipt, check_workflow,
    qualify_saved, reconcile_saved, record_run, save_pending, save_submission,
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

    def test_upload_uses_only_the_visible_pinned_start_control_in_each_galaxy_view(self):
        fixtures = (
            ("start-upload", "Start uploading to Galaxy", "Start"),
            ("upload-method-inline-start", "Start upload", "Start upload"),
        )
        for wanted, tooltip, guide_label in fixtures:
            with self.subTest(control=wanted, guide_label=guide_label):
                other = next(button for button, _, _ in fixtures if button != wanted)
                dom = ElementTree.fromstring(
                    f'<main><button data-test-id="{other}" hidden="hidden">Start</button>'
                    f'<button data-test-id="{wanted}" title="{tooltip}">Start</button>'
                    '<button id="unrelated">Start</button></main>'
                )
                clicked = []

                def locate(selector):
                    choices = re.findall(r'\[data-test-id="([^"]+)"\]:visible', selector)
                    self.assertCountEqual(choices, [entry[0] for entry in fixtures])
                    matches = [button for button in dom.findall("button")
                               if button.get("data-test-id") in choices and "hidden" not in button.attrib]
                    self.assertEqual(len(matches), 1)
                    return SimpleNamespace(click=lambda: clicked.append(matches[0].get("data-test-id")))

                replay = object.__new__(Evo2Replay)
                replay.steps = {"s1.7": {"labels": [guide_label]}}
                replay._now, replay._used, replay._aside = "s1.7", set(), False
                replay.page = SimpleNamespace(locator=locate)
                replay.start_upload()
                self.assertEqual(clicked, [wanted])
                self.assertEqual(replay._used, {guide_label})
                self.assertEqual(replay.upload_diagnostic,
                                 "Start was activated, but the replay did not confirm a successful upload item.")

    def test_upload_start_failure_keeps_only_a_fixed_diagnostic(self):
        control = MagicMock()
        control.click.side_effect = RuntimeError("synthetic raw selector or page contents")
        replay = object.__new__(Evo2Replay)
        replay.steps = {"s1.7": {"labels": ["Start"]}}
        replay._now, replay._used, replay._aside = "s1.7", set(), False
        replay.page = MagicMock()
        replay.page.locator.return_value = control
        with self.assertRaises(RuntimeError):
            replay.start_upload()
        self.assertEqual(replay.upload_diagnostic, "Activation of the pinned upload Start control was not confirmed.")

    def test_upload_format_is_bound_to_the_verified_history_item_number(self):
        replay = object.__new__(Evo2Replay)
        replay.steps = {"s1.7": {"labels": ["Start", "format"]}}
        replay._now, replay._used, replay._aside = "s1.7", set(), False
        replay.dataset = {"hid": 5}
        item = MagicMock()
        item.get_attribute.return_value = "5"
        datatype = MagicMock()
        datatype.is_visible.return_value = False
        title = MagicMock()
        item.locator.side_effect = {".details.not-loading .datatype": datatype, ".content-title": title}.__getitem__
        replay.confirm_reference_item(item)
        self.assertEqual(replay._used, {"format"})
        title.click.assert_called_once_with(timeout=15_000)
        self.assertEqual([call.args[0] for call in datatype.get_by_text.call_args_list], ["format", "fasta"])
        item.get_attribute.return_value = "6"
        with self.assertRaisesRegex(AssertionError, "item number differs"):
            replay.confirm_reference_item(item)

    def test_history_invocations_uses_the_exact_acknowledgement_and_input_item(self):
        replay = object.__new__(Evo2Replay)
        replay.steps = {"s2.8": {"labels": ["Run Workflow", "History Options", "Show Invocations", "Inputs"]}}
        replay._now, replay._used, replay._aside = "s2.8", {"Run Workflow"}, False
        replay.page = MagicMock()
        replay.gate = SimpleNamespace(origin=ORIGIN)
        replay.history_id, replay.invocation_id = HISTORY, "abc123"
        replay.dataset = {"hid": 5}
        menu, links, rows, input_table = (MagicMock() for _ in range(4))
        replay.page.locator.side_effect = {
            '[data-description="history options"]': menu,
            ".history-options-button-menu": links,
            '.grid-invocation [data-description="grid item"]': rows,
            '[data-description="input table"] [data-label="Genome FASTA"]': input_table,
        }.__getitem__
        rows.count.return_value = 1

        replay.confirm_invocation()
        self.assertEqual(replay._used, replay.labels("s2.8"))
        menu.get_by_role.assert_called_once_with("button", name="History Options", exact=True)
        links.get_by_role.assert_called_once_with("link", name="Show Invocations", exact=True)
        rows.get_by_role.assert_called_once_with("button", name=WORKFLOW_NAME, exact=True)
        replay.page.get_by_role.assert_called_once_with("link", name="Inputs", exact=True)
        self.assertEqual([call.args[0] for call in replay.page.wait_for_url.call_args_list], [
            f"{ORIGIN}/histories/{HISTORY}/invocations",
            f"{ORIGIN}/workflows/invocations/abc123",
            f"{ORIGIN}/workflows/invocations/abc123/inputs",
        ])
        input_table.locator.assert_called_once_with('.content-item[data-hid="5"] .content-title')
        name = input_table.locator.return_value.filter.call_args.kwargs["has_text"]
        self.assertTrue(name.fullmatch(REFERENCE))
        self.assertFalse(name.fullmatch(REFERENCE + ".gz"))
        self.assertIsNone(replay.invocation_diagnostic)

        rows.get_by_role.return_value.click.reset_mock()
        rows.count.return_value = 2
        with self.assertRaisesRegex(AssertionError, "does not display exactly one"):
            replay.confirm_invocation()
        self.assertEqual(replay.invocation_id, "abc123")
        rows.get_by_role.return_value.click.assert_not_called()

    def test_visible_training_command_caps_are_checked_before_metrics(self):
        replay = object.__new__(Evo2Replay)
        replay.preview, replay.preview_text, replay.metric = MagicMock(), MagicMock(), MagicMock()
        replay.preview_text.return_value = "python train.py --max-steps 3 --micro-batch-size 1"
        with self.assertRaisesRegex(AssertionError, "Visible training command differs"):
            replay.inspect_training()
        replay.metric.assert_not_called()
        replay.preview_text.return_value = "python train.py --max-steps 2 --micro-batch-size 1"
        replay.inspect_training()
        self.assertEqual(replay.preview.call_args.args[0], OUTPUTS[6])
        replay.metric.assert_called_once_with(OUTPUTS[5], 1)

    def test_read_only_capture_keeps_the_departure_and_the_forwarded_invocation(self):
        with tempfile.TemporaryDirectory() as scratch:
            folder = Path(scratch)
            record = folder / "run.yml"
            departure = yaml.safe_dump({"guide": "evo2-finetuning", "kind": "replay", "result": "fail",
                                        "galaxy": {"commit": GALAXY_COMMIT}, "summary": "Original display failure"})
            record.write_text(departure)
            lock = folder / "launch-lock.json"
            gate = armed_gate(lock)
            replay = SimpleNamespace(gate=gate, invocation_id="abc123")
            save_submission(folder, replay, "1400x1000")
            self.assertFalse((folder / "submission.json").exists())
            gate.handle(RouteFixture(browser_payload()))
            original_lock = lock.read_bytes()
            save_submission(folder, replay, "1400x1000")

            with patch("replay.Evidence") as evidence:
                reader = evidence.return_value
                reader.capture.state = {"galaxy_version": GALAXY_VERSION}
                reader.galaxy.get.return_value = {"is_admin": False}
                reader.one_history.return_value = HISTORY
                reader.one_workflow.return_value = WORKFLOW
                reader.capture.every.return_value = [{"id": "def456"}]
                with self.assertRaisesRegex(AssertionError, "differs from Galaxy's acknowledgement"):
                    reconcile_saved(folder, {}, lock)
                reader.completed.assert_not_called()
                self.assertFalse((folder / "reconciled").exists())

                fixture = load_fixture("relay-format.json")
                body, receipt, raw_restore, indexed = capture_receipt(fixture["state"], fixture["splits"])
                reader.capture.every.return_value = [{"id": "abc123"}]
                reader.completed.return_value = body, receipt, raw_restore, indexed, {}
                self.assertEqual(reconcile_saved(folder, {}, lock), "abc123")
                reader.completed.assert_called_once_with("abc123", HISTORY, DATASET)
                self.assertTrue((folder / "reconciled" / "restore.json").is_file())

            self.assertEqual(record.read_text(), departure)
            self.assertEqual(lock.read_bytes(), original_lock)
            self.assertEqual(json.loads((folder / "submission.json").read_text())["invocation"], "abc123")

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
