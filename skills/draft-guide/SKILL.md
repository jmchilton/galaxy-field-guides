---
name: draft-guide
description: Write or rewrite a Galaxy guide page and its records from an outline and an exploratory run. Use when the run evidence exists and the page doesn't, or for a major rewrite.
---

# Draft a guide

## Before you start

- You need an outline and a passing exploratory run. Without the run, go back to `skills/exploratory-run`. Don't write expected results nobody has seen.
- Read `docs/CONTENT.md` for the format, `skills/shared/writing.md` for the style and `skills/shared/rubric.md` for what reviewers will look for.
- Look at `tests/fixtures/content/guides/sample-guide/` for the format and at a finished guide in `content/guides/` for the tone.

## Write

1. Start the folder: `pnpm new <slug> <topic> [tutorial|how-to]`. Skip this if it exists.
2. Write the page in the order a reader works. Take labels, numbers and messages from the run, not from memory or from the outline.
3. After each section, ask what the reader now knows that they didn't. If the answer is nothing, cut or merge it.
4. Put the most likely mistakes in boxes. Three good ones beat ten.
5. Write "What you can and can't conclude" and "Use your own data" with care. They are the parts readers can't get from Galaxy itself.
6. Run `pnpm steps <slug> --write`. Then mark labels that are only an icon's hidden name with `icon: true`.
7. Fill in `depends.yml` and `provenance.yml`. Add one claim for each conclusion, with every kind of support it has. A value that carries a biological conclusion needs one that isn't the run itself.
8. Set `time_estimation` from the timings in the run, plus reading time. Don't guess low.

If a FAQ in the GTN explains a Galaxy basic, link to it. `docs/GTN_FAQS.md` says when to embed one.

## Check

```sh
pnpm validate <slug>
pnpm dev          # read the page at half a screen's width, next to Galaxy
```

Leave `draft: true`. Leave `maintainers` and `contributions` empty until the people have agreed. Agents go in `provenance.yml` and nowhere else.

## Done when

`pnpm validate <slug>` shows no errors or warnings, no TODO is left, and the only gaps are screenshots, runs, reviews and approval. Next: `skills/literal-run`.
