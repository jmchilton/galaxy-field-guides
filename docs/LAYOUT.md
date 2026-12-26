# Repository layout

Where things go. The site and the guides are built at the same time, so change this file before moving anything.

| Path | What it holds |
|---|---|
| `content/guides/<slug>/index.md` | The guide as readers see it, with frontmatter |
| `content/guides/<slug>/steps.yml` | One record per hands-on step: stable ID, on-screen labels, expected result, screenshot name (goal 39) |
| `content/guides/<slug>/depends.yml` | Everything the guide relies on: datasets, tools, servers, open pull requests, known bugs, each with a version and an owner (goals 35, 36) |
| `content/guides/<slug>/provenance.yml` | Models, skills, sources, run IDs and reviews (goal 14) |
| `content/guides/<slug>/files/` | Files readers download, such as spreadsheets |
| `content/guides/<slug>/images/` | Screenshots, produced by the replay script |
| `evals/<slug>/` | Task files, Galaxy state checks, planted faults and held-out variants. Never linked from the page |
| `replays/<slug>/` | Scripts that repeat a passing run and take screenshots |
| `runs/<slug>/<run-id>/` | Evidence from a run: summary, findings, departures, state as JSON. Large files stay out of Git |
| `skills/` | Skills for drafting, running, reviewing and converting guides |
| `planning/` | Design goals, evals plan and guide outlines, copied from the design vault |
| `docs/` | Documentation for people and agents working on the project |
| `src/`, `scripts/`, `schemas/` | The Astro site, shared commands and validation |

Step IDs look like `s2.1` (section 2, step 1) and never change meaning once published.
