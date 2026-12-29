#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.66.1", "pyyaml>=6"]
# ///
"""Replay the corrected Evo2 route, or qualify its saved restore evidence offline."""

import argparse
import contextlib
import gzip
import hashlib
import io
import json
import math
import os
import re
import shlex
import subprocess
import sys
import tempfile
import time
import urllib.request
from importlib.metadata import version
from pathlib import Path
from urllib.parse import urlencode, urlsplit

import yaml
from playwright.sync_api import Error as BrowserError
from playwright.sync_api import TimeoutError as BrowserTimeout
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
SLUG = "evo2-finetuning"
sys.path[:0] = [str(REPO / "scripts/galaxy"), str(REPO / "evals" / SLUG)]
from browser import GalaxyPage, Replay, committed_page, write_run  # noqa: E402
from capture import Capture  # noqa: E402
from checks import BASE_REVISION, command_has  # noqa: E402
from independent_check import MAX_INDEXED_DATA_BYTES, split_counts  # noqa: E402
from state import Galaxy  # noqa: E402

EXPLORATION = REPO / "runs" / SLUG / "2026-12-29-explore-3"
GUIDE = Path("content/guides") / SLUG
WORKFLOW = REPO / GUIDE / "files/evo2-finetuning.gxwf.yml"
WORKFLOW_COMMIT = "09a9ae4bb1654f028034f11b4b506929486ab316"
WORKFLOW_SHA = "1741fb1cce719cf5db2a29a4686ddac013eb6e40b16f3f31e66546cef848964a"
WORKFLOW_RELEASE = "0.2"
EXPECTED_WORKFLOW = json.loads(Path(__file__).with_name("expected-workflow.json").read_text())
TOOLS = {step["tool"]: step["version"] for step in EXPECTED_WORKFLOW["steps"] if step["tool"]}
ARCHIVE_ATTESTATION = "archive-attestation.json"
SPLIT_ATTESTATION = "split-attestation.json"
PENDING = "Replay completed. Awaiting the independent server-side trained archive attestation."
REFERENCE = "GCF_000146045.2_R64_genomic.fna"
GZIP_SHA = "1ec41f951b35f2752d5065edeafe6972455609d4383fb36dae12519a60b27a73"
FASTA_SHA = "fe42735d3e6242f8c40b457a232940e34ef15eb4502717e54a34ed118face4c1"
FASTA_BYTES = 12_310_392
HISTORY = "Evo2 S288C reader exploration"
WORKFLOW_NAME = "Prepare FASTA and fine-tune Evo2 1B (imported from uploaded file)"
PLAYWRIGHT_VERSION = "1.66.1"
BROWSER_BUNDLE = Path("/ms-playwright")
GALAXY_VERSION = "26.2.rc1"
GALAXY_COMMIT = "fe84c387a65aa249dfb8adf522ada0bf52cb0323"
SMALL_TEXTS = (
    "Evo2 checkpoint source",
    "Evo2 preprocessing manifest on dataset *",
    "Evo2 training metrics on dataset *",
    "Evo2 resolved training command on dataset *",
    "Evo2 checkpoint reuse metrics on dataset *",
    "Evo2 checkpoint reuse command on dataset *",
    "Evo2 model-state restore evidence on dataset *",
)
OUTPUTS = (
    "Evo2 1B NeMo2 checkpoint",
    "Evo2 checkpoint source",
    "Evo2 indexed data on dataset ",
    "Evo2 preprocessing manifest on dataset ",
    "Fine-tuned Evo2 checkpoint on dataset ",
    "Evo2 training metrics on dataset ",
    "Evo2 resolved training command on dataset ",
    "Evo2 checkpoint reuse metrics on dataset ",
    "Evo2 checkpoint reuse command on dataset ",
    "Evo2 model-state restore evidence on dataset ",
)


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def plain_reference(compressed, directory):
    require(compressed.stat().st_size == 3_843_460, "Unexpected S288C gzip size")
    data = compressed.read_bytes()
    require(digest(data) == GZIP_SHA, "S288C gzip digest differs from the recorded NCBI file")
    with gzip.GzipFile(fileobj=io.BytesIO(data)) as stream:
        fasta = stream.read(FASTA_BYTES + 1)
    require(len(fasta) == FASTA_BYTES and digest(fasta) == FASTA_SHA, "Extracted FASTA differs from the pinned bytes")
    file = directory / REFERENCE
    file.write_bytes(fasta)
    return file


def check_workflow(found):
    actual = {key: found[key] for key in EXPECTED_WORKFLOW}
    require(type(actual["version"]) is int and actual == EXPECTED_WORKFLOW,
            "Imported workflow graph, tool versions, or output ports differ from the corrected release")


def check_guide(root):
    local = root / GUIDE
    workflow = local / "files/evo2-finetuning.gxwf.yml"
    require(digest(workflow.read_bytes()) == WORKFLOW_SHA, "Expected the exact 09a9ae4 workflow file")
    depends = yaml.safe_load((local / "depends.yml").read_text())
    companion = next(item for item in depends["files"] if item["path"] == "files/evo2-finetuning.gxwf.yml")
    require(companion["version"] == WORKFLOW_RELEASE and companion["sha256"] == WORKFLOW_SHA
            and {tool["id"]: tool["version"] for tool in depends["tools"]} == TOOLS,
            "Guide dependencies do not declare the corrected workflow and tool versions")
    guide_steps = yaml.safe_load((local / "steps.yml").read_text())["steps"]
    launch = next(step for step in guide_steps if step["id"] == "s2.8")["runs"]
    require(launch["settings"] == {"Training steps": 2, "Micro batch size": 1}
            and launch["inputs"] == {"Genome FASTA": REFERENCE}
            and any(step["id"] == "s4.5" for step in guide_steps),
            "Expected the corrected guide steps with the 2/1 launch and restore receipt")
    checker = root / "evals" / SLUG / "corrected_checks.py"
    require(checker.is_file(), "Expected the qualified corrected Evo2 checker beside the guide")
    return checker


def number(value, wanted):
    return (type(value) is int and value == wanted) or value == str(wanted)


def validated_payload(post_data, history_id, dataset_id):
    """Accept the pinned Galaxy simplified form with one unbatched, exact HDA."""
    payload = json.loads(post_data)
    require(isinstance(payload, dict), "Workflow request must be a JSON object")
    fields = {"history_id", "inputs", "inputs_by", "batch", "version", "require_exact_tool_versions",
              "use_cached_job", "replacement_dict", "on_complete"}
    require(set(payload) == fields, "Workflow request fields changed")
    require(payload["history_id"] == history_id and type(payload["version"]) is int and payload["version"] == 0,
            "Workflow request targets a different history or revision")
    require(payload["inputs_by"] == "step_index" and payload["batch"] is True,
            "Expected the pinned client's step-index input schema")
    require(payload["replacement_dict"] == {} and payload["on_complete"] is None,
            "Workflow overrides or completion actions are present")
    require(all(type(payload[name]) is bool for name in ("use_cached_job", "require_exact_tool_versions")),
            "Unexpected workflow switches")
    inputs = payload["inputs"]
    require(isinstance(inputs, dict) and set(inputs) == {"0", "1", "2"}, "Workflow inputs changed")
    selection = inputs["0"]
    require(isinstance(selection, dict) and set(selection) <= {"batch", "product", "values"}
            and selection.get("batch", False) is False and selection.get("product", False) is False,
            "The FASTA selection requests batching or mapping")
    values = selection.get("values")
    require(isinstance(values, list) and len(values) == 1 and isinstance(values[0], dict)
            and set(values[0]) <= {"src", "id", "map_over_type"} and values[0].get("src") == "hda"
            and values[0].get("id") == dataset_id and values[0].get("map_over_type") is None,
            "Workflow request must select just the verified S288C FASTA")
    require(number(inputs["1"], 2), "Workflow request must have exactly two training steps")
    require(number(inputs["2"], 1), "Workflow request must have micro-batch size one")
    return {**payload, "require_exact_tool_versions": True, "use_cached_job": False}


class InvocationGate:
    """Intercept browser requests for the entire replay. Spend the launch once, before I/O."""

    def __init__(self, origin, launch_lock=None):
        self.origin = origin
        self.launch_lock = launch_lock
        self.phase = "login"
        self.target = None
        self.history_id = self.dataset_id = None
        self.forwarded = False
        self.rejected = None

    def arm(self, workflow_id, history_id, dataset_id):
        require(self.phase == "import" and all(re.fullmatch("[a-f0-9]+", item)
                                               for item in (workflow_id, history_id, dataset_id)),
                "Cannot arm the request guard for these identifiers")
        require(not self.launch_lock or not self.launch_lock.exists(),
                "This private account already has a guarded launch attempt")
        self.workflow_id = workflow_id
        self.target = f"{self.origin}/api/workflows/{workflow_id}/invocations"
        self.history_id, self.dataset_id = history_id, dataset_id
        self.phase = "run"

    def handle(self, route):
        request = route.request
        url = urlsplit(request.url)
        if f"{url.scheme}://{url.netloc}" != self.origin:
            route.abort()
            return
        path = url.path.rstrip("/")
        method = request.method
        if path in {"/history/create_new_current", "/history/set_as_current"}:
            if self.phase == "history" and method == "GET":
                route.continue_()
            else:
                route.abort()
            return
        if path == "/workflow/run" or path.startswith("/tool_runner"):
            route.abort()
            return
        if method in {"GET", "HEAD", "OPTIONS"}:
            route.continue_()
            return

        if self.phase == "login" and path == "/user/login" and method == "POST":
            route.continue_()
            return
        if self.phase == "history" and method == "PUT" and re.fullmatch(r"/api/histories/[a-f0-9]+", path):
            route.continue_()
            return
        if self.phase == "upload" and (
            (method == "POST" and path in {"/api/tools/fetch", "/api/upload/resumable_upload"})
            or (method == "PATCH" and re.fullmatch(r"/api/upload/resumable_upload/[^/]+", path))
        ):
            route.continue_()
            return
        if self.phase == "import" and path == "/api/workflows" and request.method == "POST":
            route.continue_()
            return
        try:
            require(request.url == self.target and request.method == "POST" and self.phase == "run",
                    "Unexpected browser write blocked by the replay guard")
            require(not self.forwarded, "A second invocation request was blocked")
            payload = validated_payload(request.post_data, self.history_id, self.dataset_id)
            if self.launch_lock:
                permission = os.O_WRONLY | os.O_CREAT | os.O_EXCL
                with os.fdopen(os.open(self.launch_lock, permission, 0o600), "w") as handle:
                    json.dump({"workflow": self.workflow_id, "history": self.history_id,
                               "reference_hda": self.dataset_id}, handle)
        except OSError:
            self.rejected = "Unable to create a new guarded launch marker. Inspect the existing attempt."
            route.abort()
            return
        except (AssertionError, TypeError, ValueError) as problem:
            self.rejected = str(problem) if isinstance(problem, AssertionError) else "Malformed workflow request"
            route.abort()
            return
        self.forwarded = True
        try:
            response = route.fetch(post_data=json.dumps(payload), max_redirects=0, max_retries=0, timeout=40_000)
        except BrowserError:
            self.rejected = "Invocation response is unknown. Inspect Galaxy before retrying."
            route.fulfill(status=502)
            return
        if 300 <= response.status < 400:
            self.rejected = "Galaxy redirected the invocation. Inspect Galaxy before retrying."
            route.fulfill(status=502)
            return
        route.fulfill(response=response)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class LoopbackGalaxy(Galaxy):
    """Keep every replay API request, including archive streams, on the approved origin."""

    def __init__(self, origin, key):
        require(re.fullmatch(r"http://127\.0\.0\.1:[0-9]+", origin), "Expected an isolated IPv4 loopback Galaxy")
        super().__init__(origin, key)
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())

    def open(self, path, timeout=60, **query):
        require(not path.startswith("/") and "?" not in path and ".." not in path.split("/"), "Unexpected Galaxy API path")
        url = f"{self.url}/api/{path}" + (f"?{urlencode(query)}" if query else "")
        request = urllib.request.Request(url, headers={"x-api-key": self._key}, method="GET")
        return self.opener.open(request, timeout=timeout)

    def read(self, path, **query):
        with self.open(path, **query) as response:
            return response.read()


class Evidence:
    """Read Galaxy provenance and bound the two data streams. Checkpoint archives stay in Galaxy."""

    def __init__(self, account):
        self.galaxy = LoopbackGalaxy(account["url"], account["api_key"])
        self.capture = Capture(self.galaxy, SMALL_TEXTS)

    def fresh(self):
        require(self.capture.state["galaxy_version"] == GALAXY_VERSION, "This replay expects Galaxy 26.2.rc1")
        require(self.galaxy.get("users/current").get("is_admin") is False, "Use a fresh ordinary Galaxy account")
        require(not any(self.capture.every(path) for path in ("workflows", "invocations", "jobs")),
                "Use a fresh ordinary account with no workflows, invocations, or jobs")
        require(not any(self.capture.every(f"histories/{h['id']}/contents", v="dev")
                        for h in self.capture.every("histories") if not h["deleted"]),
                "Use a fresh account with empty histories")
        for tool, version in TOOLS.items():
            found = self.galaxy.get(f"tools/{tool}", tool_version=version)
            require(found.get("id") == tool and found.get("version") == version, f"Missing exact installed {tool} version")

    def one_history(self):
        found = [h for h in self.capture.every("histories") if not h["deleted"] and h["name"] == HISTORY]
        require(len(found) == 1, "Expected exactly one named reader history")
        return found[0]["id"]

    def one_workflow(self):
        found = self.capture.every("workflows")
        require(len(found) == 1 and found[0]["name"] == WORKFLOW_NAME, "Expected just the imported workflow")
        workflow_id = found[0]["id"]
        check_workflow(self.capture.workflow(workflow_id))
        return workflow_id

    @contextlib.contextmanager
    def dataset_stream(self, dataset_id, extension):
        require(re.fullmatch("[a-f0-9]+", dataset_id), "Unexpected Galaxy dataset identifier")
        with self.galaxy.open(f"datasets/{dataset_id}/display", timeout=90, to_ext=extension) as stream:
            yield stream

    def verified_reference(self, history_id):
        items = self.capture.every(f"histories/{history_id}/contents", v="dev")
        require(len(items) == 1, "Expected the plain FASTA alone in the reader history")
        dataset_id = items[0]["id"]
        dataset = self.galaxy.get(f"datasets/{dataset_id}")
        require(dataset["name"] == REFERENCE and dataset["extension"] == "fasta" and dataset["state"] == "ok"
                and dataset["file_size"] == FASTA_BYTES and not dataset["deleted"] and dataset["visible"],
                "Uploaded history item does not match the plain reference")
        with self.dataset_stream(dataset_id, "fasta") as stream:
            data = stream.read(FASTA_BYTES + 1)
        require(len(data) == FASTA_BYTES and digest(data) == FASTA_SHA, "Stored FASTA differs from the pinned bytes")
        return dataset

    def completed(self, invocation_id, history_id, dataset_id):
        require([item["id"] for item in self.capture.every("invocations")] == [invocation_id],
                "Expected one invocation account-wide")
        state = self.capture.everything([HISTORY])
        require(set(state["invocations"]) == {invocation_id}, "Expected one invocation in the reader history")
        inv = state["invocations"][invocation_id]
        require(inv["history"] == history_id and inv["inputs"] == [{"label": "Genome FASTA", "src": "hda", "id": dataset_id}],
                "Saved invocation targets a different input or history")
        check_workflow(state["workflows"][inv["workflow"]])
        jobs = {job_id: job for job_id, job in state["jobs"].items() if job["tool"] in TOOLS}
        require(set(jobs) == {job_id for step in inv["steps"] for job_id in step["jobs"]} and len(jobs) == 4,
                "Expected one job per workflow tool and no other Evo2 jobs")
        job_versions = {}
        for job_id, job in jobs.items():
            version = TOOLS[job["tool"]]
            matching = self.capture.every("jobs", history_id=history_id, tool_id=job["tool"], tool_version=version)
            require([item["id"] for item in matching] == [job_id], "A job used a different tool version")
            detail = self.galaxy.get(f"jobs/{job_id}", full="true")
            require(detail.get("copied_from_job_id") is None, "A replay job was cached")
            job["tool_version"] = version
            job_versions[job_id] = version
        indexed = inv["outputs"]["Indexed training data"]
        prepare = next(job for job in jobs.values() if job["tool"] == "evo2_prepare")
        require(indexed == prepare["outputs"]["indexed_data"], "The indexed archive must belong to this prepare job")
        dataset = self.galaxy.get(f"datasets/{indexed['id']}")
        require(indexed["src"] == "hda" and dataset["name"].startswith(OUTPUTS[2])
                and dataset["state"] == "ok" and dataset["extension"] == "tar"
                and 0 < dataset["file_size"] <= MAX_INDEXED_DATA_BYTES,
                "Expected the small indexed archive for this invocation")
        with self.dataset_stream(indexed["id"], "tar") as stream:
            # Bounded read, no file extraction or checkpoint download. The checker verifies index and binary sizes.
            data = stream.read(MAX_INDEXED_DATA_BYTES + 1)
        require(len(data) == dataset["file_size"], "Indexed archive bytes differ from the bounded metadata")
        splits = split_counts(io.BytesIO(data))
        body, receipt, raw_restore, indexed_proof = capture_receipt(state, splits)
        return body, receipt, raw_restore, indexed_proof, job_versions


def receipt_json(text):
    raw = text.encode("utf-8")
    require(0 < len(raw) <= 4096, "Restore receipt exceeds its small text bound")
    fields = json.loads(raw)
    require(isinstance(fields, dict) and set(fields) == {"checkpoint_directory", "checkpoint_sha256",
            "model_state_restored", "optimizer_state_restored", "training_steps"}
            and fields["checkpoint_directory"] == "checkpoint"
            and isinstance(fields["checkpoint_sha256"], str) and re.fullmatch("[a-f0-9]{64}", fields["checkpoint_sha256"])
            and fields["model_state_restored"] is True and fields["optimizer_state_restored"] is False
            and type(fields["training_steps"]) is int and fields["training_steps"] == 1,
            "Restore receipt did not report the expected model-only restore and one step")
    return fields, raw


def capture_receipt(state, splits):
    """Bind small captured outputs by job and HDA, without accepting the archive digest yet."""
    history, = state["histories"]
    (invocation_id, invocation), = state["invocations"].items()
    require(history["id"] == invocation["history"], "The selected history does not own the invocation")
    require(invocation["state"] in {"completed", "scheduled"}, "The invocation did not finish scheduling")
    linked = [job_id for step in invocation["steps"] for job_id in step["jobs"]]
    require(len(linked) == len(set(linked)) == 4, "Expected exactly four linked jobs")
    jobs = {state["jobs"][job_id]["tool"]: (job_id, state["jobs"][job_id]) for job_id in linked}
    require(set(jobs) == set(TOOLS), "Expected one linked job per corrected tool")
    require(all(job["history"] == history["id"] and job["state"] == "ok" and job["exit_code"] == 0
                and job["tool_version"] == TOOLS[tool] for tool, (_, job) in jobs.items()),
            "An invocation job did not finish with the pinned tool version")
    train_id, train = jobs["evo2_train"]
    probe_id, probe = jobs["evo2_probe"]
    prepare_id, prepare = jobs["evo2_prepare"]
    trained = train["outputs"]["trained_checkpoint"]
    indexed = prepare["outputs"]["indexed_data"]
    restore = probe["outputs"]["restore_evidence"]
    require(probe["inputs"]["checkpoint"] == trained
            and train["inputs"]["indexed_data"] == indexed == probe["inputs"]["indexed_data"]
            and invocation["outputs"]["Checkpoint restore evidence"] == restore
            and invocation["outputs"]["Fine-tuned checkpoint"] == trained
            and invocation["outputs"]["Indexed training data"] == indexed,
            "Restore receipt, trained archive or indexed data did not follow the pinned Galaxy edges")
    datasets = {item["id"]: item for item in history["datasets"] if not item["deleted"]}

    def dataset(link, job_id, extension):
        require(link["src"] == "hda", "Expected a same-history dataset")
        item = datasets[link["id"]]
        require(item["job"] == job_id and item["ext"] == extension and item["state"] == "ok" and item["bytes"] > 0,
                "A saved output was not produced by the expected job")
        return item

    hosted = dataset(restore, probe_id, "json")
    fields, raw_restore = receipt_json(hosted["text"])
    require(len(raw_restore) == hosted["bytes"], "Saved restore JSON bytes differ from the probe dataset")
    for job_id, job in ((train_id, train), (probe_id, probe)):
        command = dataset(job["outputs"]["resolved_command"], job_id, "txt")
        words = shlex.split(command["text"])
        if job_id == probe_id:
            require(len(words) > 4 and Path(words[1]).name == "evo2_restore.py"
                    and words[3] == fields["checkpoint_sha256"], "Probe command refers to a different restore receipt")
            words[:3] = ["python", "evo2_restore.py", "restore-evidence.json"]
        command["text"] = shlex.join([Path(word).name if word.startswith("/") else word for word in words]) + "\n"
    common = {"invocation": invocation_id, "history": history["id"]}
    trained_item = dataset(trained, train_id, "tar")
    indexed_item = dataset(indexed, prepare_id, "tar")
    proof = {**common, "train_job": train_id, "probe_job": probe_id, "trained_hda": trained["id"],
             "trained_bytes": trained_item["bytes"], "indexed_hda": indexed["id"], "restore_hda": restore["id"],
             "restore_json_sha256": digest(raw_restore), "restore_claimed_sha256": fields["checkpoint_sha256"]}
    split_digest = digest(json.dumps(splits, ensure_ascii=True, sort_keys=True, separators=(",", ":")).encode("ascii"))
    indexed_proof = {**common, "prepare_job": prepare_id, "indexed_hda": indexed["id"],
                     "indexed_bytes": indexed_item["bytes"], "splits_sha256": split_digest}
    return {"state": state, "splits": splits}, proof, raw_restore, indexed_proof



class Evo2Replay(Replay):
    def __init__(self, galaxy, evidence, gate, reference, private_screenshot=None):
        super().__init__(SLUG, galaxy)
        self.evidence, self.gate, self.reference = evidence, gate, reference
        self.private_screenshot = private_screenshot
        self.invocation_id = None
        self.upload_diagnostic = None
        self.invocation_diagnostic = None

    def below_top_bar(self):
        # A browser or server failure can reveal account data outside the top bar too.
        return None

    def upload_reference(self):
        with self.step("s1.1"):
            self.leaves_route("uses a staged and SHA-256-verified copy of the pinned NCBI download")
        with self.step("s1.2"):
            require(self.reference.name == REFERENCE, "Expected the staged plain FASTA")
        with self.step("s1.3"):
            with self.page.expect_response(lambda response: urlsplit(response.url).path == "/history/create_new_current") as new:
                self.page.get_by_role("button", name=self.label("Create new history"), exact=True).click()
            require(new.value.ok, "Galaxy did not create the reader history")
            created_id = new.value.json()["id"]
        with self.step("s1.4"):
            self.label("Edit")
            self.label("Save")
            self.galaxy.name_history(HISTORY)
            self.history_id = self.evidence.one_history()
            require(self.history_id == created_id, "The newly created history did not receive the reader name")
        self.gate.phase = "upload"
        with self.step("s1.5"):
            name = self.label("Upload")
            self.page.get_by_role("button", name=re.compile(f"^{name}( Data)?$")).or_(
                self.page.locator("#activity-upload")).first.click()
            self.page.get_by_text(self.label("Upload from Computer"), exact=True).locator("visible=true").first.click()
        with self.step("s1.6"):
            name = self.label("Browse Files")
            browse = self.page.get_by_role("button", name=name, exact=True).or_(self.page.get_by_role("link", name=name, exact=True))
            self.galaxy.upload_through(browse.locator("visible=true").first, self.reference)
        with self.step("s1.7"):
            self.start_upload()
            item = self.galaxy.wait_until_done(REFERENCE)
            self.upload_diagnostic = "An upload item was ready, but the exact FASTA and history binding did not verify."
            self.dataset = self.evidence.verified_reference(self.history_id)
            self.upload_diagnostic = "The stored FASTA matched, but the replay did not confirm its displayed format and number."
            self.confirm_reference_item(item)
            self.upload_diagnostic = None
        self.gate.phase = "import"

    def start_upload(self):
        self.label("Start" if "Start" in self.labels("s1.7") else "Start upload")
        self.upload_diagnostic = "Activation of the pinned upload Start control was not confirmed."
        self.page.locator('[data-test-id="start-upload"]:visible, [data-test-id="upload-method-inline-start"]:visible').click()
        self.upload_diagnostic = "Start was activated, but the replay did not confirm a successful upload item."

    def confirm_reference_item(self, item):
        require(item.get_attribute("data-hid", timeout=15_000) == str(self.dataset["hid"]),
                "The history item number differs from the verified FASTA")
        if "format" in self.labels("s1.7"):
            datatype = item.locator(".details.not-loading .datatype")
            if not datatype.is_visible():
                item.locator(".content-title").click(timeout=15_000)
            datatype.get_by_text(self.label("format"), exact=True).wait_for(timeout=15_000)
            datatype.get_by_text("fasta", exact=True).wait_for(timeout=15_000)

    def run_workflow(self):
        with self.step("s2.1"):
            self.leaves_route("uses the SHA-256-verified companion file directly from this checkout")
            require(digest(WORKFLOW.read_bytes()) == WORKFLOW_SHA, "Workflow file digest differs from the pilot")
        with self.step("s2.2"):
            self.page.locator(".activity-item").get_by_text(self.label("Workflows"), exact=True).click()
            self.page.locator("#workflow-list-actions").get_by_text(self.label("Import"), exact=True).click()
        with self.step("s2.3"):
            self.sees("Import Workflow")
            self.page.locator(".workflow-import-file-link").get_by_text(self.label("Upload file"), exact=True).click()
            self.sees("Browse for a file")
            self.page.locator('.workflow-import-file input[type="file"]').set_input_files(WORKFLOW)
            with self.page.expect_response(lambda response: response.request.method == "POST"
                                           and urlsplit(response.url).path == "/api/workflows") as imported:
                self.page.get_by_role("button", name=self.label("Import"), exact=True).locator("visible=true").last.click()
            require(imported.value.ok, f"Workflow import returned HTTP {imported.value.status}")
            self.workflow_id = self.evidence.one_workflow()
        with self.step("s2.4"):
            card = self.page.locator(f'[id="g-card-{self.workflow_id}"]').filter(has_text=WORKFLOW_NAME)
            title = self.label("Run workflow")
            card.get_by_role("link", name=title, exact=True).or_(card.locator(f'[title="{title}"]')).first.click()
        with self.step("s2.5"):
            widget = self.galaxy.field(self.label("Genome FASTA")).locator(".multiselect").first
            selected = widget.locator(".multiselect__single, .multiselect__tag").first
            choice = f"{self.dataset['hid']}: {REFERENCE}"
            widget.wait_for()
            if not selected.is_visible() or selected.inner_text().strip() != choice:
                widget.click()
                box = widget.locator(".multiselect__input")
                if box.is_visible():
                    box.fill(REFERENCE)
                widget.locator(".multiselect__option").get_by_text(choice, exact=True).click()
            require(selected.inner_text().strip() == choice, "Genome FASTA selector shows a different item")
        with self.step("s2.6"):
            for name, value in (("Training steps", "2"), ("Micro batch size", "1")):
                control = self.galaxy.field(self.label(name)).locator("input").first
                control.fill(value)
                control.press("Tab")
                require(control.input_value() == value, f"{name} did not retain the approved value")
        with self.step("s2.7"):
            if "Workflow Run Settings" in self.labels("s2.7"):
                self.label("Workflow Run Settings")
            self.same_history(self.label("Send results to a new history"))
        with self.step("s2.8"):
            require(not self.evidence.capture.every("invocations"), "An invocation already exists. Inspect it without retrying.")
            self.gate.arm(self.workflow_id, self.history_id, self.dataset["id"])
            try:
                with self.page.expect_response(lambda response: response.request.method == "POST"
                                               and response.url == self.gate.target, timeout=45_000) as submitted:
                    self.page.get_by_role("button", name=self.label("Run Workflow"), exact=True).first.click()
            except BrowserTimeout as problem:
                raise AssertionError(self.gate.rejected or "Submission status is unknown. Inspect Galaxy before retrying.") from problem
            self.gate.phase = "inspect"
            require(self.gate.forwarded and submitted.value.ok,
                    self.gate.rejected or f"Workflow submission returned HTTP {submitted.value.status}")
            response = submitted.value.json()
            require(isinstance(response, list) and len(response) == 1 and re.fullmatch("[a-f0-9]+", response[0].get("id", "")),
                    "Galaxy did not acknowledge exactly one invocation. Inspect Galaxy before retrying.")
            self.invocation_id = response[0]["id"]
            self.confirm_invocation()
            self.wait_for_outputs()

    def confirm_invocation(self):
        self.invocation_diagnostic = "The replay did not confirm the acknowledged invocation in the history list."
        timeout = 15_000
        menu = self.page.locator('[data-description="history options"]')
        menu.get_by_role("button", name=self.label("History Options"), exact=True).click(timeout=timeout)
        self.page.locator(".history-options-button-menu").get_by_role(
            "link", name=self.label("Show Invocations"), exact=True
        ).click(timeout=timeout)
        path = f"{self.gate.origin}/histories/{self.history_id}/invocations"
        self.page.wait_for_url(path, timeout=timeout)
        rows = self.page.locator('.grid-invocation [data-description="grid item"]')
        workflow = rows.get_by_role("button", name=WORKFLOW_NAME, exact=True)
        workflow.wait_for(timeout=timeout)
        require(rows.count() == 1, "The reader history does not display exactly one invocation")
        workflow.click(timeout=timeout)
        path = f"{self.gate.origin}/workflows/invocations/{self.invocation_id}"
        self.page.wait_for_url(path, timeout=timeout)

        self.invocation_diagnostic = "The replay did not confirm the FASTA and its number in the acknowledged invocation."
        self.page.get_by_role("link", name=self.label("Inputs"), exact=True).click(timeout=timeout)
        self.page.wait_for_url(f"{path}/inputs", timeout=timeout)
        self.page.locator('[data-description="input table"] [data-label="Genome FASTA"]').locator(
            f'.content-item[data-hid="{self.dataset["hid"]}"] .content-title'
        ).filter(has_text=re.compile(rf"^\s*{re.escape(REFERENCE)}\s*$")).wait_for(timeout=timeout)
        self.invocation_diagnostic = None

    def same_history(self, title):
        cog = self.page.locator('[data-test-id="workflow-run-settings-button"]').first
        if cog.is_visible():
            cog.click()
        label = self.page.get_by_text(title, exact=True).first
        if not label.is_visible():
            self.note("The history control was unavailable. The submission guard still requires the exact existing history.")
            return
        ancestor = label.locator("xpath=ancestor::label[1]")
        associated = ancestor.get_attribute("for") if ancestor.count() else None
        toggle = self.page.locator(f'input[id="{associated}"]' if associated else "#send-to-new-history")
        require(toggle.count() == 1, "The visible history control could not be verified")
        if toggle.is_checked():
            label.click()
        require(not toggle.is_checked(), "Workflow settings would send outputs to a new history")

    def wait_for_outputs(self):
        deadline = time.monotonic() + 1_200
        while time.monotonic() < deadline:
            jobs = [j for j in self.evidence.capture.every("jobs", history_id=self.history_id) if j["tool_id"] in TOOLS]
            for job in jobs:
                require(job["state"] not in {"error", "failed", "paused", "deleted", "deleted_new", "stopped"},
                        f"{job['tool_id']} entered {job['state']}. Inspect the existing invocation.")
            if len(jobs) == 4 and all(job["state"] == "ok" for job in jobs):
                break
            self.page.wait_for_timeout(2_000)
        else:
            raise AssertionError("Four jobs did not finish within 20 minutes. Inspect the existing invocation.")
        for name in OUTPUTS:
            self.galaxy.wait_until_done(item_name(name), seconds=30)

    def preview(self, name, pattern):
        item = self.galaxy.item(item_name(name))
        item.locator('.display-btn[title="View"]').click()
        display = self.page.locator(".dataset-display").first
        display.wait_for()
        inline = display.get_by_text(pattern).locator("visible=true").first
        iframe = display.locator("iframe").first.content_frame.get_by_text(pattern).locator("visible=true").first
        for _ in range(30):
            if inline.is_visible() or iframe.is_visible():
                return display
            self.page.wait_for_timeout(500)
        raise AssertionError(f"{name.strip()} did not show the expected content")

    def preview_text(self, display):
        frame = display.locator("iframe").first
        return frame.content_frame.locator("body").inner_text() if frame.count() else display.inner_text()

    def metric(self, name, step):
        display = self.preview(name, re.compile(r"\bval_loss\b"))
        row = display.get_by_role("row").filter(has_text=re.compile(r"\bval_loss\b"))
        frame_row = display.locator("iframe").first.content_frame.get_by_role("row").filter(has_text=re.compile(r"\bval_loss\b"))
        rows = row if row.count() else frame_row
        require(rows.count() == 1, f"Expected one visible val_loss row in {name.strip()}")
        cells = [cell.strip() for cell in rows.get_by_role("cell").all_inner_texts()]
        require(len(cells) == 3 and cells[:2] == ["val_loss", str(step)] and math.isfinite(float(cells[2])),
                f"Unexpected validation row in {name.strip()}")
        self.note(f"Visible val_loss at logged step {step}: {cells[2]}.")
        if name == OUTPUTS[5] and self.private_screenshot:
            picture = rows.screenshot(type="png", scale="css")
            with os.fdopen(os.open(self.private_screenshot, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as stream:
                stream.write(picture)

    def inspect_training(self):
        command = self.preview(OUTPUTS[6], re.compile(r"--max-steps"))
        require(command_has(self.preview_text(command), {"--max-steps": "2", "--micro-batch-size": "1"}),
                "Visible training command differs from the approved caps")
        self.metric(OUTPUTS[5], 1)

    def inspect_results(self):
        with self.step("s3.1"):
            manifest = self.preview(OUTPUTS[1], re.compile(BASE_REVISION))
            require("arcinstitute/savanna_evo2_1b_base" in self.preview_text(manifest),
                    "Checkpoint manifest did not show the pinned model")
        with self.step("s3.2"):
            display = self.preview(OUTPUTS[3], re.compile(r'"source_fasta_records"\s*:\s*17'))
            text = self.preview_text(display)
            require(all(re.search(rf'"{name}"\s*:\s*0\.05\b', text) for name in ("valid_split", "test_split")),
                    "Preprocessing manifest did not show both configured holdouts")
        with self.step("s3.3"):
            self.inspect_training()
        with self.step("s4.1"):
            starting, trained, indexed = (
                self.galaxy.item(item_name(OUTPUTS[i])).get_attribute("data-hid") for i in (0, 4, 2)
            )
            require(all((starting, trained, indexed)) and len({starting, trained, indexed}) == 3,
                    "Expected distinct starting, trained and indexed history numbers")
        with self.step("s4.2"):
            reuse = self.galaxy.item(item_name(OUTPUTS[7])).locator(".content-title").inner_text()
            require(reuse == f"{OUTPUTS[7]}{indexed} and {trained}", "Reuse metrics name omits the indexed or trained item")
        with self.step("s4.3"):
            view = self.preview(OUTPUTS[8], re.compile(r"--no-save-last-checkpoint"))
            text = self.preview_text(view)
            require("--disable-checkpointing" not in shlex.split(text) and command_has(
                text, {"--max-steps": "1", "--limit-val-batches": "1", "--save-top-k": "0"}, ("--no-save-last-checkpoint",)
            ), "Visible probe command differs from the corrected restore controls")
        with self.step("s4.4"):
            self.metric(OUTPUTS[7], 0)
        with self.step("s4.5"):
            name = f"{OUTPUTS[9]}{indexed} and {trained}"
            self.galaxy.item(name).locator(".content-title").wait_for()
            view = self.preview(name, re.compile(r'"model_state_restored"\s*:\s*true'))
            receipt_json(self.preview_text(view).strip())
            self.note("The visible receipt reports model-state restoration and one step. The archive digest awaits independent qualification.")

    def follow(self):
        self.upload_reference()
        self.run_workflow()
        self.inspect_results()
        self.finish()


def item_name(name):
    return re.compile(re.escape(name) + r"\d+(?: and \d+)?" if name.endswith(" ") else re.escape(name))


def private_account(path, origin):
    path = path.resolve()
    require(not path.is_relative_to(REPO) and path.is_file() and not path.stat().st_mode & 0o077,
            "Use a mode-0600 account file outside the checkout")
    account = json.loads(path.read_text())
    require(re.fullmatch(r"http://127\.0\.0\.1:[0-9]+", origin) and account["url"].rstrip("/") == origin,
            "Account URL must match the explicitly approved isolated loopback origin")
    require(all(isinstance(account.get(key), str) and account[key] for key in ("username", "password", "api_key")),
            "Account file is missing required fields")
    return {**account, "url": origin}


def screenshot_path(path):
    parent = path.parent.resolve()
    require(parent.is_dir() and not parent.is_relative_to(REPO) and parent.stat().st_uid == os.getuid()
            and not parent.stat().st_mode & 0o077 and path.suffix == ".png" and not path.exists(),
            "Use a new .png in an owned mode-0700 directory outside the checkout")
    return parent / path.name


def record_run(folder, commit, checks, replay, failure=None, state=None, job_versions=None):
    write_run(folder, SLUG, {"version": GALAXY_VERSION, "commit": GALAXY_COMMIT}, commit, checks, replay,
              failure=failure, state=state, leaves_out=["It left the final discussion question to the reader."])
    record = folder / "run.yml"
    facts = yaml.safe_load(record.read_text())
    facts["summary"] = f"Isolated AWS Brev Galaxy. {facts['summary']}"
    if failure and replay and getattr(replay, "invocation_diagnostic", None):
        facts["departures"].append({
            "step": "s2.8",
            "printed": "In History Options, choose Show Invocations. Open the invocation, choose Inputs, and confirm the FASTA item number.",
            "happened": replay.invocation_diagnostic,
            "class": "agent",
            "resolved": False,
            "resolution": None,
        })
    for workflow in facts.get("workflows", ()):
        workflow["version"] = WORKFLOW_RELEASE
    if job_versions:
        facts["tools"] = sorted(
            ({"id": state["jobs"][job_id]["tool"], "version": tool_version} for job_id, tool_version in job_versions.items()),
            key=lambda tool: tool["id"],
        )
    record.write_text(yaml.safe_dump(facts, sort_keys=False, allow_unicode=True, width=110))



def write_json(file, data):
    file.write_text(json.dumps(data, indent=2) + "\n")


def save_pending(folder, body, receipt, raw_restore, split_attestation, account):
    serialized = json.dumps(body["state"], indent=1)
    require(not any(account.get(key) and account[key] in serialized
                    for key in ("username", "password", "email", "api_key")),
            "Account details found in the captured state")
    (folder / "state.json").write_text(serialized.replace(str(Path.home()), "~") + "\n")
    write_json(folder / "split-counts.json", body["splits"])
    write_json(folder / SPLIT_ATTESTATION, split_attestation)
    (folder / "restore.json").write_bytes(raw_restore)
    write_json(folder / "replay-receipt.json", receipt)


def save_submission(folder, replay, viewport):
    """Keep the forwarded request binding even if the browser could not display an invocation."""
    if replay.gate.forwarded:
        write_json(folder / "submission.json", {
            "workflow": replay.gate.workflow_id,
            "history": replay.gate.history_id,
            "reference_hda": replay.gate.dataset_id,
            "invocation": replay.invocation_id,
            "viewport": viewport,
        })


def reconcile_saved(folder, account, launch_lock):
    """Capture a stopped replay's existing invocation with GETs only. Preserve the browser record."""
    record = yaml.safe_load((folder / "run.yml").read_text())
    require(record["guide"] == SLUG and record["kind"] == "replay" and record["result"] == "fail"
            and record["galaxy"]["commit"] == GALAXY_COMMIT, "Expected a stopped replay on the pinned Galaxy")
    target = folder / "reconciled"
    require(not target.exists(), "This departure already has a read-only capture")
    binding = json.loads((folder / "submission.json").read_text())
    locked = json.loads(launch_lock.read_text())
    keys = ("workflow", "history", "reference_hda")
    require(all(isinstance(binding.get(key), str) and re.fullmatch("[a-f0-9]+", binding[key]) for key in keys)
            and locked == {key: binding[key] for key in keys}, "The submission does not match the existing launch latch")
    require(binding["viewport"] in ("1400x1000", "1280x800"), "Unknown recorded replay viewport")

    evidence = Evidence(account)
    require(evidence.capture.state["galaxy_version"] == GALAXY_VERSION
            and evidence.galaxy.get("users/current").get("is_admin") is False,
            "Use the same private ordinary reader account on the pinned Galaxy")
    require(evidence.one_history() == binding["history"] and evidence.one_workflow() == binding["workflow"],
            "The existing history or imported workflow differs from the submitted binding")
    invocations = evidence.capture.every("invocations")
    require(len(invocations) == 1, "Expected exactly one existing invocation. Further submission is blocked.")
    invocation_id = invocations[0]["id"]
    require(re.fullmatch("[a-f0-9]+", invocation_id) and binding["invocation"] in (None, invocation_id),
            "The existing invocation differs from Galaxy's acknowledgement")

    body, receipt, raw_restore, indexed, _ = evidence.completed(
        invocation_id, binding["history"], binding["reference_hda"]
    )
    add_replay_receipt(receipt, binding["reference_hda"], binding["viewport"])
    target.mkdir()
    save_pending(target, body, receipt, raw_restore, indexed, account)
    return invocation_id


def add_replay_receipt(receipt, dataset_id, viewport):
    receipt.update({"reference_hda": dataset_id, "reference_sha256": FASTA_SHA,
                    "workflow_file_sha256": WORKFLOW_SHA, "workflow_source_commit": WORKFLOW_COMMIT,
                    "viewport": viewport})


def qualify_saved(folder, archive_file, checker):
    """Use the corrected grader and an independent archive sidecar without opening Galaxy."""
    record_path = folder / "run.yml"
    record = yaml.safe_load(record_path.read_text())
    require(record["guide"] == SLUG and record["kind"] == "replay" and record["result"] == "blocked",
            "Expected a corrected replay awaiting independent qualification")
    state = json.loads((folder / "state.json").read_text())
    splits = json.loads((folder / "split-counts.json").read_text())
    body, expected, raw_restore, indexed = capture_receipt(state, splits)
    receipt_path = folder / "replay-receipt.json"
    receipt = json.loads(receipt_path.read_text())
    require(all(receipt.get(key) == value for key, value in expected.items())
            and receipt.get("workflow_file_sha256") == WORKFLOW_SHA
            and raw_restore == (folder / "restore.json").read_bytes()
            and indexed == json.loads((folder / SPLIT_ATTESTATION).read_text()),
            "Saved replay proof differs from the captured state or indexed split receipt")
    with archive_file.open("rb") as handle:
        raw_attestation = handle.read(16385)
    require(len(raw_attestation) <= 16384, "Archive attestation is too large")
    archive = json.loads(raw_attestation)
    require(isinstance(archive, dict) and archive == {
        **{key: expected[key] for key in ("invocation", "history", "train_job", "probe_job", "trained_hda", "trained_bytes")},
        "sha256": expected["restore_claimed_sha256"],
    }, "Independent archive attestation does not bind the replay and receipt")
    saved_archive = folder / ARCHIVE_ATTESTATION
    require(not saved_archive.exists(), "This replay already has an archive attestation")
    with tempfile.TemporaryDirectory(prefix="evo2-qualify-") as temporary:
        work = Path(temporary)
        write_json(work / "relay-format.json", body)
        write_json(work / ARCHIVE_ATTESTATION, archive)
        response = subprocess.run(
            [sys.executable, str(checker), "--relay-fixture", str(work / "relay-format.json"),
             "--archive-attestation", str(work / ARCHIVE_ATTESTATION),
             "--split-attestation", str(folder / SPLIT_ATTESTATION)],
            env={**os.environ, "CHECKS_JSON": str(work / "checks.json")},
            capture_output=True, text=True,
        )
        require(response.returncode == 0 and (work / "checks.json").is_file(),
                "Corrected offline grade rejected this replay")
        checks = json.loads((work / "checks.json").read_text())
        require(checks and all(check["passed"] is True for check in checks), "The corrected grade did not pass")
    with saved_archive.open("x") as handle:
        json.dump(archive, handle, indent=2)
        handle.write("\n")
    receipt["verified_trained_sha256"] = archive["sha256"]
    write_json(receipt_path, receipt)
    record["checks"] = [{"check": item["check"], "passed": True} for item in checks]
    record["result"] = "pass-with-departures" if record["departures"] else "pass"
    record["summary"] = "Isolated AWS Brev Galaxy. The corrected replay passed after the independently attested trained archive matched the probe receipt."
    record_path.write_text(yaml.safe_dump(record, sort_keys=False, allow_unicode=True, width=110))
    print(f"{len(checks)} of {len(checks)} corrected checks passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--preflight", action="store_true", help="verify the corrected guide pins offline")
    mode.add_argument("--qualify", type=Path, metavar="RUN_FOLDER", help="grade a saved replay without Galaxy")
    mode.add_argument("--account", type=Path, help="private fresh reader account file for an approved slot")
    parser.add_argument("--guide-root", type=Path, default=REPO, help="read-only corrected checkout for offline modes")
    parser.add_argument("--archive-attestation", type=Path, help="independent operator archive receipt for --qualify")
    parser.add_argument("--approved-origin", help="approved private loopback Galaxy URL")
    parser.add_argument("--reconcile", type=Path, metavar="RUN_FOLDER",
                        help="read an existing invocation after a browser departure, using the same --account")
    parser.add_argument("--reference-gzip", type=Path, help="staged NCBI gzip downloaded outside this script")
    parser.add_argument("--galaxy-commit", help="source commit attested by the isolated Galaxy operator")
    parser.add_argument("--window", default="1400x1000", choices=("1400x1000", "1280x800"))
    parser.add_argument("--private-screenshot", type=Path, help="one cropped training validation row in an owned private directory")
    parser.add_argument("--record", metavar="RUN_ID", help="save sanitized replay evidence for later qualification")
    args = parser.parse_args()
    if args.reconcile:
        if not args.account or not args.approved_origin or args.galaxy_commit != GALAXY_COMMIT:
            parser.error("--reconcile requires the same private --account, approved origin and pinned Galaxy commit")
        account = private_account(args.account, args.approved_origin)
        account_path = args.account.resolve()
        launch_lock = account_path.with_name(account_path.name + ".evo2-launch.json")
        invocation = reconcile_saved(args.reconcile, account, launch_lock)
        print(f"Read-only evidence captured for existing invocation {invocation}. The original browser record is unchanged.")
        return 2
    if args.preflight:
        check_guide(args.guide_root)
        print(f"Corrected workflow release {WORKFLOW_RELEASE} verified at {WORKFLOW_COMMIT}.")
        return 0
    if args.qualify:
        if not args.archive_attestation:
            parser.error("--qualify requires the independent --archive-attestation")
        checker = check_guide(args.guide_root)
        qualify_saved(args.qualify, args.archive_attestation, checker)
        return 0
    if args.guide_root.resolve() != REPO:
        parser.error("launch from the corrected guide checkout so that replay labels and its record match")
    if not args.approved_origin or not args.reference_gzip or args.galaxy_commit != GALAXY_COMMIT or not args.record:
        parser.error("a live replay requires the approved origin, reference gzip, pinned Galaxy commit, and a new record ID")
    if args.archive_attestation is not None:
        parser.error("an archive attestation must qualify saved evidence from a completed invocation")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}-replay-[1-9]\d*", args.record):
        parser.error("record ID must use YYYY-MM-DD-replay-N")
    folder = REPO / "runs" / SLUG / args.record
    if folder.exists():
        parser.error("a run with that ID already exists")
    check_guide(REPO)
    require(version("playwright") == PLAYWRIGHT_VERSION and os.environ.get("PLAYWRIGHT_BROWSERS_PATH") == str(BROWSER_BUNDLE),
            "Use Playwright 1.66.1 with PLAYWRIGHT_BROWSERS_PATH=/ms-playwright in the pinned Jammy image")
    screenshot = screenshot_path(args.private_screenshot) if args.private_screenshot else None
    commit = committed_page(SLUG)
    account = private_account(args.account, args.approved_origin)
    account_path = args.account.resolve()
    launch_lock = account_path.with_name(account_path.name + ".evo2-launch.json")
    require(not launch_lock.exists(), "This private account already has a guarded launch attempt")
    width, height = map(int, args.window.split("x"))
    evidence = Evidence(account)
    evidence.fresh()
    with tempfile.TemporaryDirectory(prefix="evo2-replay-") as work:
        reference = plain_reference(args.reference_gzip, Path(work))
        with sync_playwright() as playwright:
            executable = Path(playwright.chromium.executable_path).resolve()
            require(executable.is_file() and executable.is_relative_to(BROWSER_BUNDLE),
                    "The pinned Jammy Chromium is missing from /ms-playwright")
            browser = playwright.chromium.launch(args=["--no-proxy-server"])
            viewport = {"width": width, "height": height}
            context = browser.new_context(viewport=viewport, color_scheme="light", service_workers="block")
            page = context.new_page()
            page.set_default_timeout(90_000)
            galaxy = GalaxyPage(page, account)
            gate = InvocationGate(args.approved_origin, launch_lock)
            context.route("**/*", gate.handle)
            galaxy.sign_in()
            gate.phase = "history"
            replay = Evo2Replay(galaxy, evidence, gate, reference, screenshot)
            try:
                replay.follow()
            except (AssertionError, BrowserError, OSError, ValueError):
                failure = f"Stopped at {replay._now or 'setup'}. Inspect the existing Galaxy history before retrying."
                diagnostic = replay.upload_diagnostic or replay.invocation_diagnostic
                if diagnostic:
                    failure = f"{failure} {diagnostic}"
                record_run(folder, commit, [], replay, failure=failure)
                save_submission(folder, replay, args.window)
                print(failure)
                if replay.invocation_id:
                    print(f"Existing invocation: {replay.invocation_id}")
                if gate.rejected:
                    print(gate.rejected)
                return 1
            finally:
                browser.close()

    try:
        body, receipt, raw_restore, indexed, job_versions = evidence.completed(
            replay.invocation_id, replay.history_id, replay.dataset["id"]
        )
        add_replay_receipt(receipt, replay.dataset["id"], args.window)
        replay.blocked = True
        record_run(folder, commit, [], replay, failure=PENDING, state=body["state"], job_versions=job_versions)
        save_pending(folder, body, receipt, raw_restore, indexed, account)
    except (AssertionError, KeyError, OSError, ValueError):
        if not folder.exists():
            failure = "Browser replay finished. Read-only evidence capture needs inspection for the existing invocation."
            record_run(folder, commit, [], replay, failure=failure)
            save_submission(folder, replay, args.window)
        print(f"Evidence capture needs inspection for the existing invocation {replay.invocation_id}.")
        return 1
    print(f"Captured invocation {replay.invocation_id}. {PENDING}")
    return 2


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (AssertionError, KeyError, OSError, ValueError, subprocess.SubprocessError) as problem:
        # These modes may read path-bearing inputs. Keep their diagnostics to the replay's named boundaries.
        detail = str(problem) if isinstance(problem, AssertionError) else "Could not read or qualify the replay inputs."
        sys.exit(f"error: {detail}")
