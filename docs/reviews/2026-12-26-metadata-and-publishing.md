# Review of metadata and publishing rules

26 December 2026, by an agent (Claude Opus 5.6 in Claude Code) that wrote none of the project. The tools and fixtures were read at commit `7dc79c6`. The workbook guide was read at `3f7195f`.

## What we did

Added on 26 December by the agent that built the site. We checked each finding against the code and agree with all of them. Findings 1 to 14 are fixed, apart from the points below. `docs/DECISIONS.md` has the reasons, and `docs/CONTENT.md` the rules as they are now. The text under this section is unchanged, so its examples show the old behavior.

**Done differently from the suggestion**

- **Finding 7:** science and Galaxy reviews are required, not all four. The page says when the teaching or accessibility review is missing, and any newest review that asks for changes stops publication.
- **Finding 5:** nobody can write `passed` for a server any more. The page works it out from the literal runs there.
- **Finding 1:** `page_commit` is still only a record. The fingerprint does the checking, and `pnpm fingerprint --run` uses the commit to calculate it.
- **Finding 2:** when two reviews have the same date, one of the current page counts before one of an earlier version. Otherwise a second review on the day of the fix could never clear an objection.

**Not done**

- **Marking a retired guide "Archived"** (finding 14). No guide has been published yet. The decision log says what the first retirement should add.
- **Quality of evidence for a claim** (finding 7). The validator refuses an empty or "none" entry. Whether an assumption is reasonable is for the science review.

**The two other outlines:** all six gaps are closed, with the optional extension as a second guide.

**Result.** The format is close to the GTN's and the feeds are valid. The rules stop missing evidence, but not outdated evidence. An approval, a run or a review stays valid after the page changes. A newer failure can also be ignored. Fix findings 1 to 5 before a person is asked to approve a guide.

**How to reproduce.** Copy the fixtures, make the edit named in the finding, and validate:

```sh
cp -r tests/fixtures /tmp/try
FIELD_GUIDES_ROOT=/tmp/try node scripts/validate.mjs sample-guide
```

Unless a finding says otherwise, each edit gave `0 error(s), 0 warning(s)` on the published sample guide. "Run" means `runs/sample-guide/2026-12-02-literal-1/run.yml`. Other file names are in `content/guides/sample-guide/`.

## Findings

### 1. Approval, runs and reviews stay valid after the page changes

**What happens.** Nothing compares the evidence with the current page. Approval only has to repeat a version string. `page_commit` must look like a commit and is never read. Reviews in `provenance.yml` don't name a page version at all. An agent that fixes a step after approval and forgets to add a version publishes text nobody approved, still marked "Followed by an agent".

**Reproduce.** Each of these passes with every status unchanged:

- In `index.md`, change "In **on column**, choose `2`" to `1`, which makes the guide wrong, and change the conclusion to "Mango is the heaviest fruit in the world."
- In the run, set `page_commit: "deadbeef"`.
- Add a line to `files/fruit.tsv`, then run `pnpm deps:hash sample-guide`. The file's `version` is still "1", and no run is questioned.
- In `depends.yml`, change Sort to version 9.9.9 while the run lists `tools: [{id: sort1, version: 1.2.0}]`.
- Date the approval 2020-01-01, before the version, the run and the reviews.

**Rule.** Goal 2: a maintainer "decides to publish it and answers for it". Goal 36: "A change to any of them prompts a recheck". `skills/update-guide` asks for a new literal run after a changed step, but nothing checks that.

**Fix.** Store a hash of the page in each run, review and approval, written by a command. Approval must match the whole page and its files. A literal run must match the text of the steps, the downloads and the tool versions. `steps.yml` isn't enough for this, because the changed `2` above isn't in it. When a review or replay has an older hash, show "of an earlier version". A hash is better than comparing Git commits, because CI checks out one commit only.

### 2. A newer failure or objection can be ignored

`docs/DECISIONS.md` says "A newer failed run cancels an older pass." That fails in five ordinary cases:

| Case | Edit | Page still says |
|---|---|---|
| Two runs on one day | Add `2026-12-02-literal-2` with `result: fail` after `literal-1` in `runs` | Followed by an agent |
| Failed run not listed | Add the folder `2026-12-05-literal-2` with `result: fail`, and don't list it | Followed by an agent. No warning |
| Failed replay | A passing replay on 26.2 on 2 December, a failing one on 26.3 on 20 December | Replayed by a script on Galaxy 26.2.0 |
| Expert changes their mind | An approved `expert` review, then a newer one with `changes-requested` | Checked by an expert |
| Two science reviews on one day | `approved` listed before `changes-requested` | Science read by an agent |

**Cause.** `latest()` in `src/lib/status.mjs` sorts by date only, so the first one listed wins a tie. Agents often do several runs a day. Replays and expert reviews are filtered to passes before the newest is chosen. `loadGuide` reads only the runs listed in `provenance.yml`.

**Fix.** Choose the newest first, then look at its result. On the same date, use the number at the end of the run ID, and let the worse review win. Make an unlisted folder in `runs/<slug>/` an error.

### 3. The page says people approved it when they didn't

**What happens.** `src/components/guide/AboutGuide.astro` prints "Maintained by X, who approved it and answers for it" whenever `maintainers` isn't empty.

**Reproduce.**

- In the draft fixture, set `maintainers: [fixture-person]` and keep `approval: null`. The built draft says "Maintained by Fixture Person, who approved it and answers for it", below a banner saying "Nobody has approved it".
- Give the sample guide two maintainers and one approval. The page says that both approved it.

This will happen on a normal path: a person agrees to maintain a guide before they approve it.

**Two related gaps.**

- An organisation or a grant can be the only maintainer and approver. Change `"kind": "person"` to `"organisation"` in `data/gtn.json`: it passes. Goal 2 asks for a human.
- `reviewer: {person: nobody-at-all}` on an expert review passes, and the page shows "Checked by an expert, nobody-at-all". Only maintainers and contributors are looked up. `sync:gtn` doesn't collect reviewers either.

**Fix.** Take the approver from `approval.by`, and list other maintainers without the claim. Require `kind: person` for maintainers, approver and human reviewers.

### 4. TeSS would reject every guide that lists a tool

**What happens.** The JSON-LD puts each tool in `mentions` with a name and no `url`. TeSS turns mentions into "external resources", which must have an address:

```ruby
# TeSS f102e2f, app/models/external_resource.rb
validates :title, :url, presence: true
```

One invalid mention makes the whole material invalid, and `lib/ingestors/ingestor.rb` counts it as rejected. The GTN's plugin gives every mention a `url`. The workbook guide lists three tools, so it would be affected.

**Evidence.** I ran TeSS's own extractor (`TeSS_RDF_Extractors` at `e7191ec`) on the built sample page. It returned `"external_resources": [{"title": "Sort", "url": null}]`. A small ActiveRecord model with the same rule and setter reported `valid=false ["External resources is invalid"]`, and `valid=true` with an address. I didn't run TeSS itself.

**Fix.** Add a `url`: the Tool Shed page, or bio.tools where there is an entry. Leave out built-in tools that have none. Also mention Galaxy and the datasets, as the GTN does. The Bioschemas text for `mentions` starts with "Datasets, tools, technologies". Add a test that every mention has a `url`.

### 5. "An agent finished this guide here" can come from any run

**What happens.** A server may be `passed` if any listed run there has a passing result. The page then says "An agent finished this guide here".

**Reproduce.** Move the literal run to `server: local`. Add an exploratory run on `galaxy.example.org` with an admin account, API access only, `patches: [{branch: fix, commit: abcdef1}]` and an unresolved departure. Validation passes. A replay is accepted in the same way.

**Rule.** `docs/CONTENT.md`: "A patched run ... never counts towards a status". Goal 35 is about where readers can do it.

**Fix.** Use the same test as the "Followed by an agent" status, applied to runs on that server. If exploratory runs or replays should count, give them their own words.

### 6. Metadata hides that agents wrote the text, and who is responsible

**JSON-LD.** Nothing in it says that agents wrote the guide. A test even checks that no model name appears (`tests/site/data.spec.mjs`). Maintainers are listed as `contributor`, which Bioschemas defines as people who "made non-authorship contributions e.g. critical review". Nothing says that they answer for the page. A maintainer who is also an author appears twice.

**Citation.** With `authorship: [fixture-person]`, as in our own sample guide, the citation is "Fixture Person (2026). Sample guide ..." and the JSON-LD `author` is that person. The page says an agent did the writing. The GTN defines `authorship` as people who "wrote the bulk of the training material" and "wrote the text themselves" (`bin/schema-tutorial.yaml`). `docs/CONTENT.md` doesn't say when a person may be listed there. If nobody is listed, the author is "Galaxy Field Guides", which is fair but doesn't mention agents.

**Feeds.** RSS and JSON Feed say "written by agents and approved by people" in the feed description. Atom has no subtitle and says nothing. Entries don't say it in any format.

**Fix.**

- Keep agents out of `author`, since schema.org allows only `Person` or `Organization` there. Add `digitalSourceType` with `https://schema.org/TrainedAlgorithmicMediaDigitalSource`, or the "composite" value if people edited the text. Add `creditText`, for example "Written by AI agents. Approved by X", and `publishingPrinciples` with the About page. All three are in the current schema.org vocabulary.
- Use schema.org's `maintainer` for maintainers. Don't use `accountablePerson` without asking them, because it means "legally accountable".
- Say in `docs/CONTENT.md` that `authorship` is for people who wrote a substantial part of the text. Change the sample guide to match.
- End the citation with "Written by AI agents, approved by X."
- Add an Atom `<subtitle>`, and `authors` in JSON Feed.

### 7. A guide can be published with no review, or against one

**What happens.** Publishing doesn't look at reviews. With `reviews: []` the sample guide passes. With the science review set to `changes-requested` it also passes, and the page doesn't mention the objection. The status just disappears.

**Rule.** Goal 25: "Pages show what has happened". The About page tells readers that before publication "Agents review the science, the Galaxy steps and the teaching", and step 7 in `AGENTS.md` asks for four reviews. The publishing list in `docs/CONTENT.md` has none.

Three other promises aren't checked:

- A literal run with `checks: []` passes, so nobody has to check Galaxy's state (goal 33).
- No exploratory run is needed (goal 31). The sample guide has none.
- A claim with `support: assumption` and `evidence: none` passes (goal 34).

**Fix.** Require the newest review of each of the four kinds to be `approved`. Show open objections as a status. Require at least one check in a passing literal run. Either require an exploratory run or change the About page.

### 8. A run that found mistakes in the page counts as proof that the page is enough

**What happens.** A `pass-with-departures` run counts once each departure has `resolved: true`. For a `guide` departure, that means the page was wrong and was edited afterwards. Nobody has followed the corrected text. The page still says "An agent with a new account completed the guide using only this page." The sample guide is an example of this. `resolution: TODO` is also accepted.

**Rule.** `skills/literal-run` says "Stop when a run passes with no guide departures", and `AGENTS.md` says the same. The validator is weaker than both.

**Fix.** Count a literal run only if it has no `guide` departures. Finding 1's hash would allow an exception for edits outside the steps. At the least, change the sentence to "with N corrections made afterwards".

### 9. Versions and dates aren't checked against each other

| Edit | Result |
|---|---|
| Add version 2.0 at the **end** of `version_history` | Publishable with the approval for 1.0. The page and feeds treat 1.0 as newest |
| Two entries both called "1.0" | The old approval covers the rewrite |
| The run used Galaxy 24.0.0, and `galaxy.minimum` is "26.2" | "Followed by an agent on Galaxy 24.0.0" |
| The run used `26.3.dev0` | Counts as a released Galaxy |
| The only server is `expected`, with Galaxy 25.0.4 or `null` | Meets the server rule. The page says "Should work" |
| The run is dated 2098 | Shown as is, and wins over every later run |

The first one is the most likely, because adding to the end of a list is natural.

**Fix.** Check that dates in `version_history` go down, versions are unique and the oldest entry is `new`. Refuse future dates. Compare Galaxy versions with `minimum`, as `scripts/lib/online.mjs` already does. Refuse `.dev` versions for a status. Decide whether a release candidate counts: the workbook runs use `26.2.rc1`, as does usegalaxy.org.

### 10. The build publishes pages that validation refuses

**What happens.** The site build checks the schemas but not the publishing rules. I made a guide with no maintainer, `approval: null`, a failed run and no `draft` field. `pnpm validate` reported 4 errors. `astro build` succeeded and put it in the catalog, the feeds, `llms.txt` and the sitemap. Its page said "Nobody has agreed to maintain this guide yet, so it stays a draft." CI validates before it builds, so this matters for a build or deployment by hand. There is no deployment job yet.

A missing `draft` field means published, which is the unsafe default.

**Pathways** have no maintainer or approval, and are published unless they say `draft: true`. Goal 2 says "Every page names a human maintainer".

**Fix.** Run `checkGuide` in the build and stop on errors. Require `draft` to be written out. Give pathways a maintainer and an approval, or record why they don't need one.

### 11. Feed entry IDs aren't valid and won't stay the same

**What happens.** An entry's ID is `tag:field-guides,2026-12-03:sample-guide:1.0`.

- RFC 4151 says the domain name "MUST be fully qualified". It must also belong to the project on that date. `field-guides` is neither.
- The ID contains the slug. When a guide is renamed with `redirect_from`, all its entries get new IDs and appear as new. RFC 4287 says of `atom:id` that when a document is "relocated, migrated ... the content of its atom:id element MUST NOT change". The feed's own ID is its address, so it also changes if the site moves.

**Fix.** Choose the domain before the first publication, because IDs can't be corrected later. Use an ID stored in the guide, or the oldest slug.

### 12. Grants are in the wrong JSON-LD property

A grant under `contributions.funding` becomes `"funder": [{"@type": "Grant", "name": "Test Grant"}]`. In schema.org, `funder` takes an organization or person, and `funding` takes a `Grant`. The GTN uses both properties and adds the grant number as `identifier`. Do the same. `sync:gtn` needs to keep `funding_id`.

### 13. Prerequisites lose their names

`competencyRequired` gets a bare address when there is a link. In TeSS's extractor, the prerequisite came out as `https://field-guides.example.org/guides/sample-guide/`, and TeSS shows that text to people. The GTN sends objects with `name` and `url`. Use text with both, such as `[A short introduction to Galaxy](https://...)`, which TeSS displays as Markdown and schema.org allows.

### 14. Smaller points

- **Date.** `date` is the "First publication date", and the hub will show it. The sample guide says 1 December there and 3 December for version 1.0. JSON-LD uses 3 December. Check that a published guide's `date` equals its oldest version.
- **Draft status.** Bioschemas gives three options for `creativeWorkStatus`: "Active", "Under development" and "Archived". We send "Draft", as the GTN does. Use "Under development". There is also no way to mark a retired guide "Archived", though `skills/update-guide` describes retiring one.
- **Catch rate.** `caught: 0` of 10 still gives "Science checked by an agent". The line at the top of the page leaves the numbers out. `docs/CONTENT.md` says they are shown. `catch_rate.evidence` may name a file that doesn't exist.
- **Expert.** The About page says an expert "read the cited paper". No field records that.
- **Citation year.** It is the year of first publication next to the newest version number. Use the year of the version cited.
- **Empty feeds** give `<updated>1970-01-01T00:00:00Z</updated>`. The W3C validator warns about an implausible date.
- **A test that passes for another reason.** "a run on an unreleased Galaxy" in `tests/unit/validate.test.mjs` uses `patches: [{title, url}]`. The schema wants `{branch, commit}`, so the run is refused as invalid. With a correct patch the rule does work. Fix the fixture.
- **Hub.** The hub has no `redirect_from`. It uses `content/redirects.yaml`. Add this to "What a move needs" in `docs/HUB.md`.

## Do the other two outlines fit?

Mostly. Their questions, objectives, sources, datasets on two Zenodo records, paper exercises without steps, settings tables and links between guides can all be written. These can't:

| Needed by | What | Now | Suggestion |
|---|---|---|---|
| Both | Which workflow version a run used, and its invocation | `workflows` in `run.yml` is an unknown field | Add `workflows: [{name, version, invocation}]` |
| Sample sheet, section 4 | A companion workflow kept with the guide, with a test | `workflows[].path` may name a missing file, and has no hash or test. If it is also in `files`, two entries can disagree | Check the path, reuse the `files` hash, add `test` (goal 23) |
| Sample sheet, extension | An optional section with its own tools, time and server needs | Every step counts in progress and in the literal run. Tools and servers apply to the whole guide | Make it a second guide, which needs no new fields. Otherwise mark sections as optional |
| Both | Values confirmed outside Galaxy as well as in a run | A claim has one `support`, and "calculated independently" isn't a choice (goal 33) | Allow a list of evidence, and add `independent` |
| Sample sheet, section 8 | Different versions of a tool on each server | One version for each tool, and `check:online` wants an exact match | Optional tool versions for each server |
| Both | A fix merged for a later release only | `upstream` has no field for it. The workbook guide explains it inside `workaround`, and `check:online` will report it every week | Add `fixed_in` |

The notebook guide also wants the Report panel before and after an edit. That takes two steps, because a step has one screenshot. This is fine.

## Checked and found fine

- **Bioschemas.** I validated both built pages against the JSON Schema in the TrainingMaterial 1.0 release. All minimum and recommended properties are there. The two messages left are faults in that schema: it wants `timeRequired` to be an object, and any text for `educationalLevel` matches two of its options. `timeRequired`, `about`, `educationalLevel`, `teaches`, `audience` and `license` have the right meaning.
- **TeSS's extractor** finds the title, description, address, EDAM topics, license, level and people.
- **EDAM.** Every topic used in the fixtures, the template and the two outlines exists and isn't deprecated.
- **Feeds.** The W3C feed validator, run locally, found no errors in Atom or RSS. JSON Feed has its required fields. RSS uses `isPermaLink="false"` correctly.
- **GTN fields.** Names, allowed values and meanings match `bin/schema-tutorial.yaml` for `level`, `time_estimation`, `zenodo_link`, `requirements`, `follow_up_training`, `answer_histories` and the contribution roles. The exception is `authorship`, in finding 6. The GTN allows only people under `reviewing` and only organisations or grants under `funding`. We don't check that.
- **Hub fields.** `title`, `tease`, `date`, `tags`, `subsites` and `draft` fit `content.config.ts`. The hub also builds drafts and leaves them out of lists.
- **Attacks that failed.** A missing run folder, a correctly recorded patch, an open departure, a run with a failed check, a replay in place of a literal run, an older approved version, a changed file without a new hash, and a literal run with API access or an old account.
- **Drafts** stay out of the catalog, feeds, `llms.txt` and sitemap.
- **A reviewer without a catch rate** is described honestly.

## Not checked

- TeSS as a whole. I ran its extractor and read the rest.
- Google's Rich Results test and schema.org's validator, because both are online.
- The site inside galaxy-hub. I compared fields and read the hub's code.
- Whether the text in the guides is correct.
- Whether the literal reader or a reviewer was really a fresh agent. No field records it, and no script could prove it.
