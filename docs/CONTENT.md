# Writing guide content

How a guide is written, and the fields in the four files beside it. `pnpm validate` checks everything on this page and says what to change.

A guide is one folder:

```text
content/guides/<slug>/
  index.md          the page, with frontmatter
  steps.yml         one record per hands-on step
  depends.yml       what the guide relies on, with versions and owners
  provenance.yml    who and what made it, sources, runs, reviews
  images/           screenshots
  files/            files readers download
```

The folder name is the slug and the web address: `/guides/<slug>/`. Use lowercase words joined by hyphens. Don't rename a published guide without adding the old address to `redirect_from`.

## Why plain Markdown

A guide uses only standard Markdown plus two HTML tags, `<a id>` and `<details>`. There are no custom components or special fences. The site looks for the patterns below and turns them into numbered steps, coloured boxes and tick boxes.

Without our plugin, the same file still reads correctly on GitHub, in galaxy-hub and in Quarto: a step is a list item, a box is a quotation that starts with a bold label, and a solution is a fold-out. So the source is its own fallback.

## Steps

A hands-on step is an item in a numbered list that starts with an anchor holding its ID.

```markdown
## 2. Import three libraries

1. <a id="s2.1"></a>In the Activity Bar, click **More**, then **Rule-based Data Import**.
2. <a id="s2.2"></a>Type `RYC first three` in **Name** and click **Import**.

   > **Expected result:** Your history gains one list of three pairs.

   ![The history with one collection called RYC first three](images/s2.2-first-collection.png "The new collection in the history")
```

- **IDs** look like `s2.1`: section 2, step 1. The heading above must start with the same number (`## 2.`). An ID never changes meaning once the guide is published. Add new steps with new IDs, even if the order then looks odd (`s2.1`, `s2.7`, `s2.2`).
- Every item in the list has an ID, or none has. A list without IDs is an ordinary list.
- **Bold means "you will see this text on the screen"**, copied exactly. In a step, don't use bold for anything else.
- `Code` means "type this" or a file name or value.
- Indent everything that belongs to the step by three spaces: paragraphs, boxes, images, tables.
- A step has at most one screenshot. If it needs two, it is probably two steps.
- One action per step where you can. "Click **More**, then **Import**" is fine.

## Boxes

A box is a quotation whose first words are one of these bold labels, with the colon inside the bold text.

| Label | Use it for | Rules |
|---|---|---|
| `**Expected result:**` | What the reader should now see | Only inside a step. Its first paragraph must match `expected` in `steps.yml` |
| `**Question:**` | Something to think about | Needs a `<details>` with `<summary>Solution</summary>` |
| `**Likely mistake:**` | What goes wrong, and the message or sign the reader sees | Needs a paragraph starting `**Recovery:**` |
| `**Tip:**` | An easier or faster way | |
| `**Background:**` | An idea the reader needs, in a few sentences | |
| `**Warning:**` | Something that loses data, costs money or gives a wrong result with no message | |
| `**Your turn:**` | The closing task: a goal and a way to check, with no steps | Needs a `<details>` with `<summary>Check your answer</summary>` |

A quotation that starts with any other bold text ending in a colon is an error, so a misspelled label can't slip through. A quotation without a bold label is an ordinary quotation.

```markdown
> **Question:** Why did three rows become six?
>
> <details>
> <summary>Solution</summary>
>
> Galaxy needs one row per file. It split each row in two.
>
> </details>

> **Likely mistake:** Galaxy says "Failed to find any URI or URL like column in the supplied workbook." The file was saved with its second sheet in front.
>
> **Recovery:** Click the first sheet, save, and upload the file again.
```

Keep the blank lines around the text inside `<details>`. Without them the text isn't read as Markdown.

Boxes can go inside a step (indented) or between steps and paragraphs.

## Images and files

- **Screenshots** live in `images/`. A step's screenshot starts with its ID: `images/s2.2-first-collection.png`. PNG or WebP, at least 1000 pixels wide where the detail matters.
- **Alt text** is required and says what the picture shows that matters here. "Screenshot" alone is an error.
- **Caption**: the quoted text after the path. Optional.
- **Downloads** live in `files/` and are linked normally: `[phage_lab_sheet.xlsx](files/phage_lab_sheet.xlsx)`. List each one in `depends.yml`. The page header collects them with their sizes.
- **Other guides**: `[text](/guides/other-slug/)`. **Same page**: `[step 2.1](#s2.1)`.
- In a draft, a missing screenshot shows a placeholder and a warning. A published guide can't have one.

## Embedding a GTN FAQ

```markdown
<slot name="/gtn-faqs/histories_create_new" />
```

Put it on a line of its own. This is galaxy-hub's own way to include a snippet. The file must exist in `content/gtn-faqs/`; see [`GTN_FAQS.md`](GTN_FAQS.md) for adding one. The text comes with its title, authors, license and source link. We link to FAQs unless a reader needs one in the middle of a step. The step must still make sense without it, because GitHub shows nothing there.

## Sections every guide needs

- `## What you can and can't conclude`: what the result supports, what it doesn't, and how sure we are. Each conclusion also has an entry under `claims` in `provenance.yml`.
- `## Use your own data`: what to change, what the method assumes, and when to stop. A tutorial ends this section with a **Your turn** box. A how-to doesn't need the box.

These two headings have no number, because they hold no steps. Headings go down one level at a time, starting at `##`. The title comes from the frontmatter, so don't write a `#` heading.

## Safe Markdown

galaxy-hub can also read a page as MDX, where a few characters mean something else. So outside code:

- write links as `[text](https://example.org)`, never as a bare address
- don't use `{` or `}`
- write "less than" or put `<` in code
- close HTML tags: `<a id="s1.1"></a>`, `<br />`
- HTML is limited to `a`, `details`, `summary`, `br`, `sub`, `sup`, `kbd` and `slot`.

## Frontmatter

Fields come from galaxy-hub (H) and the GTN (G), with the same names and meanings. Ours are marked E, for extension.

| Field | From | Required | Meaning |
|---|---|---|---|
| `title` | H G | yes | Up to 90 characters |
| `tease` | H | yes | One or two sentences for cards, feeds and search, 40 to 220 characters |
| `date` | H | yes | First publication date. For a draft, the day it was started |
| `draft` | H G | no | `true` until published |
| `guide_type` | E | yes | `tutorial` or `how-to` |
| `topic` | E | yes | One topic slug from `content/topics.yml`. Reuse GTN topic names |
| `tags` | H G | yes | One to eight, lowercase with hyphens |
| `subsites` | H | no | Hub subsites, for example `[global]`. Default `[global]` |
| `level` | G | yes | `Introductory`, `Intermediate` or `Advanced` |
| `time_estimation` | G | yes | `45M`, `1H`, `1H30M` |
| `questions` | G | yes | What the reader will find out |
| `objectives` | G | yes | What the reader will be able to do |
| `key_points` | G | yes | What to remember |
| `requirements` | G | yes | What to know or have first. `[]` if nothing |
| `follow_up_training` | G | yes | Where to go next. `[]` if nothing |
| `edam_ontology` | G | yes | EDAM topic IDs such as `topic_3168` |
| `zenodo_link` | G | no | The input data |
| `answer_histories` | G | no | `label`, `history` (link), `date` |
| `contributions` | H G | yes | People and organisations by role, using GTN IDs. `{}` while nobody has agreed to be named. Never an agent |
| `maintainers` | E | yes | GTN IDs of the people who answer for the page. `[]` in a draft; at least one to publish |
| `version_history` | E | to publish | Newest first: `version`, `date`, `change` (`new`, `major` or `minor`), `summary` |
| `redirect_from` | G | no | Old addresses |
| `license` | G | no | Only if not `CC-BY-4.0` |

Unknown fields are errors. `components: true` is also an error for now, because no guide needs MDX.

`requirements` and `follow_up_training` take the GTN's three kinds, where `internal` always means the GTN, plus one of ours:

```yaml
requirements:
  - type: internal            # a GTN tutorial
    topic_name: introduction
    tutorials: [galaxy-intro-short]
  - type: external
    title: The Unix Shell
    link: https://swcarpentry.github.io/shell-novice/
  - type: none
    title: A Galaxy account
  - type: field_guide         # E: a guide on this site
    guides: [sample-sheet-rnaseq]
```

`contributions` roles are the GTN's: `authorship`, `editing`, `testing`, `ux`, `infrastructure`, `reviewing`, `funding`, `translation`, `data`. IDs must be in the GTN files; run `pnpm sync:gtn` after adding one.

## `steps.yml`

One record per step, in page order. Scripts read this file, so it must agree with the page.

```yaml
guide: workbook-import
steps:
  - id: s2.1
    labels: ["More", "Rule-based Data Import"]
    expected: null
    screenshot: null
  - id: s2.2
    labels: ["Name", "Import"]
    expected: Your history gains one list of three pairs.
    screenshot: s2.2-first-collection.png
```

| Field | Meaning | Checked against the page |
|---|---|---|
| `id` | The step ID | Same IDs in the same order |
| `labels` | On-screen text used in the step, in order of first use | Exactly the bold text in the step, outside boxes |
| `expected` | The result as plain text, or `null` | The first paragraph of the step's **Expected result** box, ignoring Markdown marks and line breaks |
| `screenshot` | File name in `images/`, or `null` | The image in the step |

Some buttons show only an icon. Describe the icon in the text, put its accessible name in bold, and record it like this so that replay scripts and reviewers know a reader can't see the words:

```yaml
labels: [{name: "Upload Completed Workbook", icon: true}]
```

Run `pnpm steps <slug>` to print the records the page implies, or `pnpm steps <slug> --write` to update the file.

## `depends.yml`

Everything the guide relies on. Each entry has a `version` and an `owner`: the project or organisation that can change it.

```yaml
guide: workbook-import
galaxy:
  minimum: "26.2"
  features: [Rule-based Data Import from a workbook]
servers:
  - name: usegalaxy.org
    url: https://usegalaxy.org
    status: expected          # passed, expected, unavailable or unknown
    open_accounts: true       # can anyone register?
    galaxy_version: 26.2.rc1
    checked: 2026-12-23
    note: Has the tools and the version. Nobody has followed the guide there.
tools:
  - id: toolshed.g2.bx.psu.edu/repos/devteam/fastqc/fastqc
    name: FastQC
    version: 0.74+galaxy1
    owner: IUC
    revision: 0123456789ab    # optional: the Tool Shed changeset, 12 hex digits
datasets:
  - name: Vibrio phage reads
    url: https://zenodo.org/records/3263975
    version: "3263975"
    owner: Galaxy Training Network
    license: CC-BY-4.0
    files:                    # optional
      - {name: DRX036147_1.fastq.gz, bytes: 1400000, md5: 0123456789abcdef0123456789abcdef}
files:                        # everything in files/
  - path: files/phage_lab_sheet.xlsx
    description: The lab's own spreadsheet, the starting point
    version: "1"
    owner: Galaxy Field Guides
    sha256: <64 hex digits>
workflows: []                 # name, url or path, version, owner
upstream:                     # bugs and unmerged changes
  - url: https://github.com/galaxyproject/galaxy/pull/25538
    kind: bug                 # bug or pull_request
    title: A blank row ends the import
    status: open              # open, merged, released or closed
    version: 26.2.0           # version affected, or commit for a pull request
    owner: galaxyproject/galaxy
    checked: 2026-12-26
    affects: [s3.2]           # steps to recheck when this changes
    workaround: Count the rows before importing   # or null
```

- `servers.status`: **passed** needs a run on that server listed in `provenance.yml`. **expected** means the version and tools match. A server used only for testing (a local one) doesn't go in this list; it is recorded with the run.
- `pnpm deps:hash <slug>` fills in `sha256` for `files/`.
- When an `upstream` entry becomes `released` and still has a `workaround`, validation fails until the advice is removed.

## `provenance.yml`

```yaml
guide: workbook-import
agents:
  - role: draft               # research, exploratory-run, draft, screenshots, replay, literal-reader, review, update, convert
    model: claude-opus-5-6
    tool: Claude Code         # the program that ran the model
    skill: skills/draft-guide
    skill_version: 1a2b3c4    # commit, or null if no skill was used
    date: 2026-12-27
sources:
  - title: Genome analysis of three novel lytic Vibrio coralliilyticus phages
    url: https://doi.org/10.1016/j.margen.2017.06.005
    version: null             # commit, release or record version, if it has one
    read: abstract            # full, partial, abstract or record
    used_for: The study and genome sizes
existing_material:            # goal 3: what we looked for before writing
  searched: [GTN at 862a5e7, galaxyproject.org, docs.galaxyproject.org]
  date: 2026-12-23
  result: No tutorial covers importing from a workbook. We link to the rule builder tutorial.
claims:
  - text: Library 6-LMG holds more than one genome
    section: What you can and can't conclude
    support: source           # output, source or assumption
    evidence: BioSample SAMD00034152 describes a mix of two phages
runs: [2026-12-27-explore-1, 2026-12-28-literal-1]
reviews:
  - kind: science             # science, galaxy, teaching, accessibility, or expert
    reviewer: {model: claude-opus-5-6, tool: Claude Code}
    date: 2026-12-28
    result: approved          # approved or changes-requested
    report: runs/workbook-import/reviews/2026-12-28-science.md
    catch_rate: {planted: 10, caught: 7, false_alarms: 1, evidence: evals/workbook-import/reviewers.md}
approval: null                # or {by: <maintainer id>, date: 2026-12-30, version: "1.0"}
```

- `reviewer` is either `{model, tool}` or `{person: <GTN id>}`. An `expert` review must be a person who knows the field and has read the cited paper.
- `catch_rate` is `null` if the reviewer hasn't been tested on planted mistakes. The page then says so.

## Run records

Each run has a folder `runs/<slug>/<run-id>/` with a `run.yml`. `provenance.yml` lists the IDs; the details stay with the run.

```yaml
id: 2026-12-28-literal-1      # the folder name
guide: workbook-import
kind: literal                 # exploratory, literal or replay
date: 2026-12-28
page_commit: 1a2b3c4          # the version of the page that was followed; null for exploratory
galaxy: {version: 26.2.0, commit: fe84c387a65, server: local}   # or the server's address
account: fresh                # fresh, existing or admin
agent: {model: claude-opus-5-6, tool: Claude Code, skill: skills/literal-run}   # null if a script did it
access: [rendered-page, guide-files, browser]
result: pass                  # pass, pass-with-departures, fail or blocked
summary: Followed all sections. The final plot matched.
checks:
  - {check: collection_type is list:paired, passed: true}
tools:                        # optional: what was installed at the time
  - {id: toolshed.g2.bx.psu.edu/repos/devteam/fastqc/fastqc, version: 0.74+galaxy1}
timings:                      # optional: supports time_estimation
  - {step: s2.6, seconds: 95, note: download of three libraries}
departures:
  - step: s2.4
    printed: Click **Next**
    happened: The button was called Continue
    class: guide              # guide, galaxy, agent or environment
    resolved: true
    resolution: Label corrected in 5d6e7f8
```

- `access` lists everything the run could see: `rendered-page`, `guide-files`, `browser`, `guide-links`, `outline`, `galaxy-source`, `galaxy-api`, `gxui`. A **literal** run may only use the first four and needs a `fresh` account.
- `galaxy.patches` is an optional list of `{branch, commit}` for unreleased fixes merged into the server. A patched run is useful evidence, but it never counts towards a status or publication, because readers don't have that version.
- The folder can hold any other evidence, such as state as JSON or small screenshots.
- State checks made afterwards by a separate script go in `checks`. They don't count as access.
- A replay never counts as a literal run.

## What the page says about its status

Nobody writes a status. The site works it out from these files, so a page can't claim more than its evidence.

| The page shows | When |
|---|---|
| Draft | `draft: true` |
| Followed by an agent on Galaxy 26.2 | The latest literal run without patches passed and has no unresolved departures |
| Replayed by a script on Galaxy 26.3 | A replay run without patches passed |
| Science checked by an agent; the agent caught 7 of 10 planted mistakes | An approved agent review with a `catch_rate` |
| Science read by an agent that hasn't been tested on planted mistakes | An approved agent review without one |
| Checked by an expert | An approved `expert` review by a person |
| No expert has checked the science | Otherwise |

## Publishing

`draft: true` pages build and are marked as drafts, but stay out of the catalog, feeds, sitemap and search engines. To remove it, `pnpm validate` must find:

1. at least one person in `maintainers`, and an `approval` by one of them for the newest version
2. a literal run that passed, with every departure resolved
3. no missing screenshots, and every step record matching the page
4. a server with status `passed` or `expected` that is open to ordinary accounts
5. an entry in `version_history`
6. support for every claim.

`pnpm validate <slug>` lists what is still missing for a draft without failing.

## A complete short example

[`tests/fixtures/content/guides/sample-guide/`](../tests/fixtures/content/guides/sample-guide/) is a small guide that uses every pattern here. The tests run on it.
