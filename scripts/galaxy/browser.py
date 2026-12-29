"""Drive Galaxy in a browser the way a reader does, for the replays in replays/<slug>/replay.py.

Needs playwright and pyyaml. See docs/GALAXY_SERVER.md.

`GalaxyPage` holds Galaxy actions that any guide can use. `Replay` ties them to a guide: it knows the steps in
steps.yml, checks that every label the page prints is really used and visible, times the steps, takes the
screenshots and writes the run record.
"""

import contextlib
import json
import re
import subprocess
import time
from datetime import date
from pathlib import Path

import yaml
from playwright.sync_api import Keyboard, Locator, sync_playwright
from playwright.sync_api import TimeoutError as PlaywrightTimeout

REPO = Path(__file__).resolve().parents[2]
SIZE = {"width": 1400, "height": 1000}
# The phone of Galaxy's own tests (lib/galaxy/selenium/driver_factory.py). Emulated in Chromium, so not a test of Safari
PHONE = {"viewport": {"width": 412, "height": 839}, "device_scale_factor": 2.625, "is_mobile": True, "has_touch": True}
SMALLEST_TARGET = 24  # CSS pixels, WCAG 2.2, 2.5.8
TOP_BAR = 40  # the height of the dark bar at the top of Galaxy, which shows the name of the account


class GalaxyPage:
    def __init__(self, page, account):
        self.page, self.account, self.url = page, account, account["url"]

    @property
    def center(self):
        # A notebook and the workflow editor have a second element with this ID, inside the first one
        return self.page.locator("#center").first

    def show_history(self):
        """On a wide screen the history is always there."""

    def show_middle(self):
        """The history covers nothing on a wide screen."""

    def in_sight(self, target):
        """Whether a reader can scroll to it and see it."""
        return target.evaluate(IN_SIGHT)

    def sign_in(self):
        p = self.page
        p.goto(f"{self.url}/login/start")
        p.fill('input[name="login"]', self.account["username"])
        p.fill('input[name="password"]', self.account["password"])
        p.get_by_role("button", name="Login", exact=True).click()
        self.wait_until_ready()

    def wait_until_ready(self):
        self.page.get_by_text("Activities", exact=True).wait_for()
        self.page.locator(".history-index, #current-history-panel").first.wait_for()

    def home(self):
        """Click the Galaxy logo."""
        self.page.locator("#masthead").get_by_label("homepage").click()
        self.page.wait_for_timeout(700)

    def name_history(self, name):
        self.show_history()
        p = self.page
        p.get_by_role("button", name="Edit", exact=True).or_(p.locator('[data-description="editor toggle"]')).first.click()
        p.locator('[data-description="name input"]').or_(p.get_by_label("Name", exact=True)).first.fill(name)
        p.get_by_role("button", name="Save", exact=True).click()
        p.get_by_role("heading", name=name).or_(p.locator('[data-description="name display"]', has_text=name)).first.wait_for()

    def new_history(self, name):
        self.show_history()
        self.page.get_by_role("button", name="Create new history").click()
        self.page.wait_for_timeout(1500)
        self.name_history(name)

    def item(self, name):
        """The newest history item whose title is exactly `name`, or matches a pattern."""
        self.show_history()
        # Only the history panel: the page in the middle can list the same kind of item after a tool has run.
        # Match the title alone: an unfinished or failed item has hidden status text in front of its number.
        title = name.pattern if isinstance(name, re.Pattern) else re.escape(name)
        return self.page.locator("#current-history-panel, .history-index").first.locator(".content-item").filter(
            has=self.page.locator(".content-title", has_text=re.compile(rf"^\s*{title}\s*$"))).first

    def wait_until_done(self, name, seconds=600):
        """Wait for a green item, as a reader does. Stop at once if it turns red."""
        item, end = self.item(name), time.time() + 180  # Galaxy once answered nothing for 92 s while the machine was very busy
        while True:
            try:
                item.wait_for(timeout=5000)
                break
            except PlaywrightTimeout:
                if time.time() > end:
                    raise
                self.show_history()  # on a phone, Galaxy closes it when it opens another page, such as the one after a tool has run
        end = time.time() + seconds
        while time.time() < end:
            self.show_history()
            look = f"{item.get_attribute('class')} {item.get_attribute('data-state')}"
            if "alert-danger" in look or "error" in look or "failed" in look:
                raise AssertionError(f"history item {name!r} turned red: {' '.join(item.text_content().split())}")
            if "alert-success" in look or re.search(r"\bok\b", look):
                return item
            self.page.wait_for_timeout(1000)
        raise AssertionError(f"history item {name!r} not green after {seconds} s: {look}")

    def open_tool(self, search, title):
        """Open the Tools panel if needed, search, and click the tool."""
        p = self.page
        box = p.get_by_placeholder("search tools")
        if not box.is_visible():
            p.locator("#activity-tools, .activity-item").filter(has_text=re.compile(r"^\s*Tools\s*$")).first.click()
        box.fill(search)
        p.locator(".toolTitle, .tool-panel-label, .unified-panel a").filter(has_text=title).first.click()
        p.get_by_role("button", name="Run Tool").first.wait_for()
        p.wait_for_timeout(800)

    def field(self, label):
        """The part of a tool form with this label."""
        return self.center.locator(".ui-form-element").filter(has=self.page.locator(".ui-form-title-text, .ui-form-title").filter(
            has_text=re.compile(rf"^\s*{re.escape(label)}\s*$"))).last

    def upload_through(self, click_target, path):
        """Click something that opens a file dialog, and choose a file."""
        with self.page.expect_file_chooser(timeout=10000) as chooser:
            click_target.click()
        chooser.value.set_files(path)


class PhonePage(GalaxyPage):
    """Galaxy's phone layout: the history and the side panels cover the page in the middle, one at a time."""

    def __init__(self, page, account):
        super().__init__(page, account)
        self.trouble = []  # what a finger or an eye would have trouble with: {kind, what}

    @property
    def history_button(self):
        return self.page.locator('[data-description="compact history toggle"]')

    def wait_until_ready(self):
        self.history_button.wait_for()

    def show_history(self):
        if self.history_button.get_attribute("aria-pressed") != "true":
            self.history_button.click()
            self.page.wait_for_timeout(300)

    @contextlib.contextmanager
    def sideways(self):
        """Turn the phone. Most phones are then wide enough for the layout of a computer."""
        upright = self.page.viewport_size
        self.page.set_viewport_size({"width": upright["height"], "height": upright["width"]})
        self.page.wait_for_timeout(800)
        try:
            yield
        finally:
            self.page.set_viewport_size(upright)
            self.page.wait_for_timeout(800)

    def double_tap(self, target):
        """In a table that is edited in place, one tap only marks the cell, and the phone shows no keyboard."""
        target.scroll_into_view_if_needed()
        box = target.bounding_box()
        for _ in range(2):
            self.page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            self.page.wait_for_timeout(120)

    def drag(self, target, right):
        """Put a finger on something and move it to the right."""
        box, browser = target.bounding_box(), self.page.context.new_cdp_session(self.page)
        if min(box["width"], box["height"]) < SMALLEST_TARGET:
            self.trouble.append({"kind": "small", "what": f"the line to pull is {box['width']:.0f} by {box['height']:.0f}"})
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        touch = lambda kind, *points: browser.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": p, "y": y} for p in points]})  # noqa: E731
        touch("touchStart", x)
        for moved in range(10, right + 1, 10):
            touch("touchMove", x + moved)
            self.page.wait_for_timeout(30)
        touch("touchEnd")
        browser.detach()

    def show_middle(self):
        if self.history_button.get_attribute("aria-pressed") == "true":
            self.history_button.click()
            self.page.wait_for_timeout(300)


# What a finger has to hit. The script often finds the words inside a button, which are smaller than the button
TARGET = """e => {
  const target = e.closest('button, a, label, input, select, textarea, [role=button], [role=option], [role=gridcell], [role=tab], .multiselect, .activity-item, .card, .g-card, .content-item') ?? e;
  const { left, right, width, height } = target.getBoundingClientRect();
  return { left, right, width, height, screen: innerWidth, text: (target.innerText || target.title || target.getAttribute('aria-label') || target.tagName).trim().split('\\n')[0].slice(0, 60) };
}"""
# How far the page and the part in the middle reach over the right edge of the screen
OVERFLOW = """() => Object.fromEntries([['page', document.documentElement], ...[...document.querySelectorAll('#center, .center-scroller')].map(e => ['middle', e])]
  .map(([name, e]) => [name, e.scrollWidth - e.clientWidth]).filter(([, more]) => more > 1))"""


# Whether the element is on top at its middle after scrolling there. Playwright calls it visible even if a box around it has no height
IN_SIGHT = """e => {
  e.scrollIntoView({ block: 'center' });
  const { left, top, width, height } = e.getBoundingClientRect();
  const hit = document.elementFromPoint(left + width / 2, top + height / 2);
  return Boolean(hit && (e.contains(hit) || e.closest('button, a')?.contains(hit)));
}"""
# Whether a phone would show its keyboard now
TEXT_FIELD = "() => document.activeElement.matches('input, textarea, [contenteditable=true]')"


@contextlib.contextmanager
def taps(found):
    """Turn every click into a tap, and report to `found(kind, what)` what a finger would have trouble with.

    Playwright scrolls sideways to a button by itself, so a script can press what a reader doesn't see.
    """
    click, typing, press = Locator.click, Keyboard.type, Keyboard.press

    def type_text(self, text, **options):
        page = keyboards.get(self)
        if page and not page.evaluate(TEXT_FIELD):
            found("no keyboard", f"{text!r} was typed, and nothing on the screen takes text")
        typing(self, text, **options)

    def press_key(self, key, **options):
        if key == "Tab" or "+" in key:
            found("no such key", key)
        press(self, key, **options)

    def tap(self, **options):
        self.wait_for(timeout=options.get("timeout"))
        box = self.evaluate(TARGET)
        if box["left"] < -1 or box["right"] > box["screen"] + 1:
            found("off the side", f"{box['text']!r} from {box['left']:.0f} to {box['right']:.0f} of {box['screen']}")
        if min(box["width"], box["height"]) < SMALLEST_TARGET - 0.5:
            found("small", f"{box['text']!r} is {box['width']:.0f} by {box['height']:.0f}")
        self.tap(**options)

    keyboards = {}
    Locator.click, Keyboard.type, Keyboard.press = tap, type_text, press_key
    try:
        yield keyboards
    finally:
        Locator.click, Keyboard.type, Keyboard.press = click, typing, press


@contextlib.contextmanager
def signed_in(account_path, scale=1, size=SIZE, phone=False):
    """A signed-in GalaxyPage in its own headless browser."""
    account = json.loads(Path(account_path).read_text())
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        screen = PHONE if phone else {"viewport": size, "device_scale_factor": scale}
        context = browser.new_context(**screen, permissions=["clipboard-read", "clipboard-write"] if phone else [], color_scheme="light", accept_downloads=True)
        page = context.new_page()
        page.set_default_timeout(20000)
        galaxy = (PhonePage if phone else GalaxyPage)(page, account)
        with taps(lambda kind, what: galaxy.trouble.append({"kind": kind, "what": what})) if phone else contextlib.nullcontext({}) as keyboards:
            keyboards[page.keyboard] = page
            galaxy.sign_in()
            try:
                yield galaxy
            finally:
                browser.close()


def read_yaml(text):
    """Like our JavaScript tools, which follow YAML 1.2. Python's reader turns a label Yes, No, On or Off into true or false."""
    class Loader(yaml.SafeLoader):
        yaml_implicit_resolvers = {
            first: [(tag, pattern) for tag, pattern in found if tag != "tag:yaml.org,2002:bool"]
            for first, found in yaml.SafeLoader.yaml_implicit_resolvers.items()}
    Loader.add_implicit_resolver("tag:yaml.org,2002:bool", re.compile(r"^(?:true|false)$"), list("tf"))
    return yaml.load(text, Loader)


class Replay:
    phone = False

    def __init__(self, slug, galaxy, images=None, every_step=False):
        self.slug, self.galaxy, self.page = slug, galaxy, galaxy.page
        self.phone = isinstance(galaxy, PhonePage)
        self.wording, self.trouble = None, {}
        if self.phone:  # the labels of the phone page
            page = json.loads(subprocess.run(["node", "scripts/phone.mjs", "steps", slug], cwd=REPO, check=True, capture_output=True, text=True).stdout)
            self.wording, steps = page["wording"], page["steps"]
        else:
            steps = read_yaml((REPO / f"content/guides/{slug}/steps.yml").read_text())["steps"]
        self.steps = {s["id"]: s for s in steps}
        self.images, self.every_step = Path(images) if images else None, every_step
        self.failure_picture = None
        self.timings, self.off_route, self.notes, self.done, self._used, self._now = [], [], {}, [], set(), None
        self._aside = False
        self.blocked = False  # stopped by something that says nothing about the guide, such as a download that failed

    @contextlib.contextmanager
    def _named(self, name):
        """Keep a picture of the screen if something goes wrong, and say where it happened."""
        print(f"{name} …", end=" ", flush=True)
        try:
            yield
        except (AssertionError, PlaywrightTimeout) as problem:
            self.failure_picture = self.below_top_bar()
            raise AssertionError(f"{name}: {problem}") from problem

    def below_top_bar(self):
        """The whole window without Galaxy's top bar. A run record is public, so it can't hold the name of an account."""
        size = self.page.viewport_size
        return self.page.screenshot(scale="css", clip={"x": 0, "y": TOP_BAR, "width": size["width"], "height": size["height"] - TOP_BAR})

    @contextlib.contextmanager
    def aside(self):
        """For a recovery, whose labels are in a box on the page and not in steps.yml: don't compare them."""
        before, self._aside = self._aside, True
        try:
            yield
        finally:
            self._aside = before

    @contextlib.contextmanager
    def task(self, name):
        """Something the page asks for outside its steps, such as the final task. Its labels aren't in steps.yml either."""
        assert self._now is None, f"{name} started inside {self._now}"
        start = time.time()
        with self._named(name), self.aside():
            yield
        seconds = round(time.time() - start)
        self.timings.append({"step": None, "seconds": seconds, "note": name})
        print(f"{seconds} s")

    @contextlib.contextmanager
    def step(self, step_id):
        assert step_id in self.steps, f"{step_id} is not in steps.yml"
        assert self._now is None, f"{step_id} started inside {self._now}"
        self._now, self._used, self._shot, start = step_id, set(), False, time.time()
        with self._named(step_id):
            yield
        if self.phone:
            wide = [{"kind": "too wide", "what": f"the {part}, by {more} pixels"} for part, more in self.page.evaluate(OVERFLOW).items()]
            found = [dict(pair) for pair in dict.fromkeys(tuple(one.items()) for one in [*self.galaxy.trouble, *wide])]
            self.galaxy.trouble.clear()
            if found:
                self.trouble[step_id] = found
        unused = self.labels(step_id) - self._used
        assert not unused, f"{step_id}: the page names {sorted(unused)}, but the replay never used them"
        wanted = self.steps[step_id].get("screenshot")
        assert bool(wanted) == self._shot, f"{step_id}: steps.yml says screenshot {wanted}, and the replay {'took one' if self._shot else 'took none'}"
        seconds = round(time.time() - start)
        self.timings.append({"step": step_id, "seconds": seconds})
        if self.every_step:
            self.page.wait_for_timeout(500)
            self.page.screenshot(path=self.images / f"after-{step_id}.png")
        self.done.append(step_id)
        self._now = None
        print(f"{seconds} s")

    def open_history(self):
        """Where the page tells phone readers how. On a wide screen the history is there already."""
        if self.phone:
            self.label("History")
        self.galaxy.show_history()

    def labels(self, step_id):
        return {x if isinstance(x, str) else x["name"] for x in self.steps[step_id].get("labels") or []}

    def label(self, text):
        """`text`, after checking that the page prints it in this step. Use it wherever a reader reads a label."""
        if self._aside:
            return text
        assert text in self.labels(self._now), f"the page doesn't name {text!r} in {self._now}: {sorted(self.labels(self._now))}"
        self._used.add(text)
        return text

    def sees(self, text, within=None):
        """Check that a label is visible on the screen."""
        (within or self.page.locator("body")).get_by_text(self.label(text)).locator("visible=true").first.wait_for()

    def leaves_route(self, why):
        """Say so when the script can't do what the reader does."""
        self.off_route.append({"step": self._now, "why": why})

    def note(self, what):
        """Something worth knowing about this step in the run record, such as a recovery that was needed."""
        self.notes[self._now] = f"{self.notes[self._now]} {what}" if self._now in self.notes else what
        print(f"({what})", end=" ", flush=True)

    def screenshot(self, *targets, pad=12, box=None, full=False):
        """Save this step's screenshot, cropped to the targets."""
        self._shot = True
        name = self.steps[self._now].get("screenshot")
        assert name, f"steps.yml has no screenshot for {self._now}"
        if not self.images:
            return
        self.page.mouse.move(3, self.page.viewport_size["height"] - 4)
        self.page.wait_for_timeout(600)
        if not full and not box:
            edges = [t.bounding_box() for t in targets]
            left, top = min(b["x"] for b in edges) - pad, min(b["y"] for b in edges) - pad
            right, bottom = max(b["x"] + b["width"] for b in edges) + pad, max(b["y"] + b["height"] for b in edges) + pad
            left, top, right, bottom = max(0, left), max(0, top), min(self.page.viewport_size["width"], right), min(self.page.viewport_size["height"], bottom)
            box = {"x": left, "y": top, "width": right - left, "height": bottom - top}
        self.page.screenshot(path=self.images / name, clip=None if full else box)

    def finish(self):
        missed = [s for s in self.steps if s not in self.done]
        assert not missed, f"the replay left out {missed}"


def write_phone_run(run_id, slug, facts, commit, checks, replay, failure=None, state=None):
    """Write phone/<slug>/runs/<id>/. It isn't in runs/, because no run on an unreleased Galaxy counts for a guide."""
    folder = REPO / "phone" / slug / "runs" / run_id
    folder.mkdir(parents=True)
    result = {
        "date": date.today().isoformat(), "page_commit": commit, "wording": replay.wording,
        "galaxy": {key: facts[key] for key in ("version", "commit", "patches")}, "screen": PHONE["viewport"],
        "result": "pass" if not failure and checks and all(c["passed"] for c in checks) else "blocked" if replay.blocked else "fail",
        **({"failure": failure.splitlines()[0]} if failure else {}),
        "steps": [{"step": t["step"], "seconds": t["seconds"], **({"note": t["note"]} if t.get("note") else {}),
                   **({"trouble": replay.trouble[t["step"]]} if t["step"] in replay.trouble else {})} for t in replay.timings],
        "notes": replay.notes, "off_route": replay.off_route,
        "checks": [{"check": c["check"], "passed": c["passed"]} for c in checks],
    }  # fmt: skip
    (folder / "result.json").write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n")
    if state:
        (folder / "state.json").write_text(json.dumps(state, indent=1, ensure_ascii=False).replace(str(Path.home()), "~") + "\n")
    if failure and replay.failure_picture:
        (folder / "failure.png").write_bytes(replay.failure_picture)
    print(f"Recorded in {folder}")


def committed_page(slug, *more):
    """The commit that holds the page being replayed. A run record has to name one."""
    git = lambda *args: subprocess.run(["git", *args], cwd=REPO, check=True, capture_output=True, text=True).stdout.strip()  # noqa: E731
    changed = git("status", "--porcelain", "content/gtn-faqs", *(f"content/guides/{slug}/{name}" for name in ("index.md", "steps.yml", "depends.yml", "files")), *more)
    if changed:
        raise SystemExit(f"error: commit the guide before recording a run of it:\n{changed}")
    return git("rev-parse", "--short=12", "HEAD")


def tools_used(state):
    """Tool Shed tools and their versions, from the jobs in a saved state. capture.py lists jobs, and state.py puts them with the files."""
    made = [*state.get("jobs", {}).values(), *state.get("datasets", []), *(e for c in state.get("collections", []) for e in c["elements"])]
    found = sorted({f["tool"] for f in made if "/repos/" in (f["tool"] or "")})
    return [dict(zip(("id", "version"), tool.rsplit("/", 1))) for tool in found]


def workflows_used(state):
    """The runs of workflows in a saved state, for the run record. Galaxy's API counts versions from 0 and the screen from 1."""
    runs = sorted(state.get("invocations", {}).items(), key=lambda pair: pair[1]["created"])
    return [{"name": (used := state["workflows"][run["workflow"]])["name"], "version": str(used["version"] + 1), "invocation": key} for key, run in runs]


def write_run(folder, slug, facts, commit, checks, replay=None, failure=None, graded_with=(), state=None, leaves_out=()):
    """Write run.yml for a replay. `facts` comes from server.py status.
    graded_with: the arguments that `pnpm grade` needs to repeat these checks on the saved state.
    state: that state. The tool versions in the record are the ones its jobs used, not the ones the guide asks for.
    leaves_out: sentences for the summary on what this replay never does, besides the steps it did another way."""
    if folder.exists():
        raise SystemExit(f"error: {folder} exists. Give a new run a new number")
    folder.mkdir(parents=True)
    notes = {item["step"]: f"Not the reader's route: {item['why']}" for item in replay.off_route} if replay else {}
    for step, what in (replay.notes if replay else {}).items():
        notes[step] = f"{notes[step]}. {what}" if step in notes else what
    passed = not failure and checks and all(c["passed"] for c in checks)
    record = {
        "id": folder.name, "guide": slug, "kind": "replay", "date": date.today().isoformat(), "page_commit": commit,
        "galaxy": {"version": facts["version"], "commit": facts["commit"], "server": "local", **({"patches": facts["patches"]} if facts.get("patches") else {})},
        "account": "fresh", "agent": None, "access": ["guide-files", "browser", "galaxy-api"],
        "result": "pass" if passed else "blocked" if replay and replay.blocked else "fail",
        "summary": failure.splitlines()[0] if failure else " ".join([f"Repeated {len(replay.done)} steps and passed {len(checks)} checks of Galaxy's state.", *(f"In {item['step']} it {item['why']}." for item in replay.off_route), *leaves_out]),
        "checks": [{"check": c["check"], "passed": c["passed"]} for c in checks],
        **({"graded_with": list(graded_with)} if checks and graded_with else {}),
        "departures": [],
        "tools": tools_used(state or {}),
        **({"workflows": runs} if (runs := workflows_used(state or {})) else {}),
        "timings": [{**t, **({"note": notes[t["step"]]} if t["step"] in notes else {})} for t in replay.timings] if replay else [],
    }
    (folder / "run.yml").write_text(yaml.safe_dump(record, sort_keys=False, allow_unicode=True, width=110))
    subprocess.run(["pnpm", "-s", "fingerprint", slug, "--run", folder.name], cwd=REPO, check=True)
    print(f"Recorded in {folder}. Add {folder.name} to runs in provenance.yml")
