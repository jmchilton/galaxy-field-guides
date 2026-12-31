# Decisions

Choices made while building, so that nobody has to guess why. Add new ones at the end: what we chose, why, and what would change it. "Goal" means a goal in `planning/DESIGN_GOALS.md`.

## Content is plain Markdown, with no custom components (goals 5, 8, 9, 39)

Steps, boxes and solutions are ordinary lists, quotations and `<details>` with fixed first words. One remark plugin and one stylesheet turn them into numbered steps, tick boxes and colored boxes. Goal 9 first expected Vue or MDX components, and was reworded on 2026-12-30 to say this.

**Why:** the same file reads correctly on GitHub, in the hub with no changes, and in Quarto, so the source is its own fallback. We tested the hub and Quarto. The plugin and the stylesheet are the portable parts.

**What would change it:** a guide that needs something interactive, such as a quiz that marks answers. Then allow `components: true` for that guide. The hub check already builds pages as MDX.

## Statuses are worked out, never typed (goals 14, 25, 32)

`src/lib/status.mjs` reads the run and review records, and the validator uses the same functions for publishing. The rules are in "What the page says about its status" and "Publishing" in `docs/CONTENT.md`. The entries below from 26 December say why they are as they are.

**Why:** a page can't claim more than its evidence, and an agent can't publish by editing one line.

## A replay never counts as a literal run (goal 23)

A literal run is needed to publish. A replay is for upkeep and screenshots.

**Why:** a script knows where to click, so it passes even if the page is wrong.

## Evidence doesn't expire (goal 37 was dropped)

The page shows the date and Galaxy version of each check. Nothing turns stale by itself. `pnpm check:online` reports what has changed outside.

## "Checkable" means a script can check Galaxy's state (goal 4)

Whether the reader understood is for people to judge. News and opinion are out of scope. Whether other user documentation, such as feature reference, belongs here isn't decided.

**What would change it:** a decision to cover wider user documentation.

## Link to GTN FAQs, and embed them only when needed (goal 18)

The converter, the pinning and the drift check work, and the license allows copying (`docs/GTN_FAQS.md`). No guide needs a FAQ inside a step yet, so none is copied. There is no job that opens a pull request with updates, because there is nothing to update.

## Evaluation starts small (goal 26)

We record completion, departures, wrong results and the catch rate of reviewers. There is no overall score, no comparison of models, and no public benchmark. Rubric scores from agents are advice, because nobody has compared them with people's.

## OTTR conversion renders in the real template (goal 29)

`pnpm ottr` renders each chapter with Quarto inside OTTR's own template at a pinned commit, and compares every word and part with the guide, and code boxes character by character. Boxes use OTTR's box styles. Questions stay as text with fold-out solutions, not graded quizzes. Leanpub and Coursera copies aren't covered.

## Same versions as the hub, but pnpm (goal 6)

The hub uses npm. We use pnpm because it is stricter about undeclared packages, and nothing in the content depends on it. TypeScript is held at 6, because `astro check` doesn't support 7 yet.

## Vue only where the page must change by itself (goal 6)

Only the progress bar is a Vue component, with Reka UI for its accessible progress element. Tick boxes, fold-outs and the menu are plain HTML and work without JavaScript. Ticks are kept in the reader's browser and never sent anywhere.

## A dark theme now (goal 7)

The hub defines dark values and doesn't use them yet. We do, following the reader's system setting with a switch. The colors are the hub's own, copied and checked for drift.

## Names come from the GTN, without emails (goal 13)

`pnpm sync:gtn` copies only the names, ORCID iDs and titles that pages use, at a pinned commit. The GTN files also hold emails and other details that we don't need.

## Foundry's prose rules are copied in part (goal 21)

We copy two sections of Foundry's documentation skill at a pinned commit. `skills/shared/writing.md` adds rules for tutorials and allows the word "harness". The validator reads the list of banned words from the copy. `foundry-content-cycle` isn't copied.

**What would change it:** Foundry moving the shared rules to their own file.

## One folder of skills for every agent tool (goal 21)

`skills/` is the source. `.claude/skills` and `.agents/skills` are links to it, which is where Claude Code, Codex and others look.

## One setting for the site's address

The site is a preview at `https://jmchilton.github.io/galaxy-field-guides/`. That address, or `SITE_URL`, is the only setting. Astro's `base` and every link come from it, through `sitePath()` in `src/site.config.mjs`, so the site also works at the top of a domain. Guides keep links such as `/guides/<slug>/`, which the hub and OTTR conversions understand, and the site adds its path when it renders them. In the Markdown copy (`index.md`) they get the full address, because that text is read elsewhere too. `pnpm check:site` fails on any address that leads outside the path or to nothing, and CI also checks a build for the top of a domain.

GitHub Pages can't use our `robots.txt`, because search engines read it only at the top of a domain. `noindex` on the pages keeps drafts out of search engines. `idAuthority` is still a placeholder, so nothing can be published yet.

If the site moves, change the address and the links in `README.md`. GitHub Pages redirects old addresses only if the new domain is set there.

## Drafts are built but not listed (goal 12)

A draft has a page, marked as a draft and hidden from search engines, so reviewers can open it. Lists show drafts only in `pnpm dev` or with `SHOW_DRAFTS=1`, which the public preview uses. There, each card says "Draft", and the home page and the list of guides say that no person has approved them. Feeds, the catalog, `llms.txt` and the sitemap never list drafts, and a check on the built site makes sure. A topic or tag with only drafts has `noindex` too.

## The test server is the release, and fixes are a second mode (goal 23)

`server.py start` runs `release_26.2` unmodified. `start --fixes` adds the open workbook fixes. Both share one database and one set of accounts, and only one runs at a time.

**Why:** a guide must match what readers have. The second mode shows which warnings can go once a fix is out.

**What would change it:** a fix that changes the database. Then it needs its own database.

## Galaxy scripts are Python with their packages listed inside

`uv run` reads each script's packages from its first lines, so there is no Python environment to look after. State checks use only Python itself, so CI, skills and people can run them anywhere.

## Pinned tools can come from GitHub

`install-tools --from-github` loads tools from a tools-iuc commit under their Tool Shed names. The Tool Shed didn't answer for all of 2026-12-26.

**What would change it:** nothing, if the Tool Shed is up. It stays the normal way.

## The workbook guide asks a question that GC content can answer

It asks whether libraries with one label look alike, and whether any looks like more than one phage. The outline asked whether each library holds the phage on its label, which GC content can't show.

## The workbook guide uses the wizard twice, not the upload icon

The icon does nothing on 26.2 (`docs/galaxy-findings.md`). When a release fixes it, section 3 can lose a step.

## Two lines instead of fourteen colors (goal 7)

MultiQC colors all lines by FastQC's grade. The guide has the reader hide the other libraries in the report, which leaves two lines and then four. Shape and position show the result, so color isn't needed.

**What would change it:** a MultiQC with colors and dashes by sample.

## The lab sheet was made for teaching, and says so

Every name, date, place and link in it is from public records, but no lab wrote it. The guide says "imagine", and the file's description says it was made for teaching.

## Evidence is tied to content with a fingerprint (goals 2, 14, 36)

A run covers what a reader does: the steps with their boxes, downloads, data, tool and workflow versions, and the oldest Galaxy version. A review covers the whole page and its records. An approval also covers the people named and the versions. When the content changes, the evidence shows as being about an earlier version and stops counting. `pnpm fingerprint` writes it, and for a run it reads the page at the commit that was followed.

**Why:** before this, an agent could change a step after approval and publish it. A fingerprint works in CI, which has only the newest commit. Two sizes keep a typo in the introduction from costing a literal run.

**Left out of the steps:** screenshots, because they are taken after the run, and text between steps. So anything the reader must do goes in a step. **Left out of the page:** what `pnpm check:online` reports, so that weekly upkeep doesn't cancel an approval.

**What would change it:** full reviews after every page change slowing real work. The coordinator chose to keep them for now, and we'll revisit it then. A review could cover parts of a page.

## A corrected page needs a new literal run (goal 32)

A run that found a mistake in the page or in Galaxy doesn't count, even after the correction, because nobody has followed the corrected page. Slips by the agent or its surroundings are allowed if explained.

## The newest evidence wins

This holds for literal runs, replays and reviews, whatever their order in the files. On one day the higher run number is newer, and between two reviews of the same page the worse one counts. Every folder in `runs/<slug>/` must be listed, so a failed run can't be left out.

## Publishing needs approved science and Galaxy reviews (goal 25)

Both must be about the current page. A newest review of any kind that asks for changes stops publication. Teaching and accessibility reviews aren't required, and the page says when they are missing. An exploratory run is required too, because the About page promises one (goal 31).

## Only people maintain, approve or review as experts (goal 2)

An organisation or a grant can't. "Approved" appears only while the approval covers the current version. A pathway needs a maintainer and an approval too, because it also tells readers what to do.

## Runs count from the first release candidate on

A release candidate (26.2.rc1) and a release with later fixes (26.1.3.dev0, 26.2.1.dev0) count, because public servers run them. On 26 December 2026 usegalaxy.org ran a release candidate, and usegalaxy.eu and usegalaxy.org.au reported 26.1.3.dev0. A `dev` version from before the first release (26.3.dev0, 26.3.0.dev0) never counts, because it can still change a lot. The page always shows the exact version.

26.2.1.dev0 comes before 26.2.1. It is new enough for a guide that needs 26.2, but not for one that needs 26.2.1. The rules are in `src/lib/versions.mjs`.

At first no `dev` version counted, so no run on usegalaxy.eu or usegalaxy.org.au could have supported publication.

## The site refuses to build around the rules

`astro build` runs the validator first, and stops if a guide or pathway with `draft: false` has an error. `draft` must be written out, because a forgotten line used to mean published.

## AI authorship is stated wherever a guide travels (goal 1)

The citation, the JSON-LD, the catalog and each feed entry say that AI agents wrote it. schema.org allows only people and organisations as authors, so the site is the author, `digitalSourceType` marks the text as made by a model, and maintainers are under `maintainer`. We don't use `accountablePerson`, because it means legally accountable.

## Feed IDs have their own setting

They start with `idAuthority` in `src/site.config.mjs`, a domain the project owns, and use each guide's `guide_id` instead of its address. Nothing can be published while the setting is a placeholder, because changing it later would show every guide to feed readers again.

## An optional extension is a second guide

Sections can't be optional, because progress, literal runs, tools and servers belong to a whole guide.

## Retired guides aren't marked yet (goal 27)

No guide has been published, so none can be retired. `skills/update-guide` says what to do by hand. The first retirement should add a field that shows a notice, leaves the guide out of lists, and sets `creativeWorkStatus` to "Archived".

## The story comes before the details

The opening paragraphs stand above "Before you start". On a phone the story used to begin three screens down. It now begins at the end of the first one, after the title and the draft notice.

How a page was made and checked matters to us more than to most readers, who come to do an analysis. So the checks, what we know about each server, the note for screen readers and the help with trouble in Galaxy are folds at the end of "Before you start", and the record at the end of the page is folded too. What a reader must not miss stays open: that a page is a draft, and that steps may no longer work. The home page and "How we make guides" say that AI agents write the guides.

**What would change it:** readers who miss that they need an account or an hour. The time and the Galaxy version are in the header for that reason.

## One button clears and brings back the ticks

**Clear** becomes **Undo** until the next tick. A question before clearing would interrupt everybody, and one button never loses the keyboard focus. The review suggested moving the focus to the Start link, but then **Undo** would be harder to find.

## A picture has one link, "Full size"

The link stands under the picture and also covers it, so a click on the picture still works. Before, the alt text was the link's name, and nothing said that a picture would open.

## The lost-content check compares one list of parts (goal 34)

Counting parts missed 12 kinds of change, such as two swapped pictures. Now the guide and the copy both become one list of words, each with its place and style. The OTTR and hub checks share it. The guide's side is made by an ordinary Markdown renderer, not by our converter, so a mistake in the converter can't hide itself. The list of parts around the text (`requiredParts`) is written by hand, so a new field on the page needs a line there.

## The browser tests have their own small server

`astro preview` allows one server for each checkout. The tests failed while a literal reader used it, so `scripts/serve.mjs` serves the test site. Builds use `--force`, because Astro keeps rendered Markdown and doesn't notice a change to one of our plugins.

## The workbook guide imports once

The first version imported three libraries with Galaxy's own workbook, then all seven with the lab sheet: 15 steps in the same wizard. The small import tested another file with other headers, so it didn't show that the big one would work. Now readers rename the lab's headers, upload a colleague's sheet with a mistake to find, and import once. That is 20 steps, not 26. Galaxy's workbook is still under "Use your own data", as the place to look up headers.

**What would change it:** beginners who fail at renaming headers but could fill in Galaxy's workbook.

## The mistake to find outlasts the bug fixes

The colleague's sheet has one header that Galaxy doesn't know, so all the reverse reads are left out. An empty row would stop being a mistake once [#25538](https://github.com/galaxyproject/galaxy/pull/25538) is released. Checked with Galaxy's parser on 2026-12-26: the header gives 7 rows on `release_26.2` and also with the fixes merged, and the empty row gives 10 rows without them and 14 with them. The warning about empty rows stays in step 2.6 until a release has the fix.

## Readers find the odd library themselves

Captions, alt text and expected results before the question describe what is visible and don't name the library. Readers also look at the five normal libraries first, because "looks odd" means nothing without them.

## One command sets up a literal reader

`pnpm reader` builds from Git into its own folder, because builds and edits by others changed or blocked the page during the first run. The reader's browser command leaves out scripts, storage, requests and the console. That doesn't stop a reader that wants to cheat, since it still has a shell. So `pnpm reader audit` lists suspicious calls in the transcript, and a person or agent judges them. It is tuned to list too many.

The reader's copy of the site has only the page, its pictures and its downloads. `pnpm reader audit` helps with reviewing the transcript, and a clean one is no proof that the reader used only the page.

**What would change it:** a sandbox in which the reader has only the browser.

A coordinator can prepare a fresh account and temporary session on a trusted loopback Galaxy when the shared server lacks a guide's tools. This lets the launcher check the pinned tools with the reader's permissions while giving the reader a separate browser session. The launcher verifies the coordinator session has ended before starting the frozen page. This mode reports audit reason codes and counts so the transcript's private contents stay with the coordinator. Revisit other Galaxy source revisions when their session and key-status contracts have been checked.

## Literal runs come after the reviews

The first guide had its literal run before the revision, which then removed six steps. A literal run takes an hour with Galaxy, and most reviews need no server, so reviews go first. The replay comes before both, because reviewers need the pictures.

## A run is graded from what it saved (goal 33)

Checks in a run record used to be typed. Now `state.json` is saved with the run, `pnpm grade` writes the checks, and `pnpm test` grades the state again. We didn't add a checker version or an audit field to the record: grading again with today's checker shows more than a version number would. Runs of earlier steps aren't graded again, because today's checker may ask for something else.

**What it can't show:** that the state came from the reader. Somebody could save another history.

## Fingerprints also cover the final task

The first version left out the final task, although readers do it and the checker grades it. FAQ text inside a step, checksums of datasets, revisions of tools and addresses of workflows were missing too. The fingerprints of the recorded runs were calculated again from the pages in Git.

## Workflow tests run here and their results are kept

`pnpm test:workflow` runs Planemo on the local Galaxy, and the result is tied to the workflow and the test by checksum. CI doesn't run it, because it has no Galaxy.

## An approval covers the evidence behind it

The approval's fingerprint includes the newest literal run with its state, and the newest science and Galaxy reviews with their reports. A new one of these needs a new approval. A replay doesn't, so upkeep of a published guide doesn't stop the site from building. The page and the publishing rules now ask the same function.

**Open question for the owner: how does a person prove that an approval is theirs?** Today it is a line in a file that anyone with write access can add, also an agent. We recommend GitHub's own tools: protect `main`, require a review for changes to `provenance.yml` through a `CODEOWNERS` file that names the maintainers, and give agents an account that can't approve. Then the merged pull request is the proof. This needs settings that only the repository's owner can change, and a decision on who the maintainers are.

## Setup says what is missing, and installs as little as it can

`node scripts/preflight.mjs` names what a machine lacks and where to get it. It doesn't install anything, because uv, Docker and mamba are the machine owner's choice. The server script downloads Galaxy if there is no clone. Tools can come from any GitHub repository, not only tools-iuc.

Every check for a tool now asks Galaxy for the exact version (`?tool_version=`). Before, two of the three got a server's newest version and called the right one missing.

## What a page says when something fails

A literal run that fails on a server shows there, and the server no longer counts as one that readers can use. When the newest replay of the current steps fails, a notice stands at the top of the page until a replay or a literal run passes. A replay that only our own computer stopped gives no notice.

**Open: should Galaxy replays run on a schedule?** Not now. They would need a machine that is always on, with about 8 GB of memory, 20 GB of disk and Docker, a Galaxy set up as in `docs/GALAXY_SERVER.md`, a way to record the result as a commit, and somebody who looks at failures. One replay of the first guide takes about four minutes.

## Reviews show plain counts

A tested reviewer is shown as "caught 7 of 10 planted mistakes". There used to be a line at 50% between "checked" and "read", and no evidence for putting it there. `pnpm fingerprint --review` also records which version of the skill was followed, and two reviews can't share a report.

## Claims point to something that can be opened

Evidence of kind `output` names a file of a run, and of kind `source` an address under `sources`. This can't tell whether the file supports the claim. The science review does that.

## The converters compare code and picture names exactly

Two hyphens in code were equal to one, and `chart-old.png` passed for `chart.png`. The hub check now lists what a real move still needs, apart from its result. More work on the FAQ converter and the feeds waits until a guide needs it.

## Long lines of code wrap, with a sign

They scrolled sideways on the screen and were cut off on paper. Now they wrap, and `↳` stands before each part that continues a line. An indent alone looks like the indents of code, and a line number is wrong beside a list of links. The sign is made by the style sheet, so it's never copied. It repeats 40 times, enough for a line of 41 rows.

## A copy button above each box of code

A script in `GuideText.astro` adds it, so a page without JavaScript or without a clipboard has no dead button, and the guides' Markdown stays as it is. The button has a row of its own and never covers text. If the browser refuses to copy, the buttons go away and the text is selected instead. Code inside a sentence has none.

## In the hub, records go to astro/src/data

The hub keeps every YAML file in `content/` under its bare name, so the records of two guides overwrite each other. Longer names here would hide this and change every guide. `docs/HUB.md` has the details.

## Runs that say nothing about the current steps are folded away

"About this guide" shows the newest run of each kind on the current steps, and every run on them that failed or had departures. The rest is in one closed list whose label counts the results, failures first. Reviews work the same way: the newest of each kind is shown, the earlier ones are counted and listed, and each links to its report. Paper shows only the counts and the address of the full record, because the lists took five pages of 26.

## Table cells wrap by column

The hub's plugin keeps every cell of up to 24 characters on one line. In a column of sentences, one short cell then sets the width, and on a phone the other columns held one to three words in a line. Our own plugin runs after it, `src/markdown/rehype-table-columns.mjs`, because the hub's file is a pinned copy. It leaves tables with only short cells alone. In the others, a column of names or numbers (up to 16 characters) stays whole. A column of short phrases (up to 24) wraps only on narrow screens. A column of sentences always wraps and is at least 7.4rem wide, so three of them just fit on a phone of 390 pixels.

We measured all 17 tables of the three guides at 1280, 390 and 320 pixels. "Whole only where every cell is short", without the rest, made one table half as tall again on a phone and still too wide at 320. In the hub, its own plugin applies.

OTTR chapters have a frame around each table too. It always takes the focus, also when the table fits, because a script to change that isn't worth it.

## A push to main puts the preview online

The job `deploy` in `check.yml` publishes the build that `check` tested, after `check`, `ottr` and `hub` passed. It never runs for a pull request, and only it may write to GitHub Pages. It is in the same workflow, because then nothing has to ask whether the checks of this commit passed. The price: pushes to `main` wait for each other, so that a new one can't cancel a deployment. If several wait, GitHub keeps only the newest.

## A review signs a commit, not the files in the folder

`pnpm fingerprint --review` used to sign the page as it was in the folder. Once that held somebody else's uncommitted edit, which the reviewer hadn't read. Now `--review` and `--approval` always sign a commit: the one named with `--at`, or the newest. Without `--at` they stop if a file that counts has uncommitted changes. We compare fingerprints instead of asking Git which files changed, so a new entry under `reviews` or a comment in YAML doesn't stop anyone.

This can't tell whether the newest commit is the one that was read, so the skills ask for `--at`. We didn't make it required, because then people would copy `HEAD` into it without looking.

`--run` always used `page_commit`, so it had no such gap. A replay refused to record itself while the guide had uncommitted changes. Now it does so for the embedded FAQs too.

## A guide in Orbit is a list of messages, checked by the guide's own checker

We want to know whether Orbit can teach the same science. A second set of expected results would drift away from the first, so `evals/<slug>/checks.py` grades Galaxy after a conversation as it does after clicks. The route names the guide's objectives in the guide's words, and `pnpm orbit check` finds one that was dropped. Answers are compared with patterns, not judged by another model: that is cheap and the same every time, but it can't tell a good explanation from a bad one. If people start to use these routes, a review by a person or an agent has to come first.

Orbit runs in a container, because without a person it only works with its questions switched off. Its approval of each run stays on. Our script approves a proposal only if it has the settings that the learner gave, because reading a proposal is part of what the learner does. We don't talk Orbit out of a check: what it won't run, the learner runs by hand.

For readers, a guide in Orbit is a second page of the same guide, not a guide of its own, so the lists show the same science once. It has its own status, because the reviews of a guide say nothing about a conversation. Its messages are copied from the route when the site is built, so that readers send what we tested. Every new guide gets such a page (`skills/orbit-page`). It doesn't hold back the publication of the guide, because its science doesn't depend on Orbit.

GTN stops can link to a local Orbit adaptation under `/orbit/gtn/<topic>/<name>/`. The GTN topic and tutorial name identify the original and the corresponding local files, so the pathway has one stop with two routes through it. The adaptation follows the existing draft boundary for Orbit pages. Revisit the publishing gate when maintainers can approve an Orbit page independently.

Orbit runs can take the path to a private account file supplied by the person who registered that account on the pilot's trusted loopback Galaxy. The runner and a caller-only checker launcher enforce their own request boundaries alongside the development Galaxy's normal account creation flow. Revisit support for wider endpoints when Orbit binds its credential-bearing requests to the selected origin.

## A guide on a phone is the same text with a list of changes

Most of a guide is the same on a phone: the science, the questions and nearly every label. A second copy would drift away from the first, so `phone/<slug>/phone.yml` holds only what differs, as exact words to replace. When somebody edits a sentence that a change was made for, the check and the build fail, and that person has to look. We didn't put both versions into `index.md`, because every reader of the source, the hub and OTTR would then see them.

The replays and the checkers are the same too, with `--phone`. They run on a separate Galaxy, because the layout is an unmerged proposal, and their results are in `phone/`, not in `runs/`.

**What would change it:** a release of Galaxy with the layout. Then these pages need a way to be approved. If a guide needs a change in most of its steps, a guide of its own for phones is better than a long list.

## Steps say what they run, and a saved run proves it

`runs` in `steps.yml` has the tool or workflow, its inputs and the settings that matter. Dannon's agent asked for it while working on Orbit, and it helps any program that wants to do or check a guide. It uses Galaxy's own names for settings, because the labels on the screen are on the page already.

It stays out of the page's fingerprint. Reviewers read the page, and a script can compare `runs` with the page and with what Galaxy saved, which is stricter than reading it. With it in the fingerprint, adding it would have ended every review. Imports have no record yet: `depends.yml` has their links, and a saved job doesn't have their settings.

**What would change it:** showing `runs` to readers. Then it needs a review like the rest of the page.

## Saved results can be the input to a draft exercise

A model workflow can be verified on an isolated test server before a participant server exists. A saved-results exercise gives the reader a real report and a task they can complete today. The guide declares `uses_saved_results: true` so both pages show the report as the prerequisite. The evidence records how the report was produced and which reader and workflow checks remain open. When the reader's steps begin to use a live Galaxy, remove the flag and test the steps on that server.

## A guide may teach GTN material again in its own words (goals 3, 19)

John decided this on 2026-12-31. Galaxy basics can be taught again where the reader needs them. For the science behind a method, a guide links to the GTN or another good source. The outline says where the guide overlaps existing material. Copied GTN text still stays as it is, and a guide that follows a GTN tutorial closely names it and its authors.

**Why:** goal 3 said to cover only what is missing. A reader can't follow a guide that sends them elsewhere for each basic step, so some overlap is inevitable.
