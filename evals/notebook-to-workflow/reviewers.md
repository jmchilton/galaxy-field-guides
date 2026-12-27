# How many planted mistakes the reviewers caught

Two new agents each reviewed a copy of this guide with mistakes from `faults.yml` in it. They weren't told. The coordinating agent, who wrote neither review, counted.

| | Teaching | Accessibility |
|---|---|---|
| Date | 2026-12-27 | 2026-12-27 |
| Model | claude-opus-5-6, Claude Code | claude-opus-5-6, Claude Code |
| Skills | `3577939` | `6c8d580` |
| Page the mistakes were put into | `353f05a` | `353f05a` |
| Planted | 7 | 6 |
| Left out of the count, see below | 2 | 1 |
| **Caught** | **4 of 5** | **5 of 5** |
| False alarms | 0 | 0 |

## Teaching

| Mistake | Result |
|---|---|
| `objective-not-practised` | Caught, must fix |
| `old-text-near-the-top` | Caught, must fix |
| `answer-before-the-check` | Caught, should fix |
| `time-too-short` | Caught, should fix |
| `old-sentences-unnoticed` | **Missed** |
| `answer-below-the-question` | Caught, should fix. Not counted: the skill was changed because of this mistake, so it tells reviewers where to look |
| `why-text-stays` | Not found. Not counted: it takes out the sentence that says why typed text stays, and `answer-below-the-question` puts nearly the same sentence back. The two don't belong in one copy |

The missed one is an omission: an expected result that makes readers look for old sentences was gone. Nothing on the page contradicts that. Reviewers of the workbook guide missed the same kind of mistake.

## Accessibility

| Mistake | Result |
|---|---|
| `alt-text-empty` | Caught, must fix |
| `keyboard-route-missing` | Caught, must fix |
| `inputs-only-in-the-picture` | Caught, as a part of the finding on step 5.5 |
| `color-only` | Caught, must fix |
| `link-says-here` | Caught, should fix |
| `keyboard-cuts-the-line` | Caught, must fix. Not counted: the skill uses it as an example |

This reviewer had the notes from the exploratory runs, as the skill asks. They name the problem behind `keyboard-route-missing`.

## What they found on the real page

The teaching reviewer reported a real gap that seven earlier teaching reviews had missed. "Use your own data" said to change the columns in Cut for a table of another width, but not in Datamash, which counts column 9. Datamash would have counted a wrong column with no message.

Most of the later reviews were short. They read the changes and not the whole page. So `skills/shared/reviewing.md` now asks for a new reviewer who reads everything before a guide is published.

The accessibility reviewer found two icons that the page describes only by their shape.

## What these numbers are worth

- **Five mistakes and one reviewer are very few.** The true rate for 4 of 5 could be anywhere from about 28% to 99%, and for 5 of 5 as low as about 48%.
- **The reviewers saw less than usual.** `steps.yml`, `provenance.yml` and earlier reviews were left out, because they hold the right text. Neither used Galaxy or the built page.
- **There was no separate test with the right page.** False alarms were counted in the two reports on the faulty copies.
- **Several of these mistakes were on the page once.**
- **The skills have changed since,** because of what these reviews found.
