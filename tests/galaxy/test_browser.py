#!/usr/bin/env python3
"""Do the helpers for replays notice what they should? Needs only Python: a stand-in takes the place of the browser."""

import contextlib
import io
import json
import sys
import types
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts/galaxy"))


class Timeout(Exception):
    pass


api = types.ModuleType("playwright.sync_api")
api.TimeoutError, api.sync_playwright = Timeout, None
sys.modules.update({"playwright": types.ModuleType("playwright"), "playwright.sync_api": api})
try:
    import yaml
except ImportError:
    yaml = sys.modules["yaml"] = types.ModuleType("yaml")
import browser  # noqa: E402


class Found:
    """Like a Playwright locator: it refuses to act when it finds more than one element."""

    def __init__(self, elements):
        self.elements = elements

    @property
    def first(self):
        return Found(self.elements[:1])

    def inner_text(self):
        if len(self.elements) != 1:
            raise AssertionError(f"strict mode violation: {len(self.elements)} elements")
        return self.elements[0]


class Page:
    viewport_size = {"width": 1280, "height": 800}

    def __init__(self, *centers):
        self.centers, self.clip = list(centers), None

    def locator(self, selector):
        assert selector == "#center"
        return Found(self.centers)

    def screenshot(self, clip=None, **_):
        self.clip = clip
        return b"picture"


def replay():
    """A replay of a guide with one step, without reading steps.yml."""
    made = object.__new__(browser.Replay)
    made.page, made.images, made.every_step, made.failure_picture = Page("a"), None, False, None
    made.steps = {"s1.1": {"labels": ["Save"], "screenshot": None}}
    made.timings, made.off_route, made.notes, made.done, made._used, made._now, made._aside = [], [], {}, [], set(), None, False
    return made


class Quiet(unittest.TestCase):
    def setUp(self):
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))


class Center(Quiet):
    def center(self, *found):
        return browser.GalaxyPage(Page(*found), {"url": "http://localhost"}).center.inner_text()

    def test_ordinary_page(self):
        self.assertEqual(self.center("tool form"), "tool form")

    def test_notebook_has_two(self):
        self.assertEqual(self.center("toolbar and editor", "editor"), "toolbar and editor")


class Labels(Quiet):
    def setUp(self):
        super().setUp()
        self.replay = replay()

    def test_label_that_the_page_does_not_name(self):
        with self.assertRaisesRegex(AssertionError, "s1.1: the page doesn't name 'Exit'"), self.replay.step("s1.1"):
            self.replay.label("Exit")
        self.assertEqual(self.replay.failure_picture, b"picture")

    def test_failure_picture_leaves_out_the_account_name(self):
        with self.assertRaises(AssertionError), self.replay.step("s1.1"):
            self.replay.label("Exit")
        self.assertEqual(self.replay.page.clip, {"x": 0, "y": 40, "width": 1280, "height": 760})

    def test_label_that_was_never_used(self):
        with self.assertRaisesRegex(AssertionError, "never used them"), self.replay.step("s1.1"):
            pass

    def test_recovery_does_not_count_as_using_a_label(self):
        with self.assertRaisesRegex(AssertionError, "never used them"), self.replay.step("s1.1"), self.replay.aside():
            self.replay.label("Save"), self.replay.label("Rerun")

    def test_labels_count_again_after_a_recovery(self):
        with self.assertRaisesRegex(AssertionError, "doesn't name 'Rerun'"), self.replay.step("s1.1"):
            with self.replay.aside():
                self.replay.label("Rerun")
            self.replay.label("Rerun")

    def test_final_task(self):
        with self.replay.step("s1.1"):
            self.replay.label("Save")
        with self.replay.task("Your turn"):
            self.replay.label("Sort")
        self.assertEqual(self.replay.done, ["s1.1"])
        self.assertEqual([(t["step"], t.get("note")) for t in self.replay.timings], [("s1.1", None), (None, "Your turn")])
        self.replay.finish()

    def test_final_task_that_fails(self):
        with self.assertRaisesRegex(AssertionError, "Your turn: too slow"), self.replay.task("Your turn"):
            raise Timeout("too slow")
        self.assertEqual(self.replay.failure_picture, b"picture")


@unittest.skipUnless(hasattr(yaml, "safe_load"), "needs PyYAML: uv run --with pyyaml tests/galaxy/test_browser.py")
class Steps(unittest.TestCase):
    def test_yes_and_no_are_labels(self):
        read = browser.read_yaml("labels: [Yes, No, On, {name: Edit, icon: true}]\nscreenshot: null\ndraft: false")
        self.assertEqual(read, {"labels": ["Yes", "No", "On", {"name": "Edit", "icon": True}], "screenshot": None, "draft": False})


class RunRecord(unittest.TestCase):
    """What a saved state says about the tools and workflows, whichever script wrote it."""

    def test_state_with_jobs(self):
        state = json.loads((Path(__file__).parent / "two-runs.json").read_text())
        jobs = {job["tool"] for job in state["jobs"].values()}
        self.assertEqual({f"{t['id']}/{t['version']}" for t in browser.tools_used(state)}, {tool for tool in jobs if "/repos/" in (tool or "")})
        runs = browser.workflows_used(state)
        self.assertEqual([run["invocation"] for run in runs], sorted(state["invocations"], key=lambda key: state["invocations"][key]["created"]))
        self.assertTrue(all(isinstance(run["version"], str) for run in runs))

    def test_state_of_one_history(self):
        tool = "toolshed.g2.bx.psu.edu/repos/iuc/multiqc/multiqc/1.35+galaxy8"
        state = {"datasets": [{"tool": tool}, {"tool": None}, {"tool": "sort1"}], "collections": [{"elements": [{"tool": tool}]}]}
        self.assertEqual(browser.tools_used(state), [{"id": tool.rsplit("/", 1)[0], "version": "1.35+galaxy8"}])
        self.assertEqual(browser.workflows_used(state), [])


if __name__ == "__main__":
    unittest.main()
