# Guides on a phone

Galaxy may get a layout for phones: [galaxyproject/galaxy#25498](https://github.com/galaxyproject/galaxy/pull/25498). It isn't merged, and no release has it. With it, the history, the tools and the page in the middle cover each other, and the bar with the activities is at the bottom. A guide that says "in the bar on the left" is then wrong, but its science isn't.

So a guide can have a second page, `/guides/<slug>/phone/`. It is the guide's own text with a few changes. We don't write it twice. All these pages are drafts, and the guide's own page, reviews and approval don't depend on them.

## The changes

They are in `phone/<slug>/phone.yml`:

| Field | What it holds |
|---|---|
| `everywhere` | Words to replace wherever they stand, such as "bar on the left" |
| `page` | Words to replace outside the steps. They stand there once |
| `steps.<id>.swap` | Words to replace in one step. They stand there once. With `through`, everything from the start of `from` to the end of `through` goes |
| `steps.<id>.status` | `works`, `workaround` (another way than on a computer) or `computer` (can't be done on a phone). The last two need a `why`, which readers see before they start |
| `not_taught` | Objectives of the guide that the phone page can't teach, and why |

"Click" becomes "tap" by itself, but not in bold labels or in code. A picture needs a phone version with the same name in `phone/<slug>/images/`.

`pnpm phone check` compares the changes with the guide, and `pnpm test` runs it. If somebody changes a sentence that a swap was made for, the check fails, and so does the build. `pnpm phone show <slug>` prints the page.

## Making one

1. Start the phone server: `GFG_SERVER=phone uv run scripts/galaxy/server.py start`, and install the guide's tools the same way. `docs/GALAXY_SERVER.md` has the details.
2. Write a `phone.yml` with only `guide` and `draft`, and run `replays/<slug>/replay.py --phone --keep <folder>`. Look at every picture: a script reaches buttons that a reader never sees.
3. For each step that fails or looks wrong, find a way that works with fingers, write the change, and give the replay the same way. It takes its labels from the phone page, so it notices words that no longer fit.
4. Take the pictures with `--screenshots`, commit, and save a run with `--record <date>-replay-<n>`. It goes to `phone/<slug>/runs/`.

## What a run records

The replay uses a screen of 412 by 839 pixels and touches it where it would click. The checks of `evals/<slug>/` grade the result, as for every replay. For each step, `result.json` lists what a finger or an eye would have trouble with:

| `kind` | Meaning |
|---|---|
| `off the side` | A part of the button is outside the screen. The script reaches it all the same |
| `small` | Less than 24 pixels wide or high, the minimum in WCAG 2.2 |
| `too wide` | After the step, the page or its middle part reaches over the right edge |
| `no keyboard` | Something was typed, and nothing on the screen would bring up a phone's keyboard |
| `no such key` | The replay pressed a key that a phone doesn't have, such as Tab |

`wording` in the result ties a run to the steps it followed. The page says so if they have changed since.

These runs never count for the status of a guide (`src/lib/status.mjs`), because their Galaxy isn't what readers get.

## What we can't tell

- **It is an emulated phone.** Chromium on a computer has no keyboard that covers half the screen, no copy menu and no phone's file picker. Nobody has tried a page on a real phone.
- **Playwright calls text visible even if a box around it has no height.** Twice a replay passed on a report that no reader could see. Look at the pictures, and use `in_sight` in `scripts/galaxy/browser.py` where a step says what appears.
- Of the recoveries, only the one for a failed download in `sample-sheet-rnaseq` was tried on a phone (steps 2.4 and 3.6, with `--failed-download`). The sections about the reader's own data weren't.
- When #25498 changes or is merged, change `PHONE_PATCH` in `scripts/galaxy/server.py`, build the client again and repeat the runs.
- Nobody has decided how such a page is approved. Until then, the schema allows only `draft: true`.
