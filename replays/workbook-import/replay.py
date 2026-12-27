#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.63.0", "pyyaml>=6", "openpyxl==3.1.5"]
# ///
"""Repeat the workbook guide in a browser, take its screenshots and check the result.

    uv run replays/workbook-import/replay.py                  # a check only
    uv run replays/workbook-import/replay.py --screenshots    # also replace the guide's screenshots
    uv run replays/workbook-import/replay.py --record 2026-12-28-replay-1   # also write runs/workbook-import/<id>/
    uv run replays/workbook-import/replay.py --window 1280x800    # does it work on a small laptop?
    uv run replays/workbook-import/replay.py --recovery           # fail the first import, then follow the page's recovery
    uv run replays/workbook-import/replay.py --break blank-row              # must fail: tests the replay itself

Needs the local Galaxy server (docs/GALAXY_SERVER.md). Makes its own fresh account. Takes about four minutes.
Every label comes from steps.yml, so a step fails if the page names something the screen doesn't show.
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from openpyxl import load_workbook

REPO = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(REPO / "scripts/galaxy"), str(REPO / "evals/workbook-import")]
import checks  # noqa: E402
from browser import Replay, committed_page, signed_in, write_run  # noqa: E402
from state import Galaxy, history_state  # noqa: E402

SLUG = "workbook-import"
FILES = REPO / "content/guides" / SLUG / "files"
STAGES = ["grouped", "quality"]  # the replay leaves out the final task
BREAKS = {
    "blank-row": "an empty row after the fifth library",
    "phage-not-renamed": "the header Phage left as it was, which step 2.6 has to catch",
    "swapped-reads": "forward and reverse links of B-VC swapped, which step 2.6 has to catch",
    "bad-link": "a link to a file that doesn't exist",
    "no-flatten": "FastQC on the nested collection",
}
MULTIQC_ITEM = re.compile(r"MultiQC on .*: Webpage")
# The cells of a table row from left to right: the text, and whether its last 11 characters, such as _1.fastq.gz, are on the screen
CELLS = """row => {
  const table = row.closest('[role=grid], [role=treegrid], .ag-root').getBoundingClientRect();
  return [...row.querySelectorAll('[role=gridcell]')].map(cell => {
    const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    let last = null;
    while (texts.nextNode()) if (texts.currentNode.data.trim()) last = texts.currentNode;
    if (!last) return null;
    const end = document.createRange();
    end.setStart(last, Math.max(0, last.data.trimEnd().length - 11));
    end.setEnd(last, last.data.trimEnd().length);
    const box = end.getBoundingClientRect();
    return { text: cell.textContent.trim(), left: box.left, visible: box.left >= Math.max(0, table.left) && box.right <= Math.min(innerWidth, table.right) };
  }).filter(Boolean).sort((a, b) => a.left - b.left);
}"""


def server(*args):
    done = subprocess.run(["uv", "run", str(REPO / "scripts/galaxy/server.py"), *args], capture_output=True, text=True)
    if done.returncode:
        sys.exit(f"error: the server isn't ready, so nothing was replayed:\n{done.stdout}{done.stderr}")
    return done.stdout


def rows(path):
    return [list(r) for r in load_workbook(path).active.iter_rows(values_only=True)]


class Guide(Replay):
    """The steps of the guide. Each method is one section."""

    def __init__(self, galaxy, work, broken=None, images=None, every_step=False, recovery=False):
        super().__init__(SLUG, galaxy, images, every_step)
        self.work, self.broken, self.recovery, self.center = work, broken, recovery, galaxy.center

    # Actions that several steps share

    def next(self):
        self.center.get_by_role("button", name=self.label("Next"), exact=True).click()

    def choose(self, card):
        self.center.get_by_text(self.label(card), exact=True).click()

    def table_rows(self):
        return self.center.get_by_text(re.compile(r"^https://zenodo\.org/records/3263975/files/"))

    def upload(self, path, expected_rows, link=None):
        link = link or self.center.get_by_text(self.label("Drop completed workbook here or click to upload."))
        self.galaxy.upload_through(link, path)
        self.center.get_by_text("Use this form to describe rules for importing").wait_for()
        self.page.wait_for_timeout(1000)
        # On a busy computer the table appears some seconds after the rules
        for _ in range(30):
            found = self.table_rows().count()
            if found == expected_rows:
                break
            self.page.wait_for_timeout(500)
        assert found == expected_rows, f"the table has {found} rows, and the page says {expected_rows}"

    def check_directions(self):
        """Look for the phage and the library. Then scroll to the last column, and compare the end of each link with the indicator."""
        rows = self.center.locator("[role=row]").filter(has=self.page.locator("[role=gridcell]", has_text="https://"))
        names = [tuple(text.strip() for text in row.locator("[role=gridcell]").all_text_contents()[:2]) for row in rows.all()]
        wanted = [(info[0], name) for name, info in checks.LIBRARIES.items() for _ in range(2)]
        assert sorted(names) == sorted(wanted), f"columns A and B hold {names}"
        self.table_rows().first.hover()
        self.page.mouse.wheel(3000, 0)
        self.center.get_by_text("Paired Indicator").first.wait_for()
        self.page.wait_for_timeout(500)
        self.page.mouse.move(1, 1)  # so that no row is highlighted in the picture
        assert rows.count() == 14, f"compared {rows.count()} rows, not 14"

        def link_and_indicator(row):
            cells = row.evaluate(CELLS)
            return next(cell for cell in cells if cell["text"].startswith("https://")), cells[-1]

        def both_visible():
            return all(cell["visible"] for row in rows.all() for cell in link_and_indicator(row))

        close = self.page.get_by_role("button", name=self.label("History"), exact=True).locator("visible=true").first
        close.wait_for()
        if not both_visible():
            close.click()
            self.page.get_by_placeholder("search datasets").wait_for(state="hidden")
            self.page.wait_for_timeout(1000)
            self.note("The ends of the links were off the screen, so it closed the history, as the page says.")
        assert both_visible(), "the ends of the links and the paired indicators aren't on the screen together"
        for row in rows.all():
            link, indicator = (cell["text"] for cell in link_and_indicator(row))
            assert link.endswith(f"_{indicator}.fastq.gz"), f"{link.rsplit('/', 1)[1]} has the paired indicator {indicator}"

    def bring_history_back(self):
        """Click the arrow at the top right, if the history is closed."""
        arrow = self.page.locator(".history-expand-button")
        if arrow.is_visible():
            arrow.click()
        self.page.get_by_placeholder("search datasets").wait_for()

    def rules_table(self):
        return self.center.locator(".rule-builder-body, .rule-collection-builder, .flex-column-container").first

    def import_as(self, name, description):
        self.center.get_by_text("Name the collection.").wait_for()
        assert self.center.get_by_text(re.compile(r"^\s*Name:\s*$")).locator("visible=true").count(), f"no field called {self.label('Name')}"
        self.label("Name")
        self.center.get_by_placeholder("Enter a name for your new collection").fill(name)
        self.center.get_by_role("button", name=self.label("Import"), exact=True).click()
        # Galaxy shows the green message after a failed import too, so the item in the history decides.
        item = self.galaxy.wait_until_done(name)
        self.center.get_by_text("Data imported and should be available in your history.").wait_for()
        item.get_by_text(description).wait_for()
        return item

    def recover(self, name, sheet, number):
        """What the page says to do in step 2.7 when a download failed. The labels are in its box, not in steps.yml."""
        wait = 180 if number == "504" else 0  # the page says to wait a few minutes if a server was too slow
        self.note(f"A download failed ({number}). Followed the page's recovery{f', and waited {wait} s' if wait else ''}.")
        self.galaxy.item(name).get_by_text(name).first.click()
        self.history.get_by_text(re.compile(number)).first.wait_for()
        self.page.get_by_text("History: Phage libraries", exact=True).first.click()
        self.galaxy.item(name).get_by_role("button", name="Delete").first.click()
        self.page.get_by_text("Collection and elements", exact=True).locator("visible=true").first.click()
        self.galaxy.item(name).wait_for(state="detached")
        self.page.wait_for_timeout(wait * 1000)
        self.galaxy.home()
        self.page.get_by_text("More", exact=True).click()
        self.page.get_by_text("Rule-based Data Import", exact=True).click()
        self.page.get_by_text("More", exact=True).click()
        for card in ("Collections", "External Workbook"):
            self.center.get_by_text(card, exact=True).click()
            self.center.get_by_role("button", name="Next", exact=True).click()
        self.center.get_by_role("button", name="Next", exact=True).click()
        self.upload(sheet, 14, self.center.get_by_text("Drop completed workbook here or click to upload."))

    def look_inside(self, name, *expected):
        self.galaxy.item(name).get_by_text(name).first.click()
        for text in expected:
            self.history.get_by_text(text, exact=True).first.wait_for()

    def back_to_history(self):
        self.page.get_by_text(self.label("History: Phage libraries"), exact=True).first.click()
        self.page.get_by_placeholder("search datasets").wait_for()

    @property
    def history(self):
        return self.page.locator("#right, #history-panel, .history-index, #current-history-panel").first

    # The guide

    def meet_the_samples(self):
        with self.step("s1.1"):
            headers, *libraries = rows(FILES / "phage_lab_sheet.xlsx")
            assert [r[0] for r in libraries] == ["RYC"] * 5 + ["CKB-S1", "CKB-S2"]
        with self.step("s1.2"):
            # A fresh account has an empty history already, so a reader with one doesn't click the plus sign.
            self.page.get_by_role("button", name=self.label("Create new history")).wait_for()
        with self.step("s1.3"):
            self.label("Edit"), self.label("Save")
            self.galaxy.name_history("Phage libraries")

    def import_all(self):
        with self.step("s2.1"):
            self.leaves_route("renames the headers with a script, not a spreadsheet program")
            book = load_workbook(FILES / "phage_lab_sheet.xlsx")
            sheet, new = book.active, {"Phage": "Outer List Identifier", "Library": "Inner List Identifier", "Forward reads": "URI 1", "Reverse reads": "URI 2"}
            for cell in sheet[1]:
                cell.value = new.get(cell.value, cell.value)
            if self.broken == "phage-not-renamed":
                sheet["A1"].value = "Phage"
            if self.broken == "blank-row":
                sheet.insert_rows(7)
            if self.broken == "swapped-reads":
                sheet["C2"].value, sheet["D2"].value = sheet["D2"].value, sheet["C2"].value
            if self.broken == "bad-link":
                sheet["C2"].value = sheet["C2"].value.replace("DRX036147_1", "DRX036174_1")
            copy = self.work / "phage_all.xlsx"
            book.save(copy)
            first = copy
            if self.recovery:
                sheet["C2"].value = sheet["C2"].value.replace("DRX036147_1", "DRX036174_1")
                first = self.work / "phage_all_bad_link.xlsx"
                book.save(first)
            if not self.broken:
                assert rows(copy) == rows(FILES / "phage_all_libraries.xlsx"), "differs from the finished copy"
        with self.step("s2.2"):
            more = self.page.get_by_text(self.label("More"), exact=True)
            more.click()
            entry = self.page.get_by_text(self.label("Rule-based Data Import"), exact=True)
            entry.wait_for()
            self.screenshot(box={"x": 0, "y": self.page.viewport_size["height"] - 360, "width": 386, "height": 360})
            entry.click()
            self.page.get_by_role("heading", name="Rule Based Data Import").first.wait_for()
            more.click()
        with self.step("s2.3"):
            self.choose("Collections")
            self.next()
        with self.step("s2.4"):
            self.choose("External Workbook")
            self.next()
            self.sees("Flat List", self.center)
            self.next()
            for box in ("Step 1: Download", "Step 2: Fill Out", "Step 3: Upload"):
                self.center.get_by_text(box).first.wait_for()
        with self.step("s2.5"):
            self.upload(FILES / "phage_sheet_with_a_mistake.xlsx", 7)
            self.center.get_by_text("Name the collection.").wait_for()
        with self.step("s2.6"):
            self.center.get_by_role("button", name=self.label("Back"), exact=True).click()
            self.upload(first, 14, self.center.get_by_text("Drop completed workbook here or click to upload."))
            for rule in ("List Identifier(s)", "as URL", "as Type", "as Paired-end Indicator"):
                self.center.get_by_text(rule).first.wait_for()
            self.check_directions()
            # Only the rules and the table, and nothing below the last row, so that the text stays readable
            table, last = self.rules_table().bounding_box(), self.table_rows().last.bounding_box()
            top = self.center.get_by_text(re.compile(r"^\s*Rules\s*$")).locator("visible=true").first.bounding_box()["y"] - 16
            self.screenshot(box={**table, "y": top, "height": last["y"] + last["height"] + 12 - top})
            self.bring_history_back()
        with self.step("s2.7"):
            planned, slow = self.recovery, False
            while True:
                try:
                    self.import_as("Libraries by phage", "a nested list with 3 fastqsanger.gz dataset collections")
                    break
                except AssertionError as problem:
                    number = "404" if planned else "504"
                    if number not in str(problem):
                        raise
                    if slow:  # a second real failure says nothing about the page
                        self.blocked = True
                        raise AssertionError(f"a download failed twice, which says nothing about the page: {problem}") from problem
                    self.recover("Libraries by phage", copy, number)
                    planned, slow = False, not planned
        with self.step("s2.8"):
            self.look_inside("Libraries by phage", "CKB-S1", "CKB-S2", "RYC")
            self.screenshot(box={"x": self.page.viewport_size["width"] - 295, "y": 40, "width": 295, "height": 420})
            self.history.get_by_text("a list with 5 fastqsanger.gz pairs").first.wait_for()
            self.history.get_by_text("RYC", exact=True).first.click()
            for library in ("B-VC", "D101-VC", "D3rd-VC", "S-VC", "VC-L"):
                self.history.get_by_text(library, exact=True).first.wait_for()
            self.back_to_history()

    def search_box_holds(self, word):
        """The page tells the reader to replace the word of the step before."""
        held = self.page.get_by_placeholder("search tools").input_value()
        assert held == word, f"the search box holds {held!r}, not {word!r}"

    def check_quality(self):
        def finished(pattern, count):
            item = self.galaxy.wait_until_done(re.compile(pattern))
            item.get_by_text(re.compile(rf"a list with {count} \S+ datasets")).wait_for()

        run = lambda: self.page.get_by_role("button", name=self.label("Run Tool")).first.click()  # noqa: E731
        with self.step("s3.1"):
            self.label("Tools")
            self.galaxy.open_tool("flatten", self.label("Flatten collection"))
            self.sees("Input Collection", self.center)
            self.center.get_by_text(re.compile(r"\d+: Libraries by phage")).first.wait_for()
            run()
            finished(r"collection \d+ \(flattened\)", 14)
        with self.step("s3.2"):
            self.search_box_holds("flatten")
            self.galaxy.open_tool("fastqc", re.compile(rf"^\s*{self.label('FastQC')}\b"))
            self.sees("Raw read data from your current history", self.center)
            self.center.get_by_text("No compatible datasets available").wait_for()
            self.center.get_by_role("button", name=self.label("Dataset collection")).first.click()
            self.center.get_by_text(re.compile(r"\d+: .*\(flattened\)")).first.wait_for()
            if self.broken == "no-flatten":
                self.center.locator(".multiselect:visible").first.click()
                self.page.locator(".multiselect__content-wrapper:visible").get_by_text("Libraries by phage").first.click()
            run()
            if self.broken == "no-flatten":
                self.galaxy.wait_until_done(re.compile("FastQC on .*: RawData"))
            else:
                finished("FastQC on .*: RawData", 14)
                finished("FastQC on .*: Webpage", 14)
        with self.step("s3.3"):
            self.search_box_holds("fastqc")
            self.galaxy.open_tool("multiqc", re.compile(rf"^\s*{self.label('MultiQC')}\b"))
            self.sees("Which tool was used generate logs?", self.center)
            self.center.locator(".multiselect:visible").first.click()
            self.page.locator(".multiselect__content-wrapper:visible").get_by_text(self.label("FastQC / Falco"), exact=True).click()
            self.center.get_by_role("button", name=self.label("Insert FastQC or Falco output")).click()
            self.center.get_by_text(re.compile(r"1:\s*FastQC or Falco output")).wait_for()
        with self.step("s3.4"):
            self.center.get_by_text("No datasets with txt elements available").wait_for()
            self.center.get_by_role("button", name=self.label("Dataset collection")).first.click()
            chooser = self.center.locator(".multiselect:visible").nth(2)
            chooser.click()
            self.page.locator(".multiselect__content-wrapper:visible").get_by_text(re.compile("RawData")).first.click()
            self.page.keyboard.press("Escape")
            # The page says that the orange box under Image content stays
            self.center.get_by_text(re.compile(r"No datasets with .*\bpng\b.* elements available")).wait_for()
            top = self.center.get_by_text("Which tool was used generate logs?").first.bounding_box()["y"] - 14
            self.screenshot(box={"x": 395, "y": top, "width": 700, "height": 382})
            run()
            self.galaxy.wait_until_done(MULTIQC_ITEM)
            self.galaxy.wait_until_done(re.compile("MultiQC on .*: Stats"))

    @property
    def report(self):
        """The MultiQC page, which Galaxy shows inside a frame."""
        return next(f for f in reversed(self.page.frames) if "display" in f.url)

    def shown_lines(self):
        """What a reader sees in the plot: the names of the lines that aren't hidden."""
        plot = self.report.locator("#fastqc_per_sequence_gc_content_plot")
        return plot.locator(".scatterlayer .trace:visible").count()

    def show_only(self, text):
        """Fill in the Hide panel as the page says. The first time, choose "show only". After that, clear the old text."""
        toolbox = self.report.locator("#mqc_hidesamples")
        self.report.locator(f"a[href='#mqc_hidesamples'][title*='{self.label('Hide')}']:visible, "
                            "a[href='#mqc_hidesamples'][data-bs-original-title*='Hide']:visible").first.click()
        box = toolbox.locator("#mqc_hidesamples_filter")
        box.wait_for()
        if "Clear all" in self.labels(self._now):
            toolbox.get_by_text(self.label("Clear all"), exact=True).click()
        else:
            self.report.get_by_label(self.label("Show only matching samples")).check()
        box.fill(text)
        box.press("Enter")
        toolbox.locator("#mqc_hidesamples_apply", has_text=self.label("Apply")).click()
        self.label("Close") if "Close" in self.labels(self._now) else None
        self.report.locator("#mqc-toolbox .btn-close:visible").first.click()
        self.page.wait_for_timeout(1500)

    def look_closer(self):
        with self.step("s3.5"):
            self.galaxy.item(MULTIQC_ITEM).get_by_role("button", name=self.label("View")).or_(
                self.galaxy.item(MULTIQC_ITEM).locator('[aria-label="View"], [title="View"]')).first.click()
            self.page.wait_for_timeout(2500)
            self.report.get_by_text("General Statistics").first.wait_for()
            table = self.report.locator("table:visible").filter(has_text="Sample Name").first
            lines = [r.inner_text().split() for r in table.locator("tbody tr").all()]
            found = {line[0]: re.findall(r"([\d.]+)\s*%", " ".join(line))[1] for line in lines}
            wanted = {"CKB-S1_7-LMG_forward": "61.0", "CKB-S1_7-LMG_reverse": "65.0", "CKB-S2_6-LMG_forward": "48.0", "CKB-S2_6-LMG_reverse": "50.0"}
            assert len(found) == 14 and {n: found[n] for n in wanted} == wanted, f"GC content in the table: {found}"
            assert {v for n, v in found.items() if n.startswith("RYC")} == {"39.0", "40.0"}, f"GC content in the table: {found}"
            table.evaluate("t => t.scrollIntoView({block: 'end'})")
            self.screenshot(table, pad=2)
        with self.step("s4.1"):
            self.page.locator(".activity-item").get_by_text(self.label("Tools"), exact=True).click()
            self.page.wait_for_timeout(800)
            self.report.locator("a:visible").filter(has_text=re.compile(rf"^\s*{self.label('Per Sequence GC Content')}\s*$")).first.click()
            self.page.wait_for_timeout(2000)
            assert self.shown_lines() == 14, f"{self.shown_lines()} lines in the plot"
        plot = self.report.locator("#fastqc_per_sequence_gc_content_plot")
        with self.step("s4.2"):
            self.show_only("RYC")
            assert self.shown_lines() == 10, f"{self.shown_lines()} lines in the plot"
            self.screenshot(plot, pad=0)
        with self.step("s4.3"):
            self.show_only("LMG")
            assert self.shown_lines() == 4, f"{self.shown_lines()} lines in the plot"
            self.screenshot(plot, pad=0)
        with self.step("s4.4"):
            self.leaves_route("doesn't open the archive records, because they are on another site")

    def follow(self):
        self.meet_the_samples()
        self.import_all()
        self.check_quality()
        self.look_closer()
        self.finish()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--screenshots", action="store_true")
    parser.add_argument("--record", metavar="RUN_ID")
    parser.add_argument("--recovery", action="store_true", help="fail the first import with a bad link, then follow the page's recovery")
    parser.add_argument("--break", dest="broken", choices=BREAKS, help="; ".join(f"{k}: {v}" for k, v in BREAKS.items()))
    parser.add_argument("--window", default="1400x1000", help="size of the browser window (default: %(default)s)")
    parser.add_argument("--keep", type=Path, help="folder for the pictures and one of the whole window after each step")
    args = parser.parse_args()
    width, height = map(int, args.window.split("x"))
    if args.screenshots and args.window != parser.get_default("window"):
        parser.error("the guide's screenshots are always taken at the default size")
    if args.record and (REPO / "runs" / SLUG / args.record).exists():
        parser.error(f"there is already a run {args.record}")
    if args.broken and (args.record or args.screenshots):
        parser.error("--break is a test of the replay, so it can't be recorded")
    commit = committed_page(SLUG) if args.record else None
    facts = json.loads(server("status"))
    account = server("new-account", "replay").strip().splitlines()[-1]
    results, failure, guide = [], None, None
    with tempfile.TemporaryDirectory() as work:
        images = args.keep or Path(work) / "images"
        images.mkdir(exist_ok=True)
        try:
            with signed_in(account, scale=2, size={"width": width, "height": height}) as galaxy:
                guide = Guide(galaxy, Path(work), args.broken, images, every_step=bool(args.keep), recovery=args.recovery)
                guide.follow()
        except AssertionError as problem:
            failure = str(problem)
            print(f"\nFAIL {failure}")
        if args.screenshots and not failure:  # all of them or none
            for picture in images.glob("s*.png"):
                shutil.copy(picture, REPO / "content/guides" / SLUG / "images")
    if not failure or args.broken:
        state = history_state(Galaxy.from_account(account), checks.HISTORY, checks.CONTENTS)
        found = checks.run_checks(state, STAGES)
        found.report()
        results = found.results
    if args.record:
        folder = REPO / "runs" / SLUG / args.record
        write_run(folder, SLUG, facts, commit, results, guide, failure, graded_with=[x for stage in STAGES for x in ("--stage", stage)], state=state if results else None,
                  leaves_out=["It didn't do the final task.", *([f"The window was {args.window}."] if args.window != parser.get_default("window") else [])])
        if failure and guide.failure_picture:
            (folder / "failure.png").write_bytes(guide.failure_picture)
        if results:
            (folder / "state.json").write_text(json.dumps(state, indent=1) + "\n")
    elif failure and guide.failure_picture:
        picture = REPO / ".cache" / f"{SLUG}-replay-failure.png"
        picture.parent.mkdir(exist_ok=True)
        picture.write_bytes(guide.failure_picture)
        print(f"The screen at that moment: {picture}")
    for item in guide.off_route if guide else []:
        print(f"Not the reader's route in {item['step']}: {item['why']}")
    sys.exit(1 if failure or not results or not all(r["passed"] for r in results) else 0)


if __name__ == "__main__":
    main()
