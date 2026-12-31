# Galaxy Field Guides

Tutorials that teach bench scientists to use [Galaxy](https://galaxyproject.org/). Agents research, run, write and review them. People approve them. This repository holds the guides, the site that shows them, and the tools and skills that make them.

Read this page first. It is enough to find everything else.

## Rules that always apply

1. **Never write a result nobody has seen.** Labels, numbers and messages come from a run on a real Galaxy server or a named source.
2. **Never claim a check that didn't happen.** Pages work out their status from evidence files. Record what you couldn't check.
3. **Agents can't approve or publish.** Leave `draft: true`. Never put a person's name on a page unless they agreed, and never list an agent as a person.
4. **Nothing private goes in files.** No passwords, API keys, emails or account names. Report a suspected security problem privately to the person you work for.
5. **Don't edit generated or copied files**: files named in `vendored.yml`, `content/gtn-faqs/`, `data/gtn.json`, `.cache/`, `dist/`.
6. **Don't push, deploy, or open issues and pull requests** unless you were asked to.

## Commands

On a new machine, run `node scripts/preflight.mjs` first. It names what is missing for the site and for Galaxy, and where to get it.

| Command | What it does |
|---|---|
| `pnpm install && pnpm setup:browser` | Install everything for the site and its tests |
| `pnpm dev` | The site with drafts, at `http://localhost:4321/galaxy-field-guides/` |
| `pnpm validate [slug]` | Check guides. Says what is wrong and what a draft still needs |
| `pnpm test` | Every check that needs no Galaxy, in one or two minutes. `--quick` leaves out the browser tests |
| `pnpm build` | The site, in `dist/`. Drafts are built but not listed. `SHOW_DRAFTS=1` lists them, as on the public preview |
| `pnpm check:site [folder]` | Check every link, picture and download in a build, and that drafts stay out of feeds and search engines |
| `pnpm new <slug> <topic> [tutorial\|how-to]` | Start a guide |
| `pnpm steps <slug> --write` | Bring `steps.yml` in line with the page |
| `pnpm fingerprint <slug>` | Tie a run, review or approval to the version it was about. For a review or approval, name the commit that was read with `--at` |
| `pnpm deps:hash <slug>` | Update the checksums of files readers download |
| `pnpm sync:gtn` | Fetch names and titles for GTN people and tutorials that pages use |
| `pnpm check:online [slug]` | Compare guides with public servers, upstream bugs and links |
| `pnpm reader <slug>` | Set up a literal run: page, account, browser, instructions. Then `pnpm reader audit` and `pnpm reader stop` |
| `pnpm grade <slug> <run-id>` | Run the guide's checker on the state saved with a run, and write the result into `run.yml` |
| `pnpm test:workflow <slug>` | Test the guide's workflows with Planemo on the local Galaxy |
| `pnpm plant <slug>` | Make a copy with known mistakes, to test a reviewer |
| `pnpm ottr <slug>` | Convert to a chapter for an OTTR course and check it |
| `pnpm check:hub <checkout>` | Build a guide inside galaxy-hub and check it |
| `pnpm orbit run <slug>` | Do a guide's analysis by talking to Galaxy's agent Orbit, and check it (`docs/ORBIT.md`) |
| `pnpm phone check` | Compare the pages for phones with their guides (`docs/PHONE.md`) |
| `pnpm vendored`, `pnpm faqs check` | Check files copied from other projects |

**Run `pnpm test` before you commit a change to code, styles or configuration**, and look at every line of its result. Running only the unit or browser tests leaves out the type check, and CI fails on it. For a change to a guide or its records, `pnpm validate` and `prettier` are enough. Say which checks you ran, not that "all tests pass".

If Astro starts in the background because it sees an agent, set `ASTRO_DEV_BACKGROUND=0`.

## Making a guide from an outline

The outlines are in `planning/guides/<slug>/`. The folder's name is the guide's slug. Each step below has a skill in `skills/`. Read the skill before you do the step, and commit after each one.

| | Step | Skill | Galaxy? | You are done when |
|---|---|---|---|---|
| 1 | Check that the guide is needed, and complete the outline | `research-and-outline` | | Another agent could run it |
| 2 | **Explore.** Run `pnpm new <slug> <topic>` first, because `depends.yml` and a companion workflow live in the guide's folder. Then do the analysis on a real server, starting with what the outline is least sure of | `exploratory-run` | yes | `runs/<slug>/…-explore-1/` holds the evidence |
| 3 | Write the state checks: does Galaxy hold the right result? | `exploratory-run`, `docs/EVALS.md` | yes | `evals/<slug>/checks.py` passes on the good history and fails on wrong ones |
| 4 | **Write** the page and its records | `draft-guide` | | `pnpm validate <slug>` shows only later gaps |
| 5 | Write the replay and take the pictures | `replay-and-screenshots` | yes | The replay passes once, and you looked at every picture |
| 6 | **Review.** Four reviews by agents who didn't write it. Plan the two that need Galaxy one after the other | `review-science`, `review-galaxy`, `review-teaching`, `review-accessibility` | `review-galaxy`, `review-accessibility` | Each review is recorded |
| 7 | **Revise** once, with all four reviews in front of you | `draft-guide` | to try new steps | Each finding is fixed or answered |
| 8 | Replay again and retake the pictures | `replay-and-screenshots` | yes | The replay passes twice |
| 9 | **Literal run.** A fresh agent follows only the page. Fix it and repeat | `literal-run` | yes | A run of the current steps passes with no guide or Galaxy departures |
| 10 | Review the final page again, briefly | the same four | the same two | The newest of each approves the page as it is |
| 11 | **Do it in Orbit too.** Write the messages with which a reader gets the same results from Galaxy's agent, run them, and write their page | `orbit-page` | yes | A run with the page's messages passes, and you read its transcript |
| 12 | Measure how much the reviewers miss | `test-a-reviewer` | | `catch_rate` is filled in |
| 13 | Convert it | `convert-to-ottr` | | `pnpm ottr` reports no difference, and you read the chapter |
| 14 | Hand over to a person | | | See below |

Steps 6, 9 and 10 need **new agents** that haven't seen your work. If you can't start one, say so and leave that step open. Don't do it yourself and call it independent.

Step 11 can come earlier for a draft that is waiting for steps 6 to 10. It needs step 3, and has to be repeated when the steps, the data or the objectives change.

Runs, reviews and approvals hold a fingerprint of what they were about, and stop counting when it changes. `skills/update-guide` has a table of what to repeat, and `pnpm validate <slug>` tells you.

**What the first guide taught us**

- Keep the literal run for last. Ours took 70 minutes, and the revision then cut the page from 26 steps to 20, so it has to be done again.
- Expect the outline to be wrong in places. Its results are unverified until step 2, and what you see in Galaxy wins. Where the outline and `docs/` disagree about the format, `docs/` wins.
- An outline may end with questions for a person. Take its recommendation, go on, and repeat the question when you hand over. Its paths that start with `vault/` aren't in this repository, and you don't need them.
- Look for the shorter way before you write. After the reviews we cut a second import that taught nothing new.
- Put the likely mistake on the page before the step where it happens. A failed import still said that all was well.
- Plan for a keyboard. Some of Galaxy's controls need a mouse, and you only learn that by trying in step 2.

**What the review of the next outlines taught us**

- **Try the riskiest part first.** Each outline has something that may not work at all, such as one click in Galaxy or a workflow that doesn't exist yet. Test only that, before you do the whole analysis. If it fails, change the outline.
- **Build and test a companion workflow before you explore with it** (`docs/EVALS.md`, "Workflow tests"). Install its tools early, because they can come from several repositories.
- **Do in the interface what the reader does there.** A step that passed through Galaxy's API says nothing about the form the reader has to fill in. Look at the report on the screen too, not only at its stored text.
- **If the reader repeats the work on a second dataset, check the second result**, and that it came from the second dataset. The right numbers in the wrong history are wrong.
- **Leave optional parts out of the main route.** Keep the learning objective when a public server or a tool falls short. Say what is missing instead of teaching something easier.
- **When a workflow test, your own calculation and the page disagree, settle all three together.**
- **Plant mistakes that would change the conclusion** when you test a reviewer: swapped groups, a comparison the wrong way round, a report with old numbers.
- **Keep it a draft** until a server that readers can use, a tested workflow, the evidence and a responsible person are all there.

**What is slow**

| | Time on our machine |
|---|---|
| Set up Galaxy, once | 5 minutes. Later starts take half a minute |
| First job of each tool | Minutes, while Docker downloads its image. Run each tool once before you time anything |
| One replay of the first guide | About 4 minutes, and longer on a busy machine |
| One literal run | About an hour |
| One run of a guide in Orbit | 10 to 60 minutes, and part of a ChatGPT subscription's allowance |
| `pnpm test` | One or two minutes. More than three on a busy machine |
| `pnpm check:hub` | One or two minutes for each guide, after you fetched the hub (`docs/HUB.md`). CI runs it too |

**Check `free -m` before anything heavy**, such as a build, a browser test or a render. If the available memory covers your job plus 2 GB, run it beside other work. On Linux, cap it with `systemd-run --user --wait --pipe -p MemoryMax=<size> -p CPUQuota=<percent> <command>`. Take turns only for filming, replays, literal runs and Orbit runs, because they share the Galaxy server on `:8262` and it freezes when memory runs out. Before you wait for a job, read its full command and find out whose it is. Never end your turn waiting without a background check that wakes you, and after 2 hours run it capped or tell the person you work for. Agents share one Galaxy server, so read `docs/GALAXY_SERVER.md` before you start or stop it. Writing, reviewing text and `pnpm validate` can go on beside anything. Stop only processes that you started, by their ID.

**Handing over.** Report what was done with the evidence for each step, what `pnpm validate <slug>` still lists, what you couldn't check, and the questions only a person can answer, most useful first.

`content/guides/workbook-import/` is the guide to learn from, with its `evals/`, `replays/` and `runs/`. `tests/fixtures/content/guides/sample-guide/` shows the format in one screen.

## Where things are

`docs/LAYOUT.md` has the full list.

| To learn about | Read |
|---|---|
| The page format, the records beside it, statuses, publishing | `docs/CONTENT.md` |
| Style, and what reviewers look for | `skills/shared/writing.md`, `skills/shared/rubric.md` |
| The local Galaxy server and accounts | `docs/GALAXY_SERVER.md` |
| Checks, planted mistakes, what the numbers mean | `docs/EVALS.md` |
| GTN FAQs, OTTR, galaxy-hub | `docs/GTN_FAQS.md`, `docs/OTTR.md`, `docs/HUB.md` |
| The guides in Orbit, Galaxy's agent | `docs/ORBIT.md` |
| The guides on a phone | `docs/PHONE.md` |
| Why things are the way they are | `planning/DESIGN_GOALS.md`, `docs/DECISIONS.md` |

## Changing the site or the tools

- The rules for guides live once, in `schemas/guide.mjs`, `src/lib/check-guide.mjs` and `src/markdown/guide-syntax.mjs`. The site, the validator and the converters share them. Skills call commands and don't repeat their logic.
- Follow galaxy-hub: the same Astro, Tailwind, Vue and Reka UI major versions, its color roles, and content it can read unchanged. A choice that makes moving there harder needs an entry in `docs/DECISIONS.md`.
- Every new rule needs a test that breaks it on purpose. `tests/unit/validate.test.mjs` has tables to add to. After you change the sample guide, run `node tests/refresh-fixtures.mjs`.
- To run a command on the test content, set `FIELD_GUIDES_ROOT=tests/fixtures ID_AUTHORITY=fixtures.invalid,2026-01-01`.
- After a visual change, look at the page yourself on a wide screen, at half width, on a phone, in dark and in print.
- **Every push to `main` goes online** at <https://jmchilton.github.io/galaxy-field-guides/> once the checks pass (`.github/workflows/check.yml`). It is a preview: drafts are listed and marked. `idAuthority` in `src/site.config.mjs` is still a placeholder.
- The site may move, so write no address as `/guides/`. Use `sitePath('/guides/')`, or a guide's `url`. In a guide's own Markdown, `/guides/<slug>/` is right: the site rewrites it. `pnpm check:site` finds what you missed.
- When you add a guide or change its title, time or status, update the table in `README.md`. A test compares them.
- When you make a design choice, add a short entry to `docs/DECISIONS.md`: the choice, why, and what would change it.

Commit small batches with explicit paths. Other agents may be working in the same checkout, so don't use `git add -A` or `git commit -a`.
