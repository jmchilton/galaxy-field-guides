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

The folder name is the slug and the end of the web address: `/guides/<slug>/`. Link to another guide with that short form. The site adds the rest. Use lowercase words joined by hyphens. Don't rename a published guide without adding the old address to `redirect_from`.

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
- Anything the reader must do goes in a step. A run counts for the steps it followed, and text between steps can change without a new run.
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

## The opening

Start with one to three paragraphs before the first `##` heading: the question, the data and what the reader will have at the end. The page shows them first, and puts "Before you start" (questions, objectives, requirements, files, servers) after them. So don't refer to that box as "above".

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
| `date` | H | yes | Date of the first version. For a draft, the day it was started |
| `draft` | H G | yes | `true` until published, then `false` |
| `guide_id` | E | yes | A permanent name, normally the slug. It never changes, even if the guide is renamed, because feed entries are known by it |
| `guide_type` | E | yes | `tutorial` or `how-to` |
| `uses_saved_results` | E | no | Set to `true` when the reader and Orbit exercises use provided results and do not require a connection to Galaxy |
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
| `contributions` | H G | yes | People and organisations by role, using GTN IDs. `{}` while nobody has agreed to be named. Never an agent. `authorship` is for people who wrote a substantial part of the text themselves, `reviewing` for people, `funding` for organisations and grants |
| `maintainers` | E | yes | GTN IDs of the people who answer for the page. Only people, not organisations. `[]` in a draft; at least one to publish |
| `version_history` | E | to publish | Newest first: `version`, `date`, `change`, `summary`. The oldest is `new`, the others `major` or `minor` |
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

### `runs`: the tool, its inputs and its settings

A step that clicks **Run Tool** or **Run Workflow** also says what it runs, so that a program such as Orbit doesn't have to read the page. It is in the guide's `record.json` too. If the form takes several steps, the last one has the record.

```yaml
- id: s2.4
  runs:
    tool: sort1 # an ID from depends.yml, which has the version
    inputs: { input: Significant genes }
    settings: { column: 7, style: gennum, order: ASC, header_lines: 1 }
- id: s2.5
  runs:
    tool: Show beginning1
    inputs: { input: { step: s2.4 } }
    settings: { lineNum: 20, header: true }
    output: Top 20 genes
- id: s4.3
  runs:
    workflow: RNA-seq differential expression from a sample sheet of count tables
    inputs: { Sample sheet of count tables: CHD1 samples, Gene annotation: Yeast gene annotation }
    settings: { Reference level: wt, Adjusted p-value threshold: "0.1" }
```

| Field | Meaning |
|---|---|
| `tool` or `workflow` | The tool's ID without its version, or the workflow's name |
| `inputs` | Each input with the name of its dataset or collection. If the reader didn't rename it, the step that made it: `{ step: s3.2 }`, with `output: text_file` if that step has several results |
| `settings` | What the page tells the reader to set, or to check and leave. Nothing about other defaults. An empty text means that the box stays empty |
| `output` | The name that the reader gives the result |

For a tool, use Galaxy's own names: settings are nested as under `parameters` in a run's `state.json`, and inputs are named as under `inputs`, such as `results_0|software_cond|output_0|input`. For a workflow, use the labels of its inputs. Imports, clicks and the final task get no record.

`pnpm validate` compares `runs` with the page and with the newest passed run that saved its jobs. A difference is an error if that run was of the current steps, and otherwise something the draft still needs. Reviewers don't read `runs`, so it isn't in the page's fingerprint. `pnpm steps --write` keeps it.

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
    status: expected          # expected, unavailable or unknown
    open_accounts: true       # can anyone register?
    galaxy_version: 26.2.rc1
    checked: 2026-12-23
    note: Has the tools and the version.
    tools:                    # optional: only if this server has another version of a tool
      - {id: toolshed.g2.bx.psu.edu/repos/devteam/fastqc/fastqc, version: 0.73+galaxy0}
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
workflows:                    # [] if there are none
  - name: Check many libraries
    path: files/check_libraries.ga   # or url: an address that names a commit, if it isn't kept with the guide
    test: evals/workbook-import/check_libraries-tests.yml   # Planemo's format. See docs/EVALS.md
    version: "1"
    owner: Galaxy Field Guides
upstream:                     # bugs and unmerged changes
  - url: https://github.com/galaxyproject/galaxy/pull/25538
    kind: bug                 # bug or pull_request
    title: A blank row ends the import
    status: open              # open, merged, released or closed
    version: 26.2.0           # version affected, or commit for a pull request
    owner: galaxyproject/galaxy
    checked: 2026-12-26
    affects: [s3.2]           # steps to recheck when this changes
    fixed_in: "27.0"          # optional: the first release with the fix
    workaround: Count the rows before importing   # or null
```

- `servers.status`: **expected** means that the server has the tools and a Galaxy version that is new enough. If it has another version of a tool, write **unknown** until somebody has tried it. Nobody writes "passed": the page says "An agent finished this guide here" when the newest literal run on that server passed. A server used only for testing (a local one) doesn't go in this list. It is recorded with the run.
- `pnpm deps:hash <slug>` fills in `sha256` for `files/`.
- A **workflow kept with the guide** goes in `files/`, and also under `files` in this file. Its tools and versions must match `tools`, and it needs a test before the guide is published. This also goes for a file that readers only compare with.
- A **workflow that only the reader makes**, by following the steps, isn't listed under `workflows` and needs no Planemo test. The state checks and the replay test it: which steps it has, how they are connected, and what a run of it gives.
- **Advice that works around a bug** goes when every reader has the fix. That is when `galaxy.minimum` reaches `fixed_in`, or when `status` is `released` and there is no `fixed_in`. Then validation fails until the advice is removed. A fix merged for a later release only is `merged` with `fixed_in`.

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
    support:                  # one or more kinds
      - kind: output          # a result from a run
        evidence: runs/workbook-import/2026-12-27-explore-1/state.json. FastQC shows a second peak
      - kind: source          # a document
        evidence: https://www.ncbi.nlm.nih.gov/biosample/SAMD00034152 describes a mix of two phages
      - kind: independent     # calculated without the run being checked
        evidence: evals/workbook-import/independent.json
      # or kind: assumption, with the reason
runs: [2026-12-27-explore-1, 2026-12-28-literal-1]   # every folder in runs/<slug>/, also failed runs
reviews:
  - kind: science             # science, galaxy, teaching, accessibility, or expert
    reviewer: {model: claude-opus-5-6, tool: Claude Code}
    date: 2026-12-28
    result: approved          # approved or changes-requested
    report: runs/workbook-import/reviews/2026-12-28-science-1.md
    fingerprint: page-0123456789abcdef       # written by pnpm fingerprint
    skill_version: 1a2b3c4d5e6f              # written by pnpm fingerprint: the review skill that was followed
    catch_rate: {planted: 10, caught: 7, false_alarms: 1, evidence: evals/workbook-import/reviewers.md}
approval: null                # or {by: <maintainer id>, date: 2026-12-30, version: "1.0", fingerprint: release-…}
```

- `reviewer` is either `{model, tool}` or `{person: <GTN id>}`. An `expert` review must be by a person who knows the field. `sources_read` lists the addresses under `sources` that they read, including the cited paper.
- `evidence` of kind `output` names a file of the run. Of kind `source`, it names an address under `sources`, or a file here. No claim can rest on assumptions alone. A draft may still lack these.
- Each review has its own `report`, named `<date>-<kind>-<number>.md` with the date and kind of the entry. On one day, the highest number is the newest review. The first one may leave out the number.
- `catch_rate` is `null` if the reviewer hasn't been tested on planted mistakes. The page then says so.

## Run records

Each run has a folder `runs/<slug>/<run-id>/` with a `run.yml`. `provenance.yml` lists the IDs; the details stay with the run.

```yaml
id: 2026-12-28-literal-1      # the folder name: <date>-explore|literal|replay-<number>
guide: workbook-import
kind: literal                 # exploratory, literal or replay
date: 2026-12-28
page_commit: 1a2b3c4          # the version of the page that was followed. null for exploratory
fingerprint: steps-0123456789abcdef   # written by pnpm fingerprint. Not for exploratory
galaxy: {version: 26.2.0, commit: fe84c387a65, server: local}   # or the server's address
account: fresh                # fresh, existing or admin
agent: {model: claude-opus-5-6, tool: Claude Code, skill: skills/literal-run}   # null if a script did it
access: [rendered-page, guide-files, browser]
result: pass                  # pass, pass-with-departures, fail or blocked
summary: Followed all sections. The final plot matched.
checks:                       # written by pnpm grade, never by hand
  - {check: collection_type is list:paired, passed: true}
graded_with: [--stage, quality]   # optional: arguments for the checker, if it checked only a part. Not for a literal run
tools:                        # optional: what was installed at the time
  - {id: toolshed.g2.bx.psu.edu/repos/devteam/fastqc/fastqc, version: 0.74+galaxy1}
workflows:                    # optional: a workflow the run used
  - {name: Check many libraries, version: "1", invocation: 0a1b2c3d4e5f6789}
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
- **A literal run or replay that passed needs `state.json`**: what Galaxy held at the end, saved with `evals/<slug>/checks.py --account <file> --save <file>`. `pnpm grade <slug> <run-id>` runs the checker on it and writes `checks`. `pnpm test` does the same for every run that counts, and fails if the checker finds something else than the record says.
- A literal run that passed needs `rendered-page` and `browser` in `access`, and is graded on everything the page asks for.
- **An exploratory run counts** if it passed on a Galaxy that readers can have (see below) and has a `state.json`. Record other experiments too, such as one with unreleased fixes. They don't count.
- On one day, the run with the higher number is the newer one.
- The folder can hold any other evidence, such as small screenshots.
- State checks made afterwards by a separate script go in `checks`. They don't count as access.
- A replay never counts as a literal run.

## Which version the evidence is about

A run, a review and an approval each hold a **fingerprint** of what they were about. When that content changes, the evidence stays visible as being about an earlier version, and no longer counts.

| Fingerprint | Covers | Used by |
|---|---|---|
| `steps-…` | Every step with its boxes and embedded FAQs, without its screenshot. The final task ("Your turn") and its answer. Files in `files/`. Data with checksums, tools with revisions, workflows with addresses. The oldest Galaxy version | Literal runs and replays |
| `page-…` | The whole page with its pictures and files, `steps.yml` without `runs`, `depends.yml`, and the sources and claims in `provenance.yml` | Reviews |
| `release-…` | The same, plus the people named, the version history, `date`, `guide_id` and `redirect_from`. Also the evidence that the approval rests on: the newest literal run with its saved state, and the newest science and Galaxy reviews with their reports | The approval |

So a corrected typo in the introduction needs new reviews and a new approval, but no new run. A changed step needs all three.

Line breaks, Markdown style and YAML comments don't count. Neither does what `pnpm check:online` finds out: a server's status, version and date, and the status of an upstream bug.

```sh
pnpm fingerprint workbook-import                                 # print all three
pnpm fingerprint workbook-import --run 2026-12-28-literal-1      # the page at page_commit, into run.yml
pnpm fingerprint workbook-import --review science --at 1a2b3c4   # the page at that commit, into the newest science review
pnpm fingerprint workbook-import --approval --at 1a2b3c4         # after a person has approved that version
```

Name the commit that you read, and sign that. Without `--at`, a review or an approval gets the newest commit. The command then stops if a file that counts has changes that aren't committed, and names it: in a shared checkout those may be somebody else's, and nobody has read them. Your own new entry under `reviews` or `approval` doesn't count. Commit the literal run and the reviews before you sign an approval, because it covers them too.

The command never replaces a fingerprint. For a new version, add a new run or review. The exception is `--recalculate`, for after we changed what fingerprints cover: it calculates those of all runs again from the page in Git.

An approval is a line in a file, so today it shows only that somebody with access wrote it. `docs/DECISIONS.md` has the open question of how a person can prove it.

## What the page says about its status

Nobody writes a status. The site works it out from these files, so a page can't claim more than its evidence. The newest evidence always wins, whatever the order in the files.

| The page shows | When |
|---|---|
| Draft | `draft: true` |
| Followed by an agent on Galaxy 26.2.0 | The newest literal run followed the current steps, passed, and has no departures of class `guide` or `galaxy` |
| Replayed by a script on Galaxy 26.2.0 | The newest replay of the current steps passed |
| Science read by an agent that caught 7 of 10 planted mistakes | The newest review approved this page, and the reviewer was tested |
| Science read by an agent | The same, but the reviewer wasn't tested |
| "Some steps may no longer work" at the top | The newest replay of the current steps failed, and no literal run has passed since. A replay that only our own computer stopped (class `environment`) doesn't count |
| An agent couldn't finish this guide here, beside a server | The newest literal run of the current steps failed on that server. It then no longer counts as a server for readers |
| An agent asked for changes to the science | The newest review did |
| Only an earlier version was followed, replayed or reviewed | The fingerprint is of other content |
| Checked by an expert | The newest `expert` review approved this page |
| X approved this version | The approval is by a maintainer, for the newest version, with the current fingerprint |

Runs count only on a Galaxy that readers can have: without `patches`, at least `galaxy.minimum`, and not a `dev` version from before the first release, such as 26.3.dev0 or 26.3.0.dev0. A release with later fixes (26.2.1.dev0) and a release candidate (26.2.rc1) count. The page always shows the exact version.

## Publishing

A push to `main` updates the preview at <https://jmchilton.github.io/galaxy-field-guides/>, which shows drafts too. That is not publishing. `draft: true` pages are marked as drafts wherever they are listed, and stay out of the catalog, feeds, sitemap and search engines. To write `draft: false`, `pnpm validate` must find:

1. an `approval` of exactly this version by a person in `maintainers`, not older than the evidence
2. an exploratory run that counts
3. a newest literal run that followed the current steps and passed, with no departures of class `guide` or `galaxy`. Those of class `agent` or `environment` need an explanation
4. approved science and Galaxy reviews of the current page. Teaching and accessibility reviews aren't required, and the page says if they are missing
5. no newest review of any kind that asks for changes
6. no missing screenshots, and every step record matching the page
7. a server open to ordinary accounts where the guide is expected to work or an agent finished it
8. an entry in `version_history`, support for every claim, a passing test for each workflow (`pnpm test:workflow`), and a tested checker (`evals/<slug>/checks.py` and `test_checks.py`)
9. a real `idAuthority` in `src/site.config.mjs`, because feed IDs can't change later.

`pnpm validate <slug>` lists what is still missing for a draft without failing. The site refuses to build with a published guide that validation refuses.

A **pathway** needs `maintainers`, an `approval` with a fingerprint (`pnpm fingerprint --pathway <slug>`), and guides that exist. Run `pnpm sync:gtn` to record the titles of its GTN tutorials.

## Pathway stops

A pathway lists its sections under `pathway`. Each section has a `section` heading, a `description` and an ordered `tutorials` list. Mix local guides (`guide`), GTN tutorials (`topic` and `name`), and resources on other sites (`title` and `link`) in the order readers should visit them.

A GTN stop can offer a draft page for readers using Orbit. Add `orbit: true` to the stop as shown below.

```yaml
- topic: introduction
  name: galaxy-intro-short
  orbit: true
```

Write `orbit/gtn/<topic>/<name>/guided.md` with `title`, `tease`, and `draft: true`. Put the route in `guided.yml` beside it and set its `guide` to `gtn/<topic>/<name>`. The site builds the page at `/orbit/gtn/<topic>/<name>/` and fills its Orbit code blocks from the route in order. The original GTN link remains the main link for the stop.

The preview links to the Orbit page when the GTN tutorial is in the title cache and the local page, route, objectives and checker validate. If a companion is unavailable, the preview shows a message at the stop and keeps the GTN tutorial link. The direct Orbit route carries `noindex` and stays out of the sitemap. A pathway with a GTN Orbit stop must stay draft while Orbit pages are drafts.

## Optional parts

A guide has no optional sections. If an extension needs its own tools, time or server, make it a second guide and link the two with `requirements` and `follow_up_training`.

## A complete short example

[`tests/fixtures/content/guides/sample-guide/`](../tests/fixtures/content/guides/sample-guide/) is a small guide that uses every pattern here. The tests run on it.
