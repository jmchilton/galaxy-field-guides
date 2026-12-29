# Repository layout

Where things go. Change this file when you move something.

| Path | What it holds |
|---|---|
| `content/guides/<slug>/index.md` | The guide as readers see it, with frontmatter |
| `content/guides/<slug>/steps.yml` | One record per hands-on step: stable ID, on-screen labels, expected result, screenshot name, and what the step runs (goal 39) |
| `content/guides/<slug>/depends.yml` | Everything the guide relies on: datasets, tools, servers, open pull requests, known bugs, each with a version and an owner (goals 35, 36) |
| `content/guides/<slug>/provenance.yml` | Models, skills, sources, run IDs and reviews (goal 14) |
| `content/guides/<slug>/files/` | Files readers download, such as spreadsheets |
| `content/guides/<slug>/images/` | Screenshots, produced by the replay script |
| `content/pathways/<slug>/index.md` | An ordered list of guides and other tutorials |
| `content/topics.yml` | The topics a guide can have |
| `content/gtn-faqs/` | FAQs copied from the GTN by `pnpm faqs`. Appears with the first one |
| `data/gtn.json` | Names and titles from the GTN, written by `pnpm sync:gtn` |
| `evals/<slug>/` | Galaxy state checks, planted mistakes and held-out variants. Never linked from the page |
| `orbit/<slug>/` | What a learner says to Orbit to do the guide there, and what must come back. `guided.md` is its page for readers. Results and transcripts are in `runs/`. See `docs/ORBIT.md` |
| `phone/<slug>/` | How a guide differs on a phone: `phone.yml`, pictures, and results in `runs/`. See `docs/PHONE.md` |
| `replays/<slug>/` | Scripts that repeat a passing run and take screenshots |
| `runs/<slug>/<run-id>/` | Evidence from a run: `run.yml`, findings, departures, state as JSON. Large files stay out of Git |
| `runs/<slug>/reviews/` | Review reports |
| `skills/<name>/SKILL.md` | One skill per task. `.claude/skills` and `.agents/skills` point here |
| `skills/literal-run/reader.md` | What a literal reader is told. `pnpm reader` fills in the addresses |
| `skills/shared/` | The rubric, the writing rules and the way to review, used by several skills |
| `templates/guide/` | What `pnpm new` starts from |
| `planning/` | Design goals, evals plan and guide outlines, copied from the design vault |
| `docs/` | Documentation for people and agents working on the project |
| `schemas/guide.mjs` | The fields of every content file |
| `src/lib/`, `src/markdown/` | Loading, checking and rendering guides. Shared by the site, the validator and the converters |
| `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/` | The Astro site |
| `scripts/` | The commands in `package.json`. `scripts/galaxy/` runs the local Galaxy server and reads what is in it |
| `tests/unit/`, `tests/site/` | Tests of the rules and tools, and of the built site in a browser |
| `tests/galaxy/` | A state captured from a real Galaxy, and tests of the code that reads it |
| `tests/fixtures/` | A small set of content to test on. `FIELD_GUIDES_ROOT=tests/fixtures ID_AUTHORITY=fixtures.invalid,2026-01-01` points any command at it |
| `vendored.yml` | Files copied from other projects, each pinned to a commit |
| `.cache/` | Temporary output. Not in Git, safe to delete. Keep your own scratch files in `.cache/<guide>/`, not in a folder that other agents may share |

Step IDs look like `s2.1` (section 2, step 1) and never change meaning once published.
