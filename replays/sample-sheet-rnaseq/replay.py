#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.63.0", "pyyaml>=6"]
# ///
"""Repeat the RNA-seq guide in a browser, final task included, take its screenshot and check the result.

    uv run replays/sample-sheet-rnaseq/replay.py                  # a check only
    uv run replays/sample-sheet-rnaseq/replay.py --screenshots    # also replace the guide's screenshot
    uv run replays/sample-sheet-rnaseq/replay.py --record 2026-12-28-replay-1   # also write runs/sample-sheet-rnaseq/<id>/
    uv run replays/sample-sheet-rnaseq/replay.py --window 1280x800    # does it work on a small laptop?
    uv run replays/sample-sheet-rnaseq/replay.py --keyboard           # make each sheet with the keyboard only, where the page gives a way
    uv run replays/sample-sheet-rnaseq/replay.py --failed-download    # the first downloads fail, then follow the page's recovery
    uv run replays/sample-sheet-rnaseq/replay.py --stop-before s4.3   # the first half, without running the workflow
    uv run replays/sample-sheet-rnaseq/replay.py --break tab-on       # must fail: tests the replay itself

Needs the local Galaxy server (docs/GALAXY_SERVER.md). Makes its own fresh account, and runs the workflow three times.
Every label in a step comes from steps.yml, so a step fails if the page names something the screen doesn't show.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(REPO / "scripts/galaxy"), str(REPO / "evals/sample-sheet-rnaseq")]
import checks  # noqa: E402
from browser import Replay, committed_page, signed_in, write_phone_run, write_run  # noqa: E402
from capture import Capture  # noqa: E402
from playwright.sync_api import TimeoutError as PlaywrightTimeout  # noqa: E402
from state import Galaxy  # noqa: E402

SLUG = "sample-sheet-rnaseq"
GUIDE = REPO / "content/guides" / SLUG
PAGE = (GUIDE / "index.md").read_text()
INPUTS = ["Sample sheet of count tables", "Gene annotation", "DESeq2 design formula", "Reference level", "Gene to check the samples with",
          "Adjusted p-value threshold", "log2 fold change threshold", "Count tables have header"]  # fmt: skip
SECTION_1 = re.findall(r"^\| (SRR\d+) \| (.+?) \| `(\w+)` \| (\d) \|$", PAGE, re.M)  # the table that the reader copies from
ROWS = [(condition, replicate) for *_, condition, replicate in SECTION_1]
RESULTS = "Significantly differentially expressed genes"
BREAKS = {
    "tab-on": "the table filled in with Tab from cell to cell, which step 3.4 has to catch",
    "file-twice": "the first link pasted twice, which step 3.3 has to catch",
    "swapped-labels": "the labels of the two middle samples swapped, which step 5.1 has to catch",
    "renamed-twin": "the first link pasted twice and its name corrected by hand, which step 5.1 has to catch",
    "colleague-believed": "the colleague's sheet left as it is, which the checks have to catch",
}


TOO_SLOW = "https://httpbin.org/status/504"  # answers like a server that is too slow


class DownloadFailed(AssertionError):
    """A red item in the history whose text says that a file couldn't be fetched."""


class Stop(Exception):
    """The replay has come to the step it was told to stop before."""


def block(after, number=0):
    """A block of text to paste, from the page."""
    text = PAGE.split(after)[1].split("```text\n")[number + 1].split("```")[0]
    return "\n".join(re.sub(r"^(> ?|   )", "", line) for line in text.rstrip("> \n").splitlines())


def server(*args):
    done = subprocess.run(["uv", "run", str(REPO / "scripts/galaxy/server.py"), *args], capture_output=True, text=True)
    if done.returncode:
        sys.exit(f"error: the server isn't ready, so nothing was replayed:\n{done.stdout}{done.stderr}")
    return done.stdout


class Guide(Replay):
    """The steps of the guide. Each method is one section."""

    def __init__(self, galaxy, work, broken=None, images=None, every_step=False, keyboard=False, stop=None, failed_download=False):
        super().__init__(SLUG, galaxy, images, every_step)
        self.work, self.broken, self.keyboard, self.stop, self.center = Path(work), broken, keyboard, stop, galaxy.center
        self.failed_download, self.pictures = failed_download, 0
        self.page.set_default_timeout(120_000)  # Galaxy sometimes answers nothing for a minute: see docs/GALAXY_SERVER.md

    def step(self, step_id):
        if step_id == self.stop:
            raise Stop
        return super().step(step_id)

    def picture(self, what):
        """With --keep: the whole window in the middle of a step, for a recovery, which has no picture of its own."""
        if self.every_step:
            self.pictures += 1
            self.page.screenshot(path=self.images / f"during-{self.pictures:02}-{what}.png")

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
        # Galaxy puts the text for the pointer inside the button too, such as "Rerun Rerun Workflow with same inputs"
        name, within = re.compile(rf"^\s*{re.escape(self.label(name))}(\s+[A-Z].*)?\s*$", re.S), within or self.center
        return within.get_by_role("button", name=name).or_(within.get_by_role("link", name=name)).locator("visible=true")

    # The run form

    def input(self, name):
        found = self.center.locator(f'.ui-form-element, .ui-form-field, [data-label="{name}"]').filter(
            has=self.page.locator(".ui-form-title-text, .ui-form-title, label, .form-element-header").filter(has_text=re.compile(rf"^\s*{re.escape(name)}\b")))
        return self.center.locator(f'[data-label="{name}"]').or_(found).first

    def chosen(self, name):
        """The item that this input holds, without its number."""
        shown = " ".join(self.input(name).locator(".multiselect__single").locator("visible=true").first.inner_text().split())
        return re.sub(r"^(Selected: )?\d+: |^Selected: ", "", shown)

    def fill(self, name, text):
        box = self.input(self.label(name)).locator("input:not([type=checkbox]):not([type=range]), textarea").first
        held = box.input_value()
        assert bool(held) == (name != "Reference level") and held != text, f"a new form holds {held!r} in {name}, which isn't what the page says"
        box.fill(text)
        self.page.wait_for_timeout(300)

    def open_run_form(self):
        self.activity("Workflows")
        card = self.center.locator(".g-card").filter(has_text=checks.WORKFLOW).first
        card.wait_for()
        self.icon("Run workflow", card).first.click()
        for name in INPUTS:
            self.center.get_by_text(name, exact=False).first.wait_for()

    @property
    def builder(self):
        return self.page.locator(".wizard-container.card")

    def cell(self, row, column):
        return self.builder.locator(f'.ag-center-cols-container [row-index="{row}"] [col-id="{column}"]').first

    def names(self):
        return [self.cell(row, "list_identifiers").inner_text().strip() for row in range(self.builder.locator(".ag-center-cols-container [role=row]").count())]

    def sheet(self):
        """What the table in the form shows, without the links."""
        self.cell(0, "list_identifiers").wait_for()
        return [(name, *(self.cell(row, column).inner_text().strip() for column in ("Condition", "Replicate"))) for row, name in enumerate(self.names())]

    def paste_into_builder(self, text):
        self.picture("box-for-the-lines")
        box = self.builder.locator("textarea")
        assert not box.input_value(), "a new form keeps the lines of the last one, and the final task says that it doesn't"
        box.fill(text)
        self.page.wait_for_timeout(500)
        self.button("Next", self.builder).first.click()
        self.cell(0, "list_identifiers").wait_for()
        self.page.wait_for_timeout(800)

    def write(self, row, column, text, then):
        self.galaxy.double_tap(self.cell(row, column)) if self.phone else self.cell(row, column).click()
        self.page.keyboard.type(text)
        self.page.keyboard.press(then)
        self.page.wait_for_timeout(200)

    def newest(self):
        """The number of the newest item in the history."""
        self.galaxy.show_history()
        number = int(re.match(r"\s*(\d+):", self.page.locator("#current-history-panel .content-item, .history-index .content-item").first.inner_text())[1])
        self.galaxy.show_middle()
        return number

    def why_red(self, item, name):
        """Click a red item as the page says, and read the reason. Anything but a failed download is a failure of the replay."""
        self.galaxy.show_history()
        item.locator(".content-title").first.click()
        found = self.page.get_by_text(re.compile(r"Failed to fetch url")).locator("visible=true").first
        try:
            found.wait_for(timeout=20_000)
        except PlaywrightTimeout:
            raise AssertionError(f"{name} turned red, and not because of its download") from None
        return re.search(r"Failed to fetch url.{0,80}", " ".join(found.inner_text().split()))[0]

    def once_more(self, first, again):
        """If a download fails, wait and do once what the page says. A second failure says nothing about the page."""
        try:
            return first()
        except DownloadFailed as problem:
            on_purpose = TOO_SLOW in str(problem)
            wait = 20 if on_purpose else 180
            self.note(f"A download failed{' on purpose' if on_purpose else ''} ({problem}). Waited {wait} s and followed the recovery of the page.")
            self.page.wait_for_timeout(wait * 1000)
        with self.aside():
            try:
                return again()
            except DownloadFailed as problem:
                self.blocked = True
                raise AssertionError(f"a download failed twice, which says nothing about the page: {problem}") from problem

    def import_sheet(self, name, conditions):
        """Click Import and wait for the sheet to be chosen in the form."""
        newest = self.newest()
        self.button("Import", self.builder).first.click()
        self.sheet_is_chosen(name, conditions, newest)

    def sheet_is_chosen(self, name, conditions, newest):
        # An older sheet can have the same name and the same conditions, and a new form holds it already
        shown, end = self.input(INPUTS[0]).locator(".multiselect__single"), time.time() + 300
        while not (number := re.search(r"(\d+): ", " ".join(shown.all_inner_texts()))) or int(number[1]) <= newest:
            assert time.time() < end, "the first input doesn't hold the new sheet"
            item = self.galaxy.item(name)
            if item.count() and "alert-danger" in item.get_attribute("class") and self.newest() > newest:
                self.picture("red-sheet")
                reason = self.why_red(item, name)
                self.picture("its-reason")
                self.shows("Sample sheet collection successfully created!")  # the page says so
                assert name in " ".join(shown.all_inner_texts()), "the form doesn't hold the red sheet, and the page says that it does"
                assert f"Columns: Condition: {conditions}" not in " ".join(self.center.inner_text().split()), "the sheet is red and its line is there, and the page says that the line doesn't come"
                self.page.get_by_text(re.compile(r"^\s*History: ")).locator("visible=true").first.click()  # back from the sheet to the history
                item.wait_for()
                self.picture("back-in-the-history")
                raise DownloadFailed(reason)
            self.page.wait_for_timeout(200)
        self.galaxy.show_middle()
        self.shows(f"Columns: Condition: {conditions} · Replicate: 1, 2")
        self.picture("line-there")
        assert self.chosen(INPUTS[0]) == name, f"the first input holds {self.chosen(INPUTS[0])}"

    def shows(self, line):
        """Wait for a line whose words are in several elements."""
        self.page.wait_for_function("line => document.querySelector('#center').innerText.replace(/\\s+/g, ' ').includes(line)", arg=line)

    # Runs and reports

    def wait_for_run(self):
        """Wait for the last job. Galaxy adds jobs as it goes, so the count can say "20 of 20" for a moment."""
        self.page.wait_for_url(re.compile(r"/invocations/"))
        end = time.time() + 1200
        while True:
            text = self.center.inner_text()
            assert not re.search(r"scheduling failed|jobs? (failed|errored)", text), f"the run failed: {' '.join(text.split())[:600]}"
            steps, jobs = re.search(r"(\d+) of (\d+) steps successfully scheduled", text), re.search(r"(\d+) of (\d+) jobs complete", text)
            if steps and jobs and steps[1] == steps[2] and jobs[1] == jobs[2] == "24":
                break
            assert time.time() < end, f"the run didn't finish in 20 minutes: {steps and steps[0]}, {jobs and jobs[0]}"
            self.page.wait_for_timeout(1500)
        self.note(f"The page said {jobs[0]!r}.")

    def open_report(self):
        self.center.locator("a.nav-link:not(.disabled)").filter(has_text=self.only(self.label("Report"))).first.click()
        self.center.get_by_role("heading", name="Check the samples first").first.wait_for()
        self.page.wait_for_function("() => !/Loading (dataset|metadata)/i.test(document.querySelector('#center').innerText)")

    def table_below(self, heading):
        """The rows of the table in this part of the report. While it loads, the next table on the page belongs to another heading."""
        title = "normalize-space((preceding::h1|preceding::h2|preceding::h3|preceding::h4)[last()])"
        table = self.center.locator(f"xpath=.//table[{title}='{heading}']").first
        table.locator("tr").nth(1).wait_for(state="attached")
        return [[" ".join(cell.split()) for cell in row.locator("td, th").all_inner_texts()] for row in table.locator("tr").all()]

    def genes(self):
        """{ID: log2(FC)} from the list in the report."""
        return {row[0]: float(row[2]) for row in self.table_below(RESULTS)[1:]}

    def check_samples(self, wanted, gene):
        found = self.table_below("Check the samples first")
        assert found[0] == ["sample", "Condition", f"normalized reads of {gene}", "same numbers as"], f"its columns are {found[0]}"
        assert found[1:] == wanted, f"the first table shows {found[1:]}"

    # The guide

    def paste_link(self, link):
        self.page.get_by_text(self.label("Paste Links/URLs"), exact=True).locator("visible=true").first.click()
        self.page.get_by_label("Paste URLs").fill(link)
        self.page.get_by_role("button", name=self.label("Add URLs"), exact=True).click()

    def fetch_annotation(self):
        row = self.page.locator("[data-test-id^='upload-row-'][data-test-id$='-name']").first
        row.wait_for()
        self.sees("Name")
        box = row if row.evaluate("e => e.tagName") == "INPUT" else row.locator("input").first
        box.fill(checks.ANNOTATION)
        box.press("Tab")
        self.page.get_by_role("button", name=self.label("Start"), exact=True).click()
        try:
            return self.galaxy.wait_until_done(checks.ANNOTATION)
        except AssertionError as problem:
            if "turned red" not in str(problem):
                raise
            raise DownloadFailed(self.why_red(self.galaxy.item(checks.ANNOTATION), checks.ANNOTATION)) from problem

    def fetch_annotation_again(self):
        """The recovery of step 2.4: delete the red item, and start at Paste Links/URLs."""
        item = self.galaxy.item(checks.ANNOTATION)
        self.icon("Delete", item).first.click()
        item.wait_for(state="hidden")
        if not self.page.get_by_text("Paste Links/URLs", exact=True).locator("visible=true").count():
            self.activity("Upload")  # on a phone, the history has closed the panel. The page says to look first
        self.paste_link(block('id="s2.3"'))
        return self.fetch_annotation()

    def get_ready(self):
        with self.step("s2.1"):
            self.open_history()
            self.icon("Create new history").first.click()
            self.page.wait_for_timeout(1500)
        with self.step("s2.2"):
            self.label("Edit"), self.label("Save")
            self.galaxy.name_history("CHD1 RNA-seq")
        with self.step("s2.3"):
            self.activity("Upload")
            self.paste_link(TOO_SLOW if self.failed_download else block('id="s2.3"'))
        with self.step("s2.4"):
            item = self.once_more(self.fetch_annotation, self.fetch_annotation_again)
            item.locator(".content-title").click()
            item.get_by_text(re.compile(r"41,879 lines")).first.wait_for()
            item.locator(".content-title").click()
        with self.step("s2.5"):
            self.activity("Workflows")
            self.button("Import").first.click()
        with self.step("s2.6"):
            self.center.get_by_text(self.label("Upload file"), exact=True).first.click()
            self.galaxy.upload_through(self.center.locator(".workflow-import-file .custom-file-label").first, GUIDE / "files/rnaseq_sample_sheet.ga")
            self.page.wait_for_timeout(800)
            self.button("Import").last.click()
            self.center.locator(".g-card").filter(has_text=checks.WORKFLOW).first.wait_for()

    def describe_samples(self):
        with self.step("s3.1"):
            self.activity("Workflows")
            card = self.center.locator(".g-card").filter(has_text=checks.WORKFLOW).first
            self.icon("Run workflow", card).first.click()
            for name in INPUTS:
                self.center.get_by_text(name).first.wait_for()
        if self.keyboard:
            return self.describe_by_keyboard()
        links = block('id="s3.3"').split()
        if self.broken in ("file-twice", "renamed-twin"):
            links[1] = links[0]
        with self.step("s3.2"):
            self.choose_pasted_table()
        with self.step("s3.3"):
            if self.failed_download:
                links[3] = TOO_SLOW
            self.paste_into_builder("\n".join(links))
            self.button("Import", self.builder).first.wait_for()
            if self.failed_download:
                self.write(3, "list_identifiers", "SRR5085170", "Enter")
            if self.broken == "renamed-twin":
                self.write(1, "list_identifiers", "SRR5085168", "Enter")
            found = self.names()
            assert found == list(checks.SAMPLES), f"the names are {found}"
            if self.phone:
                self.galaxy.drag(self.builder.locator('.ag-header-cell[col-id="list_identifiers"] .ag-header-cell-resize').first, 80)
                cut_off = [self.cell(row, "list_identifiers").evaluate("e => e.scrollWidth > e.clientWidth") for row in range(4)]
                assert not any(cut_off), "the names are still cut off"
        with self.step("s3.4"):
            rows = [("wt", "1"), ("mut", "2"), ("wt", "1"), ("mut", "2")] if self.broken == "swapped-labels" else ROWS
            if self.broken == "tab-on":
                self.cell(0, "Condition").click()
                for text in (x for row in rows for x in row):
                    self.page.keyboard.type(text)
                    self.page.keyboard.press("Tab")
                    self.page.wait_for_timeout(200)
            else:
                self.fill_rows(rows)
            found = self.sheet()
            assert found == [(name, *row) for name, row in zip(checks.SAMPLES, rows)], f"the table holds {found}"
            head, last = self.builder.locator(".ag-header").first, self.builder.locator('.ag-center-cols-container [row-index="3"]').first
            head.scroll_into_view_if_needed()
            if self.phone:  # the ends of the rows are out of sight
                shown, end = self.builder.locator(".ag-root").first.bounding_box(), last.bounding_box()
                self.screenshot(box={**shown, "height": end["y"] + end["height"] + 8 - shown["y"]})
            else:
                self.screenshot(head, last, pad=8)
        with self.step("s3.5"):
            if self.broken != "swapped-labels":
                wanted = [(file, condition, replicate) for file, _, condition, replicate in SECTION_1]
                assert self.sheet() == wanted, f"the table differs from section 1: {self.sheet()}"
        with self.step("s3.6"):
            self.once_more(self.name_and_import, self.sheet_again)

    def choose_pasted_table(self):
        self.button("Create", self.input(INPUTS[0])).first.click()
        self.builder.get_by_text(self.label("Pasted Table"), exact=True).click()
        self.button("Next", self.builder).first.click()

    def fill_rows(self, rows):
        for number, (condition, replicate) in enumerate(rows):
            if self.phone:
                self.write(number, "Condition", condition, "Enter")
                self.write(number, "Replicate", replicate, "Enter")
                continue
            self.cell(number, "Condition").click()
            self.page.keyboard.type(condition)
            self.page.keyboard.press("Tab")
            self.page.keyboard.type(replicate)
            self.page.keyboard.press("Enter")
            self.page.wait_for_timeout(200)

    def name_and_import(self):
        name = self.builder.get_by_label(self.label("Collection Name")).or_(self.builder.locator("input.collection-name, input[placeholder*='name' i]")).last
        assert name.input_value(), "the page says that this box holds a name already"
        name.fill(checks.SHEET)
        self.import_sheet(checks.SHEET, "wt, mut")

    def sheet_again(self):
        """The recovery of step 3.6: all of section 3 once more."""
        self.open_run_form()
        assert not self.input(INPUTS[0]).locator(".multiselect__single").filter(has_text=checks.SHEET).count(), "the new form holds the red sheet, and the page says that it leaves it out"
        self.choose_pasted_table()
        self.paste_into_builder(block('id="s3.3"'))
        self.fill_rows(ROWS)
        self.name_and_import()

    def upload_by_keyboard(self, table, conditions):
        """Save this table as a file and bring it in from the run form, without the mouse. Returns what the form showed."""
        press, file = self.page.keyboard.press, self.work / "my_samples.tsv"
        file.write_text(table.rstrip() + "\n")

        def tab_to(text):
            for _ in range(40):
                press("Tab")
                if text in self.page.evaluate("() => (document.activeElement.innerText || '').trim()"):
                    return
            raise AssertionError(f"Tab doesn't lead to {text!r}")

        self.button("Create", self.input(INPUTS[0])).first.focus()
        press("Enter")
        self.page.wait_for_timeout(800)
        tab_to("Already have a completed workbook? Upload it here.")
        # Playwright sometimes misses that the file dialog opened, so listen to the browser itself
        browser, opened = self.page.context.new_cdp_session(self.page), []
        browser.on("Page.fileChooserOpened", lambda event: opened.append(event))
        browser.send("Page.enable")
        browser.send("Page.setInterceptFileChooserDialog", {"enabled": True})
        press("Enter")
        for _ in range(50):
            self.page.wait_for_timeout(200)
            if opened:
                break
        assert opened, "Enter on the link doesn't open the file dialog"
        browser.send("DOM.setFileInputFiles", {"files": [str(file)], "backendNodeId": opened[0]["backendNodeId"]})
        browser.detach()
        found = self.sheet()
        tab_to("Import")
        newest = self.newest()
        press("Enter")
        self.sheet_is_chosen("Sample Sheet for Workflow Input", conditions, newest)
        return found

    def describe_by_keyboard(self):
        """The fold-out "With a keyboard only" in step 3.1."""
        links = dict(zip(checks.SAMPLES, block('id="s3.3"').split()))
        lines = [("URI", "Element identifier", "Condition", "Replicate"), *((links[name], name, *row) for name, row in zip(checks.SAMPLES, ROWS))]
        with self.task("With a keyboard only"):
            table = "\n".join("\t".join(line) for line in lines)
            found = self.once_more(lambda: self.upload_by_keyboard(table, "wt, mut"), lambda: self.open_run_form() or self.upload_by_keyboard(table, "wt, mut"))
            assert found == [(name, *row) for name, row in zip(checks.SAMPLES, ROWS)], f"the table held {found}"
        self.done += ["s3.2", "s3.3", "s3.4", "s3.5", "s3.6"]

    def run_it(self):
        with self.step("s4.1"):
            assert self.chosen(self.label("Gene annotation")) == checks.ANNOTATION, f"it holds {self.chosen('Gene annotation')}"
        with self.step("s4.2"):
            self.settings("wt", checks.CHD1)
        with self.step("s4.3"):
            self.button("Run Workflow").first.click()
            self.wait_for_run()

    def settings(self, reference, gene):
        for name, text in (("Reference level", reference), ("Gene to check the samples with", gene), ("Adjusted p-value threshold", "0.1"), ("log2 fold change threshold", "0.5")):
            self.fill(name, text)

    def read_it(self):
        with self.step("s5.1"):
            self.open_report()
            self.check_samples([["SRR5085167", "wt", "15.9", "no other sample"], ["SRR5085168", "wt", "28.0", "no other sample"],
                                ["SRR5085169", "mut", "0", "no other sample"], ["SRR5085170", "mut", "0", "no other sample"]], checks.CHD1)  # fmt: skip
        with self.step("s6.1"):
            genes = self.genes()
            assert len(genes) == 14 and next(iter(genes)) == checks.PHO84 and round(genes[checks.PHO84], 2) == -1.95, f"the list is {genes}"
            assert list(genes)[-1] == "YKL081W", f"the last gene is {list(genes)[-1]}"
            assert round(genes[checks.CHD1], 2) == -7.18, f"CHD1 has {genes[checks.CHD1]}"
            assert {gene for gene, change in genes.items() if change > 0} == checks.HIGHER, f"the page says that only BNA4 and BAT2 are higher: {genes}"
        with self.step("s6.2"):
            self.icon("View", self.galaxy.item("Annotated DESeq2 results table")).first.click()
            table = self.center.locator("table").filter(has_text="YHR174W").first
            table.wait_for()
            rows = [row.locator("td, th").all_inner_texts() for row in table.locator("tr").all()[:20]]
            genes = [row for row in rows if row and re.fullmatch(r"Y[A-P][LR]\d{3}[WC](-[A-Z])?|snR\d+", row[0].strip())]
            twelfth = [x.strip() for x in genes[11]]
            assert twelfth[0] == "YHR174W" and twelfth[-1] == "ENO2", f"the twelfth gene is {twelfth}"
            assert (round(float(twelfth[2]), 2), round(float(twelfth[6]), 2)) == (-0.26, 0.02), f"ENO2 has {twelfth}"

    def final_task(self):
        """The colleague's sheet: run it as it is, then with the missing file."""
        table = block("**Your turn:**")
        with self.task("Your turn"):
            shown = self.colleague(table)
            twins = {row[0]: row[3] for row in shown}
            assert (twins["culture_2"], twins["culture_4"]) == ("culture_4", "culture_2"), f"the first table shows {shown}"
            assert [row[2] for row in shown] == ["0", "15.1", "0", "15.1"], f"the page gives other reads of CHD1 before the correction: {shown}"
            genes = self.genes()
            higher = {gene for gene, change in genes.items() if change > 0}
            assert len(genes) == 13 and higher == {"YBL098W"}, f"the page says that the colleague got 13 genes, only BNA4 higher: {genes}"
            if self.broken == "colleague-believed":
                return
            head, last = table.rstrip().rsplit("\n", 1)
            assert "SRR5085167" in last, f"the last row is {last}"
            corrected = f"{head}\n{last.replace('SRR5085167', 'SRR5085168')}"
            link = last.split("\t")[0]
            shown = self.colleague(corrected, f"{head}\n{last.replace(link, TOO_SLOW)}" if self.failed_download else None)
            assert [row[2:] for row in shown] == [[reads, "no other sample"] for reads in ("0", "15.9", "0", "28.0")], f"the first table shows {shown}"
            higher = {gene for gene, change in self.genes().items() if change > 0}
            assert higher == checks.HIGHER, f"higher are {higher}"

    def colleagues_sheet(self, table):
        self.open_run_form()
        self.page.wait_for_timeout(1500)
        self.picture("new-form")
        if self.keyboard:
            self.upload_by_keyboard(table, "no_chd1, normal")
        else:
            self.choose_pasted_table()
            self.paste_into_builder(table)
            self.import_sheet("Sample Sheet for Workflow Input", "no_chd1, normal")

    def colleague(self, table, spoiled=None):
        """Make the sheet, run the workflow and read the first table. A spoiled table goes first, for the recovery of the page."""
        self.once_more(lambda: self.colleagues_sheet(spoiled or table), lambda: self.colleagues_sheet(table))
        self.settings("normal", checks.CHD1)
        self.button("Run Workflow").first.click()
        self.wait_for_run()
        self.open_report()
        return self.table_below("Check the samples first")[1:]

    def follow(self):
        self.get_ready()
        self.describe_samples()
        self.run_it()
        self.read_it()
        self.finish()
        self.final_task()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--screenshots", action="store_true")
    parser.add_argument("--record", metavar="RUN_ID")
    parser.add_argument("--keyboard", action="store_true", help="make the sheet of section 3 and those of the final task with the keyboard only")
    parser.add_argument("--failed-download", action="store_true", help="give steps 2.3 and 3.3 and the final task an address that answers 504, then follow the page's recovery")
    parser.add_argument("--stop-before", metavar="STEP", help="stop there, without checking Galaxy's state")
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
    if args.failed_download and (args.keyboard or args.broken):
        parser.error("--failed-download goes with the mouse and without --break")
    if args.screenshots and (args.keyboard or args.failed_download or args.window != parser.get_default("window")):
        parser.error("the guide's screenshot is taken at the default size and with the mouse")
    if args.record and folder.exists():
        parser.error(f"there is already a run {args.record}")
    if args.record and (args.broken or args.stop_before) or args.screenshots and args.broken:
        parser.error("--break and --stop-before are for testing the replay, so they aren't recorded")
    commit = committed_page(SLUG, *([f"phone/{SLUG}/phone.yml"] if args.phone else [])) if args.record else None
    facts = json.loads(server("status"))
    account = server("new-account", "replay").strip().splitlines()[-1]
    results, failure, guide, state, stopped = [], None, None, None, False
    with tempfile.TemporaryDirectory(dir=REPO / ".cache") as work:
        images = args.keep or Path(work)
        images.mkdir(parents=True, exist_ok=True)
        try:
            with signed_in(account, scale=2, size={"width": width, "height": height}, phone=args.phone) as galaxy:
                guide = Guide(galaxy, work, args.broken, images, bool(args.keep), args.keyboard, args.stop_before, args.failed_download)
                guide.follow()
        except Stop:
            stopped = True
            print(f"Stopped before {args.stop_before}, as asked")
        except AssertionError as problem:
            failure = str(problem)
            print(f"\nFAIL {failure}")
        if args.screenshots and not failure:
            pictures = REPO / "phone" / SLUG / "images" if args.phone else GUIDE / "images"
            pictures.mkdir(exist_ok=True)
            for step in guide.steps.values():
                if step.get("screenshot"):
                    shutil.copy(images / step["screenshot"], pictures)
    if not failure and not stopped:
        state = Capture(Galaxy.from_account(account), checks.TEXTS).everything()
        found = checks.run_checks(state, checks.STAGES)
        found.report()
        results = found.results
    if args.record and args.phone:
        write_phone_run(args.record, SLUG, facts, commit, results, guide, failure, state)
    elif args.record:
        write_run(folder, SLUG, facts, commit, results, guide, failure, state=state,
                  leaves_out=[*([f"The window was {args.window}."] if args.window != parser.get_default("window") else []),
                              *(["The keyboard was used alone only from Create to Import, for the sheet of section 3 and both sheets of the final task. The script put the focus on Create and chose the file. All other steps used the mouse."] if args.keyboard else []),
                              *(["In steps 2.3 and 3.3 and for the corrected sheet of the final task it first gave an address that answers 504, on purpose, and followed the page's recovery."] if args.failed_download else [])],
                  graded_with=[x for stage in checks.STAGES for x in ("--stage", stage)])  # fmt: skip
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
    if stopped:
        sys.exit(0)
    sys.exit(1 if failure or not results or not all(r["passed"] for r in results) else 0)


if __name__ == "__main__":
    main()
