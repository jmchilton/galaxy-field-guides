#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.63.0", "pyyaml>=6"]
# ///
"""Repeat the notebook guide in a browser, final task included, take its screenshots and check the result.

    uv run replays/notebook-to-workflow/replay.py                  # a check only
    uv run replays/notebook-to-workflow/replay.py --screenshots    # also replace the guide's screenshots
    uv run replays/notebook-to-workflow/replay.py --record 2026-12-28-replay-1   # also write runs/notebook-to-workflow/<id>/
    uv run replays/notebook-to-workflow/replay.py --window 1280x800    # does it work on a small laptop?
    uv run replays/notebook-to-workflow/replay.py --recovery           # run with the wrong input first, then follow the page's recovery
    uv run replays/notebook-to-workflow/replay.py --failed-download    # the first downloads fail, then follow the page's recovery
    uv run replays/notebook-to-workflow/replay.py --break sort-defaults    # must fail: tests the replay itself

Needs the local Galaxy server (docs/GALAXY_SERVER.md). Makes its own fresh account. Takes about twelve minutes.
Every label in a step comes from steps.yml, so a step fails if the page names something the screen doesn't show.
"""

import argparse
import contextlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import expect

REPO = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(REPO / "scripts/galaxy"), str(REPO / "evals/notebook-to-workflow")]
import checks  # noqa: E402
from browser import Replay, committed_page, signed_in, write_phone_run, write_run  # noqa: E402
from capture import Capture  # noqa: E402
from state import Galaxy  # noqa: E402

SLUG = "notebook-to-workflow"
PAGE = (REPO / "content/guides" / SLUG / "index.md").read_text()
BASAL_TABLE, SIGNIFICANT = "Basal differential expression table", "Significant genes"
LUMINAL, BASAL = checks.EXPECTED["luminal"], checks.EXPECTED["basal"]
SAMPLES = list(checks.EXPECTED["samples"])
BREAKS = {
    "no-header": "step 2.2 with No for the header line, which turns an item red",
    "sort-defaults": "Sort left on its defaults, which step 2.4 has to catch",
    "inputs-as-filled": "both inputs left as Galaxy fills them, which step 5.5 has to catch",
    "luminal-again": "the luminal table used again in step 5.3. The report then agrees with its typed text, and step 5.5 has to catch it, in the first table and on the tab Inputs",
    "old-sentences": "the luminal sentences left in the report of the basal run. Step 6.5 has to catch it in the saved copy",
}

TOO_SLOW = "https://httpbin.org/status/504"  # answers like a server that is too slow

# What the reader types. The long text is copied from the page
INTRODUCTION = re.search(r"```text\n(\s*# Pregnancy to lactation\n.*?)```", PAGE, re.S)[1]
INTRODUCTION = "\n".join(line.strip() for line in INTRODUCTION.strip().splitlines())
QUESTION = "Which genes change most clearly between late pregnancy and lactation?"
BY_P_VALUE = "the 20 genes with the smallest P values"
RISE_MOST = "the 20 genes that rise most, by logFC, among the genes that pass"
FOUND = "## What I found"
LUMINAL_TEXT = re.search(r"For example: `(Of the 1,610 genes that pass, .*?)`", PAGE)[1]
BASAL_TEXT = "Of the 274 genes that pass, 115 are higher in lactation. Igfbp6 changes most clearly. In luminal cells it was 941 of 1,610 genes, and only Csn1s2b is in both lists of 20."
OVERCLAIM = " So basal cells change less."  # what a reader may well write, and corrects in step 6.4
PROMPT = re.search(r"with this one: `(Not written yet\..*?)`", PAGE)[1]
FINAL_TEXT = "Of the 274 genes that pass, 115 are higher in lactation. Among them, Csn1s2b rises most, followed by Tnni2 and 2610028H24Rik. Some of the Csn1s2b may come from luminal cells."


def links(step):
    """The links that the page gives in this step."""
    text = PAGE.split(f'<a id="{step}"></a>')[1].split("```text")[1].split("```")[0]
    return text.split()


def server(*args):
    done = subprocess.run(["uv", "run", str(REPO / "scripts/galaxy/server.py"), *args], capture_output=True, text=True)
    if done.returncode:
        sys.exit(f"error: the server isn't ready, so nothing was replayed:\n{done.stdout}{done.stderr}")
    return done.stdout


class Guide(Replay):
    """The steps of the guide. Each method is one section."""

    def __init__(self, galaxy, broken=None, images=None, every_step=False, recovery=False, failed_download=False):
        super().__init__(SLUG, galaxy, images, every_step)
        self.broken, self.recovery, self.center = broken, recovery, galaxy.center
        self.failed_download = failed_download
        self.page.set_default_timeout(120_000)  # Galaxy sometimes answers nothing for a minute: see docs/GALAXY_SERVER.md
        self.api = Galaxy(galaxy.account["url"], galaxy.account["api_key"])

    # Finding things

    @staticmethod
    def only(name):
        return re.compile(rf"^\s*{re.escape(name)}\s*$")

    def icon(self, name, within=None):
        """A button that shows its name only when the pointer is on it. Galaxy keeps the name in one of several places."""
        name, within = self.label(name), within or self.page
        return within.get_by_role("button", name=name, exact=True).or_(within.locator(f'[title="{name}"], [data-title="{name}"], [aria-label="{name}"]')).locator("visible=true")

    def activity(self, name):
        """The bar on the left."""
        self.page.locator(".activity-item").filter(has_text=self.only(self.label(name))).locator("visible=true").first.click()
        self.page.wait_for_timeout(1000)

    def button(self, name, within=None):
        # Galaxy puts the text for the pointer inside the button too: "Run Tool Run tool: Cut (1.0.2)"
        name, within = re.compile(rf"^\s*{re.escape(self.label(name))}(\s+[A-Z].*)?\s*$"), within or self.center
        # Some of its buttons are links
        return within.get_by_role("button", name=name).or_(within.get_by_role("link", name=name)).locator("visible=true")

    # The history

    def size(self, name):
        """(lines, columns) of an item, which a reader sees after a click on its name."""
        item = self.galaxy.item(name)
        item.locator(".content-title").click()
        shown = item.get_by_text(re.compile(r"[\d,]+ lines")).first
        shown.wait_for()
        text = " ".join(item.inner_text().split())
        item.locator(".content-title").click()
        columns = re.search(r"([\d,]+) columns", text)
        return tuple(int(x.replace(",", "")) for x in (re.search(r"([\d,]+) lines", text)[1], columns[1] if columns else "0"))

    def has_size(self, name, *wanted):
        found = self.size(name)[: len(wanted)]
        assert found == wanted, f"{name} has {found} lines and columns, and the page says {wanted}"

    def view(self, name):
        item = self.galaxy.item(name)
        item.locator('button[title="View"], [data-title="View"], [aria-label="View"]').first.click()
        self.page.wait_for_timeout(1500)

    def rows(self, name):
        """What the table in the middle shows after a click on the eye icon, without the row of headers."""
        self.view(name)
        table = self.center.locator("table").locator("visible=true").first
        # Galaxy can draw the table again while we read. So read all of it at once, and again if a row is empty
        for _ in range(10):
            table.locator("tbody tr").nth(1).wait_for()
            found = table.evaluate("t => [...t.querySelectorAll('tbody tr')].slice(0, 25).map(r => [...r.querySelectorAll('td, th')].map(c => c.innerText.trim().split(/\\s+/).join(' ')))")
            if len(found) > 1 and all(found):
                break
            self.page.wait_for_timeout(500)
        else:
            raise AssertionError(f"the table of {name} has empty rows: {found[:3]}")
        return found[1:] if re.match(r"ENTREZID|SYMBOL|GroupBy", found[0][0]) else found

    def rename(self, name, new):
        self.icon("Edit attributes", self.galaxy.item(name)).first.click()
        box = self.center.get_by_label(self.label("Name"), exact=True).first
        box.wait_for()
        self.page.wait_for_timeout(800)  # the form fills itself in after it appears
        box.fill(new)
        self.button("Save").first.click()
        self.galaxy.item(new).wait_for()

    def upload(self, names, urls, again=False):
        """Paste the links and look at the table of files. A click on Upload closes the panel if it is open."""
        card = self.page.get_by_text(self.label("Paste Links/URLs"), exact=True).locator("visible=true").first
        is_open = card.count()
        assert again or not is_open, "the panel is open already, so the click on Upload closes it, and the page doesn't say so"
        if not is_open:  # after a failed download, the page says to look first
            self.activity("Upload")
        card.click()
        self.page.get_by_label("Paste URLs").fill("\n".join(urls))
        self.page.get_by_role("button", name=self.label("Add URLs"), exact=True).click()
        rows = self.page.locator("[data-test-id^='upload-row-'][data-test-id$='-name']")
        rows.first.wait_for()
        assert rows.count() == len(names), f"the table has {rows.count()} rows, not {len(names)}"
        assert self.page.get_by_text(self.only("Name")).locator("visible=true").count(), "the table has no column called Name"

    def new_history(self):
        self.open_history()
        self.icon("Create new history").first.click()
        self.page.wait_for_timeout(1500)
        self.label("Edit"), self.label("Save")
        self.galaxy.name_history(checks.HISTORY)

    def first_try(self, step):
        """The page's links. With --failed-download, the last one is an address that fails."""
        return [*links(step)[:-1], TOO_SLOW] if self.failed_download else links(step)

    def name_files(self, names, urls, again=False):
        """Name the files and start. If a download fails, do once what the box in the step says."""
        rows = self.page.locator("[data-test-id^='upload-row-'][data-test-id$='-name']")
        for number, name in enumerate(names):
            row = rows.nth(number)
            box = row if row.evaluate("e => e.tagName") == "INPUT" else row.locator("input").first
            box.fill(name)
            box.press("Tab")
        self.page.get_by_role("button", name=self.label("Start"), exact=True).click()
        for name in names:
            try:
                self.galaxy.wait_until_done(name)
            except AssertionError as problem:
                if "turned red" not in str(problem):
                    raise
                return self.fetch_again(name, names, urls, again)
            self.has_size(name, 15805)

    def fetch_again(self, name, names, urls, again):
        """In step 1.3 with a new history, because a deleted item would still take the name of an input in step 4.1."""
        with self.aside():
            item = self.galaxy.item(name)
            item.locator(".content-title").first.click()
            self.page.wait_for_timeout(3000)
            look = " ".join(item.inner_text().split())
            reason = re.search(r"Failed to fetch url.{0,60}", look)
            assert reason, f"{name} turned red, and not because of its download: {look}"
            if again:
                self.blocked = True
                raise AssertionError(f"the download of {name} failed twice, which says nothing about the page: {reason[0]}")
            wait = 20 if self.failed_download else 180
            self.note(f"The download of {name} failed{' on purpose' if self.failed_download else ''} ({reason[0]}). {'Started again in a new history' if self._now == 's1.3' else 'Deleted the red item and uploaded the file again'} after {wait} s, as the page says.")
            if self._now == "s1.3":
                self.galaxy.name_history("Failed download")
            else:
                self.icon("Delete", item).first.click()
                item.wait_for(state="hidden")
            self.page.wait_for_timeout(wait * 1000)
            if self._now == "s1.3":
                self.new_history()
            self.upload(names, urls, again=True)
            self.name_files(names, urls, again=True)

    # Tool forms

    def setting(self, label):
        """The part of a form with this label. The label of a setting that opens others is the header of a box."""
        self.label(label)
        field = self.center.locator(f'.ui-form-field[data-label="{label}"]')
        box = self.center.locator(".ui-portlet-section").filter(has=self.page.locator(":scope > .portlet-header").filter(has_text=self.only(label)))
        found = field.or_(box).last
        found.wait_for()
        return found

    def choose(self, label, option, names_option=False):
        """names_option: the page prints the option in bold, so it is a label too."""
        if names_option:
            self.label(option)
        found = self.setting(label)
        found.locator(".multiselect").first.click()
        # A dataset has its number in front
        found.locator("[role=option], .multiselect__option").locator("visible=true").filter(has_text=re.compile(rf"^\s*(\d+:\s*)?{re.escape(option)}\s*$")).first.click()
        self.page.wait_for_timeout(500)

    def choose_result(self, label, start):
        """Choose "the item that starts with …"."""
        found = self.setting(label)
        found.locator(".multiselect").first.click()
        found.locator("[role=option], .multiselect__option").locator("visible=true").filter(has_text=re.compile(rf"^\s*\d+:\s*{re.escape(start)}")).first.click()
        self.page.wait_for_timeout(500)

    def fill(self, label, text):
        self.setting(label).locator("input:not([type=checkbox]), textarea").first.fill(text)
        self.page.wait_for_timeout(300)

    def switch_on(self, label):
        found = self.setting(label)
        box = found.locator("input[type=checkbox]").first
        assert not box.is_checked(), f"{label} is on already"
        found.locator("label").last.click()
        self.page.wait_for_timeout(300)
        assert box.is_checked(), f"{label} is still off"

    def open_tool(self, search, name, rest, version):
        """name is the bold part of the tool's title, and rest what comes after it: many tools are called Filter."""
        title = r"\s+".join(map(re.escape, f"{self.label(name)} {rest}".split()))
        self.galaxy.open_tool(search, re.compile(rf"^\s*{title}"))
        self.center.get_by_text(re.compile(rf"Version {re.escape(version)}\)")).first.wait_for()

    def run_tool(self, start, new_name=None):
        """Run the tool, wait for its result, and rename it if the page says so. Returns the name of the result."""
        self.button("Run Tool").first.click()
        made = re.compile(rf"{re.escape(start)} on .*")
        self.galaxy.wait_until_done(made)
        if new_name and "Edit attributes" in self.labels(self._now):
            self.rename(made, new_name)
        elif new_name:  # "Later steps rename results in the same way", so step 2.1 holds the labels
            with self.aside():
                self.rename(made, new_name)
        return new_name or made

    # The notebook and the reports

    def cell(self, kind, dataset=None):
        """Insert a cell after the last one."""
        first = self.center.get_by_text("Insert a new cell")
        if first.count():
            self.label("Insert a new cell")
            first.first.click()
        else:
            # Step 3.4 only says "add one more cell", because step 3.3 told readers how
            with contextlib.nullcontext() if "Insert Cell Below" in self.labels(self._now) else self.aside():
                self.icon("Insert Cell Below", self.center).last.click()
        self.page.locator(".cell-option").filter(has=self.page.locator(".font-weight-bold").filter(has_text=self.only(self.label(kind)))).locator("visible=true").first.click()
        if not dataset:
            self.center.locator(".ace_editor").last.wait_for()
            return
        self.center.get_by_text(self.label("Select a History Dataset Id:")).last.wait_for()
        missing = self.center.get_by_text(re.compile(r"Missing\s+history_dataset_id")).locator("visible=true")
        missing.first.wait_for()  # the page says that this is normal until a dataset is chosen
        chooser = self.center.locator(".multiselect").locator("visible=true").last
        chooser.click()
        if self.phone:  # its page says so, because the cell cuts off a long list
            self.page.keyboard.type(dataset.split()[0])
            self.page.wait_for_timeout(500)
        chooser.locator("[role=option], .multiselect__option").locator("visible=true").filter(has_text=re.compile(re.escape(dataset))).first.click()
        missing.first.wait_for(state="hidden")
        self.page.wait_for_timeout(2000)

    def write_cell(self, text):
        box = self.center.locator(".ace_editor").last
        box.locator(".ace_content").click()
        if self.phone:
            self.replace_by_touch(box, text)
        else:
            self.page.keyboard.press("Control+a")
            self.page.keyboard.insert_text(text)
        self.page.wait_for_timeout(600)

    def replace_by_touch(self, box, text):
        """The box has a menu of its own for fingers, behind three dots. Step 3.4 only says "replace its text", because step 3.2 told readers how."""
        self.page.evaluate("text => navigator.clipboard.writeText(text)", text)
        with contextlib.nullcontext() if "Select All" in self.labels(self._now) else self.aside():
            for name in ("Select All", "Paste"):
                box.locator(".ace_mobile-menu").get_by_text("...", exact=True).click()
                box.locator(".ace_mobile-menu").get_by_text(self.label(name), exact=True).click()
                self.page.wait_for_timeout(300)
        assert box.locator(".ace_line").first.inner_text().strip() == text.splitlines()[0], "the text wasn't replaced"

    def save_is_cut_off(self):
        """Whether the right edge of the middle hides a part of the button."""
        with self.aside():
            button, middle = self.button("Save").last.bounding_box(), self.center.bounding_box()
        return button["x"] + button["width"] > middle["x"] + middle["width"]

    def save_page(self):
        self.button("Save").last.click()
        self.center.get_by_text("Unsaved", exact=True).wait_for(state="detached")

    @property
    def report_text(self):
        """The report as plain text."""
        return self.center.locator("textarea").locator("visible=true").first

    def change_report(self, change):
        old = self.report_text.input_value()
        new = change(old)
        assert new != old, "the text didn't change"
        self.report_text.fill(new)
        self.page.wait_for_timeout(600)
        return new

    @staticmethod
    def new_ending(text):
        """Replace everything below "What I found"."""
        def change(old):
            assert old.count(FOUND) == 1, f"the report has {old.count(FOUND)} times {FOUND!r}"
            return old[: old.index(FOUND)] + f"{FOUND}\n\n{text}\n"
        return change

    # Workflows

    def open_run_form(self):
        self.activity("Workflows")
        self.icon("Run workflow", self.card()).first.click()
        for name in (checks.TABLE, checks.COUNTS):
            self.input(name).wait_for()

    def card(self):
        found = self.center.locator(".g-card").filter(has_text=checks.WORKFLOW).first
        found.wait_for()
        return found

    def input(self, name):
        return self.center.locator(f'[data-label="{name}"]').first

    def chosen(self, name):
        """The dataset that this input shows, without its number."""
        return re.sub(r"^\d+:\s*", "", self.input(name).locator(".multiselect").first.inner_text().strip().splitlines()[0])

    def check_filled_in(self):
        """The page says: the newest file is in both inputs, and each has a green tick."""
        found = [self.chosen(name) for name in (checks.TABLE, checks.COUNTS)]
        assert found == [BASAL_TABLE] * 2, f"Galaxy filled in {found}, and the page says that both hold the newest file"
        ticks = self.center.locator(".form-element-header-badge.populated").count()
        assert ticks == 2, f"{ticks} inputs have a green tick"

    def choose_input(self, name, dataset):
        found = self.input(name)
        found.locator(".multiselect").first.click()
        found.locator("[role=option], .multiselect__option").locator("visible=true").filter(has_text=re.compile(rf"^\s*\d+:\s*{re.escape(dataset)}\s*$")).first.click()
        self.page.wait_for_timeout(500)
        assert self.chosen(name) == dataset, f"{name} holds {self.chosen(name)}"

    def choose_counts(self):
        self.choose_input(checks.COUNTS, checks.COUNTS)
        assert self.chosen(checks.TABLE) == BASAL_TABLE, f"{checks.TABLE} holds {self.chosen(checks.TABLE)}"

    def start_run(self):
        """Settings, Run Workflow, and wait for the last job."""
        new_history = self.page.get_by_text(self.label("Send results to a new history")).locator("visible=true")
        cog = self.icon("Workflow Run Settings", self.center).first
        if not new_history.count():
            cog.click()
            new_history.first.wait_for()
        switch = self.center.locator("input[type=checkbox]").first
        if not switch.is_checked():
            new_history.first.click()
        assert switch.is_checked(), "the results would go to the same history"
        self.button("Run Workflow").first.click()
        self.page.wait_for_url(re.compile(r"/invocations/"))
        done, end = self.center.get_by_text("8 of 8 jobs complete.").first, time.time() + 900
        while not done.count():
            assert time.time() < end, "the run didn't finish in 15 minutes"
            failed = self.center.get_by_text(re.compile(r"\d+ jobs? (failed|errored|in error)|error in \d+ jobs?", re.I))
            assert not failed.count(), f"the run failed: {failed.first.inner_text()}"
            self.page.wait_for_timeout(1500)

    @property
    def invocation(self):
        return re.search(r"/invocations/(\w+)", self.page.url)[1]

    def open_report(self):
        self.center.get_by_text(self.label("Report"), exact=True).first.click()
        self.center.locator("img").last.wait_for()
        self.page.wait_for_timeout(2500)

    def names_below_heatmap(self):
        """They are part of a picture, which a script can't read. Look them up in the table that was drawn."""
        picture = self.api.get(f"invocations/{self.invocation}")["outputs"][checks.HEATMAP]["id"]
        drawn = self.api.get(f"jobs/{self.api.get(f'datasets/{picture}')['creating_job']}")["inputs"]["input1"]["id"]
        return self.api.text(drawn).splitlines()[0].split("\t")[1:]

    def shown_inputs(self):
        """The tab Inputs of a run: {name of the input: name of the dataset}, without the dataset's number."""
        rows = self.center.locator("table").locator("visible=true").first.locator("tr").filter(has=self.page.locator("td"))
        rows.nth(1).wait_for()
        self.center.get_by_text("Loading dataset").first.wait_for(state="detached")
        cells = [[" ".join(cell.split()) for cell in row.locator("td").all_inner_texts()] for row in rows.all()]
        return {name: re.sub(r"^\d+: *", "", dataset) for name, dataset in cells}

    def shown_counts(self):
        """The first table of a report: {"False": "159", "True": "115"}."""
        table = self.center.locator("table").locator("visible=true").first
        table.get_by_text("True", exact=True).first.wait_for()
        rows = [[" ".join(cell.split()) for cell in row.locator("td, th").all_inner_texts()] for row in table.locator("tr").all()]
        return {row[0]: row[1] for row in rows if row[0] in ("False", "True")}

    def shown_genes(self):
        """The genes in the second table of a report."""
        table = self.center.locator("table").locator("visible=true").nth(1)
        table.locator("tr").nth(20).wait_for(state="attached")
        rows = [row.locator("td, th").all_inner_texts() for row in table.locator("tr").all()]
        return [row[1].strip() for row in rows if len(row) > 7 and re.fullmatch(r"\d+", row[0].strip()) and not re.fullmatch(r"\d+", row[1].strip())]

    def check_report(self, genes):
        counts = self.shown_counts()
        assert counts == {"False": "159", "True": "115"}, f"the first table shows {counts}"
        found = self.shown_genes()
        assert found == genes, f"the second table shows {found}"

    # The guide

    def meet_the_data(self):
        with self.step("s1.1"):
            self.new_history()
        with self.step("s1.2"):
            self.upload([checks.COUNTS, checks.TABLE], self.first_try("s1.2"))
        with self.step("s1.3"):
            self.label("Name")
            self.name_files([checks.COUNTS, checks.TABLE], links("s1.2"))
        with self.step("s1.4"):
            self.icon("View", self.galaxy.item(checks.TABLE)).first.wait_for()
            first = self.rows(checks.TABLE)[0]
            assert first[1] == "Csn1s2b" and first[3].startswith("-8.6"), f"the first row is {first}"

    def find_the_genes(self):
        with self.step("s2.1"):
            self.open_tool("filter", "Filter", "data on any column", "1.1.1")
            self.choose("Filter", checks.TABLE)
            self.fill("With following condition", "c8<0.01")
            self.fill("Number of header lines to skip", "1")
            self.run_tool("Filter", SIGNIFICANT)
            self.has_size(SIGNIFICANT, 1611)
        with self.step("s2.2"):
            self.open_tool("compute", "Compute", "on rows", "2.1+galaxy0")
            self.choose("Input file", SIGNIFICANT)
            if self.broken == "no-header":
                self.label("Insert Expressions"), self.label("The new column name"), self.label("Yes"), self.label("Input has a header line with column names?")
            else:
                self.choose("Input has a header line with column names?", "Yes", names_option=True)
                assert not self.center.locator('[data-label="Add expression"]').locator("visible=true").count(), "Add expression didn't disappear"
                self.button("Insert Expressions").click()
            self.fill("Add expression", "c4<0")
            if self.broken != "no-header":
                self.fill("The new column name", "Higher in lactation")
            computed = self.run_tool("Compute")
            self.has_size(computed, 1611, 9)
            first = self.rows(computed)[0]
            assert (first[1], first[8]) == ("Csn1s2b", "True"), f"the first row is {first}"
        with self.step("s2.3"):
            self.open_tool("datamash", "Datamash", "", "1.9+galaxy1")
            self.choose_result("Input tabular dataset", "Compute")
            self.fill("Group by fields", "9")
            for name in ("Sort input", "Input file has a header line", "Print header line"):
                self.switch_on(name)
            self.choose("Type", "count", names_option=True)
            self.choose("On column", "Column: 9", names_option=True)
            self.run_tool("Datamash", checks.DIRECTION)
            found = self.rows(checks.DIRECTION)
            assert found == [["False", "669"], ["True", "941"]], f"the table shows {found}"
        with self.step("s2.4"):
            self.open_tool("sort", "Sort", "data in ascending or descending order", "1.2.0")
            self.choose("Sort Dataset", SIGNIFICANT)
            self.choose("on column", "Column: 7", names_option=True)
            if self.broken == "sort-defaults":
                for name in ("with flavor", "General numeric sort", "everything in", "Ascending order"):
                    self.label(name)
            else:
                self.choose("with flavor", "General numeric sort", names_option=True)
                self.choose("everything in", "Ascending order", names_option=True)
            self.fill("Number of header lines to skip", "1")
            found = [row[1] for row in self.rows(self.run_tool("Sort"))[:3]]
            assert found == LUMINAL["top"][:3], f"the first three genes are {found}"
        with self.step("s2.5"):
            self.open_tool("select first", "Select first", "lines from a dataset", "1.0.2")
            self.fill("Select first", "20")
            self.choose_result("from", "Sort")
            self.switch_on("Dataset has a header")
            self.run_tool("Select first", checks.TOP)
            self.has_size(checks.TOP, 21)
            found = [row[1] for row in self.rows(checks.TOP)]
            assert found == LUMINAL["top"] and found[-1] == "Scd1", f"the genes are {found}"
        with self.step("s2.6"):
            self.open_tool("join two datasets", "Join two Datasets", "side by side", "2.1.3")
            self.choose("Join", checks.TOP)
            self.choose("using column", "Column: 1", names_option=True)
            self.choose("with", checks.COUNTS)
            self.choose("and column", "Column: 1", names_option=True)
            wanted, header = self.label("No"), self.setting("Keep the header lines").locator(".multiselect").first.inner_text().strip().splitlines()[0]
            assert header == wanted, f"Keep the header lines is on {header}, and the page says No"
            self.has_size(self.run_tool("Join two Datasets"), 21, 23)
        with self.step("s2.7"):
            self.open_tool("cut", "Cut", "columns from a table", "1.0.2")
            self.fill("Cut columns", "c2,c12-c23")
            self.choose_result("From", "Join two Datasets")
            cut = self.run_tool("Cut")
            self.has_size(cut, 21, 13)
            self.view(cut)
            for name in ("SYMBOL", "MCL1.DG", "MCL1.LF"):
                self.center.get_by_text(name, exact=True).first.wait_for()
        with self.step("s2.8"):
            self.open_tool("heatmap2", "heatmap2", "", "3.3.0+galaxy0")
            self.choose_result("Input should have column headers - these will be the columns that are plotted and row names.", "Cut")
            self.choose("Compute z-scores prior to clustering", "Compute on rows", names_option=True)
            self.choose("Enable data clustering", "No", names_option=True)
            self.choose("Type of colormap to use", "Gradient with 3 colors", names_option=True)
            self.choose("Output format", "PNG", names_option=True)
            self.run_tool("heatmap2", checks.HEATMAP)
            self.view(checks.HEATMAP)
            picture = self.center.locator("img").locator("visible=true").last
            picture.wait_for()
            self.page.wait_for_function("e => e.complete && e.naturalWidth > 100", arg=picture.element_handle())
            self.screenshot(picture, pad=0)

    def write_the_notebook(self):
        with self.step("s3.1"):
            self.galaxy.show_history()
            self.icon("Galaxy Notebooks").first.click()
            self.center.get_by_text("Untitled Notebook").first.wait_for()
            for name in ("Text", "Editor"):
                self.center.get_by_text(self.label(name), exact=True).first.wait_for()
            self.center.get_by_text("Editor", exact=True).first.click()
            self.center.get_by_text("Insert a new cell").first.wait_for()
            if not self.phone:
                tools, history = self.label("Tools"), self.label("History")
                assert self.page.get_by_role("button", name=history, exact=True).locator("visible=true").count(), "no button History"
            if self.save_is_cut_off():  # Playwright would scroll sideways to it, and a reader may not
                assert not self.phone, "Save is cut off, and the phone page has no way round it"
                self.activity(tools)
                assert not self.save_is_cut_off(), "in a window as narrow as this, readers close the history too. The replay can't"
        with self.step("s3.2"):
            self.cell("Heading 1")
            assert "# Heading 1" in self.center.locator(".ace_editor").last.inner_text(), "the box doesn't hold # Heading 1"
            self.write_cell(INTRODUCTION)
            self.center.get_by_role("heading", name="Pregnancy to lactation").first.wait_for()
            for word in ("Question:", "Data:", "Genes:", "Samples:"):
                self.center.locator("strong", has_text=word).first.wait_for()
        with self.step("s3.3"):
            self.cell("Embedded Dataset as Table", checks.DIRECTION)
            self.cell("Embedded Dataset as Table", checks.TOP)
            self.cell("Image", checks.HEATMAP)
            self.center.locator("img").last.wait_for()
            assert self.shown_counts() == {"False": "669", "True": "941"}, f"the first table shows {self.shown_counts()}"
            assert self.shown_genes() == LUMINAL["top"], f"the second table shows {self.shown_genes()}"
            numbers = self.center.locator("table").locator("visible=true").first.locator("tr").first.locator("th, td").all_inner_texts()
            assert [x.strip() for x in numbers] == ["0", "1"], f"above the first table is {numbers}"
        with self.step("s3.4"):
            self.cell("Heading 2")
            self.write_cell(f"{FOUND}\n\n{LUMINAL_TEXT}")
            self.center.get_by_text("Unsaved", exact=True).first.wait_for()
            assert not self.save_is_cut_off(), "Save is cut off, although step 3.1 made room"
            self.save_page()
            self.center.get_by_role("heading", name="What I found").first.wait_for()

    def extract(self):
        with self.step("s4.1"):
            self.button("Extract Workflow").first.click()
            cards = self.center.locator(".workflow-extraction-list .g-card")
            cards.nth(9).wait_for()
            assert cards.count() == 10, f"{cards.count()} boxes"
            assert all(card.locator("input[type=checkbox]").first.is_checked() for card in cards.all()), "a box has no tick"
            kinds = [cards.filter(has_text=kind).count() for kind in ("Input Dataset", "Workflow Step")]
            assert kinds == [2, 8], f"{kinds[0]} are called Input Dataset and {kinds[1]} Workflow Step"
            self.center.get_by_text("Loading dataset").first.wait_for(state="detached")
            self.screenshot(cards.first, cards.nth(3 if self.phone else 4), pad=5)
        with self.step("s4.2"):
            self.center.get_by_placeholder("Please provide a name for the workflow").fill(checks.WORKFLOW)
            self.button("Create Workflow").click()
            self.page.wait_for_url(re.compile(r"/workflows/edit"))
            self.page.locator(".workflow-node").nth(9).wait_for()
            assert self.page.locator(".workflow-node").count() == 10, "the editor doesn't show ten boxes"
            self.leave_editor()

    def sees_save_icon(self):
        """At 1280x800 the bar cuts off the word Save, and Playwright scrolls to it by itself. A reader needs the icon."""
        icon = self.page.locator(".activity-item").filter(has_text=self.only(self.label("Save"))).locator("visible=true").first.locator("svg").first
        expect(icon, "the disk icon of Save is out of sight in the bar on the left").to_be_in_viewport(ratio=0.75)

    def save_workflow(self):
        unsaved = self.page.get_by_text("Unsaved", exact=True).locator("visible=true")
        unsaved.first.wait_for()
        self.activity("Save")
        unsaved.first.wait_for(state="detached")

    def leave_editor(self):
        self.activity("Exit")
        self.page.wait_for_url(re.compile(r"/workflows/list"))

    def ask_basal(self):
        wrong = self.recovery or self.broken == "inputs-as-filled"
        with self.step("s5.1"):
            self.upload([BASAL_TABLE], self.first_try("s5.1"))
            self.name_files([BASAL_TABLE], links("s5.1"))
        with self.step("s5.2"):
            self.open_run_form()
        with self.step("s5.3"):
            self.check_filled_in()
            self.icon("View currently selected", self.input(checks.COUNTS)).first.wait_for()
            if wrong:
                self.note("Left both inputs as Galaxy filled them, on purpose.")
            else:
                self.choose_counts()
            if self.broken == "luminal-again":
                self.choose_input(checks.TABLE, checks.TABLE)
        with self.step("s5.4"):
            self.start_run()
        with self.step("s5.5"):
            self.open_report()
            self.leaves_route("reads the names below the heatmap from the table that was drawn, because they are part of a picture")
            names = self.names_below_heatmap()
            if self.recovery:
                assert names[:3] == ["logFC", "AveExpr", "t"], f"the page says logFC, AveExpr and t, and the names are {names}"
                self.check_report(BASAL["top"])  # "both tables are right"
                self.recover()
                names = self.names_below_heatmap()
            self.center.get_by_text(self.label("Inputs"), exact=True).first.click()
            inputs = self.shown_inputs()
            self.open_report()
            assert names == SAMPLES, f"the names below the heatmap are {names}, and the tab Inputs shows {inputs}"
            try:
                self.check_report(BASAL["top"])
            except AssertionError as problem:
                raise AssertionError(f"{problem}, and the tab Inputs shows {inputs}") from problem
            assert inputs == {checks.COUNTS: checks.COUNTS, checks.TABLE: BASAL_TABLE}, f"the tab Inputs shows {inputs}"
            old = self.center.get_by_text(LUMINAL_TEXT)
            old.first.wait_for()  # the question asks readers to find it
            picture = self.center.locator("img").last
            picture.scroll_into_view_if_needed()
            heading = self.center.get_by_role("heading", name="What I found").last
            heading.scroll_into_view_if_needed()
            self.page.wait_for_timeout(500)
            # Without the text below: readers have to find the wrong sentences themselves
            top = self.center.get_by_text("Runtime Report").first.bounding_box()["y"] - 14
            panel = self.center.bounding_box()
            if self.phone:  # the title of the page is too far up
                top = picture.bounding_box()["y"] - 10
            self.screenshot(box={"x": panel["x"], "y": top, "width": panel["width"], "height": heading.bounding_box()["y"] - 14 - top})

    def recover(self):
        """What the box "Likely mistake" says: steps 5.2 to 5.4 again, with the right second input."""
        self.note("Saw logFC below the heatmap and followed the page's recovery.")
        first = self.invocation
        with self.aside():
            self.center.get_by_role("button", name="Rerun").first.wait_for()  # the button the page warns about
            self.open_run_form()
            self.check_filled_in()
            self.choose_counts()
            self.start_run()
            assert self.invocation != first, "this is still the first run"
            self.open_report()

    def make_it_true(self):
        with self.step("s6.1"):
            self.label("Report")
            counts, genes = self.shown_counts(), self.shown_genes()  # what readers write down before the tables disappear
            noted = f"Of the {int(counts['False']) + int(counts['True'])} genes that pass, {counts['True']} are higher in lactation. {genes[0]} changes most clearly."
            assert BASAL_TEXT.startswith(noted), f"the report shows: {noted}"
            self.edit_report()
            assert not self.center.locator("table").locator("visible=true").count(), "the tables are still there, and the page says that they disappear"
            shows = re.findall(r"^history_dataset_as_table\(", self.report_text.input_value(), re.M)
            assert len(shows) == 2, f"{len(shows)} lines start with history_dataset_as_table"
        with self.step("s6.2"):
            self.change_report(lambda old: old.replace(f"{FOUND}\n", f"{FOUND}\n\n{BASAL_TEXT}{OVERCLAIM}\n"))
            assert LUMINAL_TEXT in self.report_text.input_value(), "the old sentences are gone already"
        with self.step("s6.3"):
            if self.broken != "old-sentences":
                self.change_report(self.new_ending(BASAL_TEXT + OVERCLAIM))
            self.save_page()
            self.button("Preview").first.click()
            with self.turned():
                self.center.get_by_text(BASAL_TEXT).first.wait_for()
                self.center.locator("img").last.wait_for()
                self.check_report(BASAL["top"])
                self.found_text()
                if self.images and self.phone:
                    self.page.screenshot(path=self.images / "sideways-s6.3.png")
            # The question after this step prints the 20 luminal names, because readers had only a picture of them
            assert re.search(r"The luminal names, from A to Z, are (.*)\.\n", PAGE)[1].replace(" and ", ", ").split(", ") == sorted(LUMINAL["top"], key=str.lower), "the page prints other luminal names"
        with self.step("s6.4"):
            if not self.phone:  # there the panel covers the card, so nobody has both open
                self.from_the_preview()
            self.button("Edit").last.click()
            self.report_text.wait_for()
            self.change_report(lambda old: old.replace(OVERCLAIM, ""))
            self.save_page()
        with self.step("s6.5"):
            self.button("This Invocation's Reports").first.click()
            with self.turned():
                self.open_copy()
                saved = self.found_text()
            self.open_report()
            assert LUMINAL_TEXT in self.found_text(), "the Report page doesn't show the old sentences, and the page says it does"
            self.button("View Existing Reports").first.click()
            with self.turned():
                self.open_copy()
                assert self.found_text() == saved, "the two ways lead to different reports"
            assert OVERCLAIM.strip() not in saved, f"the saved copy still says{OVERCLAIM}"
            unnamed = [s for s in re.split(r"(?<=[.!?])\s+", saved) if re.search(r"1,610|941", s) and "luminal" not in s]
            assert not unnamed, f"below What I found, these sentences don't name the luminal cells: {unnamed}"
        with self.step("s6.6"):
            self.edit_workflow()
            self.activity("Report")
            text = self.change_report(self.new_ending(PROMPT))
            assert len(re.findall(r"^history_dataset_as_\w+\(output=", text, re.M)) == 3, "the three lines that show results aren't there"
        with self.step("s6.7"):
            if not self.phone:  # its page says to swipe the bar
                self.sees_save_icon()
            self.save_workflow()
            self.leave_editor()

    def turned(self):
        """Upright, an edited report and the list of them look empty on a phone, as its page says."""
        return self.galaxy.sideways() if self.phone else contextlib.nullcontext()

    def from_the_preview(self):
        """Step 6.5 for a reader who has nothing to change in 6.4, with the Tools panel open. That makes the card narrow in a small window."""
        with self.aside():
            closed = not self.page.get_by_placeholder("search tools").is_visible()
            if closed:
                self.activity("Tools")
            self.page.get_by_placeholder("search tools").wait_for()
            self.button("This Invocation's Reports").first.click()
            self.open_copy()
            assert BASAL_TEXT in self.found_text(), "the way from the preview doesn't lead to the corrected report"
            if closed:
                self.activity("Tools")

    def open_copy(self):
        """The corrected report, from the list of edited reports. On a narrow card Galaxy shows the eye without its word."""
        self.center.get_by_text("Edited Invocation Reports").first.wait_for()
        name = self.label("View")
        self.press_eye(name)
        self.center.locator("img").last.wait_for()

    def press_eye(self, name):
        eye = self.center.locator("button, a").filter(has=self.page.locator('svg[data-icon="eye"]')).locator("visible=true").first
        eye.wait_for()
        if not eye.get_by_text(name, exact=True).locator("visible=true").count():  # its pointer text is longer
            self.note(f"The button {name} showed only its eye.")
        eye.click()
        self.page.wait_for_timeout(500)

    def found_text(self):
        """What a shown report says below "What I found"."""
        heading = self.center.get_by_role("heading", name="What I found").last
        heading.wait_for()
        self.page.wait_for_timeout(500)
        assert self.galaxy.in_sight(heading.locator("xpath=following::p[1]")), "nobody can see the text below What I found"
        return " ".join(" ".join(heading.locator("xpath=following::p").locator("visible=true").all_inner_texts()).split())

    @contextlib.contextmanager
    def loaded_for_good(self):
        """Galaxy loads a new report twice, and a late answer replaces what was typed meanwhile, without a message. A script is fast enough for that."""
        loading, own = set(), re.compile(r"/api/pages/[0-9a-f]+(\?.*)?$")

        def begins(request):
            if own.search(request.url):
                loading.add(request)

        def ends(request):
            loading.discard(request)

        handlers = {"request": begins, "requestfinished": ends, "requestfailed": ends}
        for event, handler in handlers.items():
            self.page.on(event, handler)
        try:
            yield
            quiet = 0
            for _ in range(240):
                self.page.wait_for_timeout(250)
                quiet = 0 if loading else quiet + 1
                if quiet == 4:
                    return
            raise AssertionError("Galaxy is still loading the new report")
        finally:
            for event, handler in handlers.items():
                self.page.remove_listener(event, handler)

    def edit_report(self):
        with self.loaded_for_good():
            self.button("Edit").last.click()
            self.page.get_by_role("button", name=self.label("Create Report"), exact=True).click()
            self.report_text.wait_for()

    def final_task(self):
        """The 20 basal genes that rise most, as in "Check your answer"."""
        with self.task("Your turn"):
            self.edit_workflow()
            sort = self.page.locator(".workflow-node").filter(has=self.page.locator(".node-title", has_text=self.only("Sort")))
            sort.first.wait_for()
            sort.locator(".node-title").first.click()
            if self.phone:
                self.page.get_by_role("region", name="Selected step").get_by_role("button", name="Edit").click()
            column = self.setting("on column").locator("input:not([type=checkbox]), textarea").first
            assert column.input_value() == checks.P_VALUE, f"Sort uses column {column.input_value()}"
            column.fill(checks.CHANGE)
            column.press("Tab")
            self.page.wait_for_timeout(1500)  # Galaxy checks the new setting
            self.save_workflow()
            self.leave_editor()
            self.open_run_form()
            self.check_filled_in()
            self.choose_counts()
            self.start_run()
            self.open_report()
            assert self.names_below_heatmap() == SAMPLES, "the heatmap shows something else"
            self.check_report(BASAL["rise_most_in_lactation"])
            self.edit_report()
            basal = (QUESTION, "Which genes rise most from late pregnancy to lactation in basal cells?")
            self.change_report(lambda old: self.replaced(self.new_ending(FINAL_TEXT)(old), basal, (BY_P_VALUE, RISE_MOST)))
            self.save_page()
            # The report of the workflow too. Its text is for any kind of cell, so it doesn't name the basal cells
            self.edit_workflow()
            self.activity("Report")
            self.change_report(lambda old: self.replaced(old, (QUESTION, "Which genes rise most from late pregnancy to lactation?"), (BY_P_VALUE, RISE_MOST)))
            self.save_workflow()
            self.leave_editor()

    @staticmethod
    def replaced(text, *pairs):
        for was, now in pairs:
            assert was in text, f"the report doesn't say {was!r}"
            text = text.replace(was, now)
        return text

    def edit_workflow(self):
        self.activity("Workflows")
        self.button("Edit", self.card()).first.click()
        self.page.wait_for_url(re.compile(r"/workflows/edit"))
        self.page.locator(".workflow-node").nth(9).wait_for()

    def follow(self):
        self.meet_the_data()
        self.find_the_genes()
        self.write_the_notebook()
        self.extract()
        self.ask_basal()
        self.make_it_true()
        self.finish()
        self.final_task()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--screenshots", action="store_true")
    parser.add_argument("--record", metavar="RUN_ID")
    parser.add_argument("--recovery", action="store_true", help="leave both inputs as Galaxy fills them, then follow the page's recovery")
    parser.add_argument("--failed-download", action="store_true", help="give steps 1.2 and 5.1 an address that answers 504, then follow the page's recovery")
    parser.add_argument("--break", dest="broken", choices=BREAKS, help="; ".join(f"{k}: {v}" for k, v in BREAKS.items()))
    parser.add_argument("--window", default="1400x1000", help="size of the browser window (default: %(default)s)")
    parser.add_argument("--keep", type=Path, help="folder for the pictures and one of the whole window after each step")
    parser.add_argument("--phone", action="store_true", help="the phone page on an emulated phone, with the server that GFG_SERVER=phone starts")
    args = parser.parse_args()
    if args.phone:
        os.environ["GFG_SERVER"] = "phone"
        if args.window != parser.get_default("window") or args.broken:
            parser.error("--phone has a screen of its own, and goes without --break")
    folder = REPO / ("phone" if args.phone else "runs") / SLUG / ("runs" if args.phone else "") / (args.record or "")
    width, height = map(int, args.window.split("x"))
    if args.screenshots and (args.recovery or args.failed_download or args.window != parser.get_default("window")):
        parser.error("the guide's screenshots are taken at the default size and without the mistake")
    if args.record and folder.exists():
        parser.error(f"there is already a run {args.record}")
    if args.broken and (args.record or args.screenshots or args.recovery or args.failed_download):
        parser.error("--break is a test of the replay, so it goes with none of the others")
    commit = committed_page(SLUG, *([f"phone/{SLUG}/phone.yml"] if args.phone else [])) if args.record else None
    facts = json.loads(server("status"))
    account = server("new-account", "replay").strip().splitlines()[-1]
    results, failure, guide, state = [], None, None, None
    with tempfile.TemporaryDirectory(dir=REPO / ".cache") as work:
        images = args.keep or Path(work)
        images.mkdir(parents=True, exist_ok=True)
        try:
            with signed_in(account, scale=2, size={"width": width, "height": height}, phone=args.phone) as galaxy:
                guide = Guide(galaxy, args.broken, images, every_step=bool(args.keep), recovery=args.recovery, failed_download=args.failed_download)
                guide.follow()
        except AssertionError as problem:
            failure = str(problem)
            print(f"\nFAIL {failure}")
        if args.screenshots and not failure:  # all of them or none
            pictures = REPO / ("phone" if args.phone else "content/guides") / SLUG / "images"
            pictures.mkdir(exist_ok=True)
            for step in guide.steps.values():
                if step.get("screenshot"):
                    shutil.copy(images / step["screenshot"], pictures)
    if not failure:
        state = Capture(Galaxy.from_account(account), checks.TEXTS).everything()
        found = checks.run_checks(state, checks.STAGES)
        found.report()
        results = found.results
    if args.record and args.phone:
        write_phone_run(args.record, SLUG, facts, commit, results, guide, failure, state)
    elif args.record:
        write_run(folder, SLUG, facts, commit, results, guide, failure, state=state,
                  leaves_out=[*([f"The window was {args.window}."] if args.window != parser.get_default("window") else []),
                              *(["It first ran with both inputs as Galaxy fills them, and followed the page's recovery."] if args.recovery else []),
                              *(["In steps 1.2 and 5.1 it first gave an address that answers 504, on purpose, and followed the page's recovery."] if args.failed_download else [])],
                  graded_with=[x for stage in checks.STAGES for x in ("--stage", stage)])
        if failure and guide.failure_picture:
            (folder / "failure.png").write_bytes(guide.failure_picture)
        if state:
            (folder / "state.json").write_text(json.dumps(state, indent=1, ensure_ascii=False).replace(str(Path.home()), "~") + "\n")
    elif failure and guide and guide.failure_picture:
        picture = REPO / ".cache" / f"{SLUG}-replay-failure.png"
        picture.write_bytes(guide.failure_picture)
        print(f"The screen at that moment: {picture}")
    for step, found in guide.trouble.items() if guide else []:
        print(*(f"{step} {one['kind']}: {one['what']}" for one in found), sep="\n")
    for item in guide.off_route if guide else []:
        print(f"Not the reader's route in {item['step']}: {item['why']}")
    sys.exit(1 if failure or not results or not all(r["passed"] for r in results) else 0)


if __name__ == "__main__":
    main()
