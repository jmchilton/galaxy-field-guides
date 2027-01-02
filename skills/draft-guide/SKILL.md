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
2. Write the page in the order a reader works. Take labels from the run's `labels.md`, and numbers and messages from its state and findings, not from memory or from the outline.
3. After each section, ask what the reader now knows that they didn't. If the answer is nothing, cut or merge it. Our first two pages have about 4,000 words and 20 to 27 steps. Take that as the limit, and make a second guide of the rest.
4. Open with the question and why it matters. The page puts your opening paragraphs above "Before you start", so they are the first thing a reader sees.
5. If the run found something in Galaxy that needs a mouse, say so before the first step it affects, with another way if there is one.
6. Put the most likely mistakes in boxes. Three good ones beat ten.
7. Write "What you can and can't conclude" and "Use your own data" with care. They are the parts readers can't get from Galaxy itself. In "What you can and can't conclude", use separate **You can conclude:** and **You can't conclude:** bullet lists with bold lead-ins. In "Use your own data", list every setting that depends on the shape of the files, tool by tool, and name each one.
8. Run `pnpm steps <slug> --write`. Then mark labels that are only an icon's hidden name with `icon: true`, and add `runs` to each step that starts a tool or a workflow (`docs/CONTENT.md`). Copy names and values from the run's `state.json`.
9. Fill in `depends.yml` and `provenance.yml`. Add one claim for each conclusion, with every kind of support it has. A value that carries a biological conclusion needs one that isn't the run itself.
10. Set `time_estimation` from the timings in the run, plus reading time. Don't guess low.

If a FAQ in the GTN explains a Galaxy basic, link to it. `docs/GTN_FAQS.md` says when to embed one.

## Mistakes to avoid

Reviewers found these in our first guide.

**Teaching**

- **Giving the finding away.** An expected result or a caption tells readers that the step worked. Leave what it means to a question. "The table has 14 rows" is fine, "Library 6 is the odd one" isn't.
- **The answer right below the question.** Close every solution and read the text, the heading and the step that follow. In our second guide they gave the answer through three reviews.
- **A question that only the solution can answer.** For each question and each part of the final task, write down where on the page or the screen the reader finds the answer. Where the reader can only estimate a number, say that a rough one is enough, and accept it in the solution.
- **Reasons only in solutions.** Someone who opens no solution must still understand why each section is there.
- **Objectives that are only read about.** If readers should learn to find mistakes, give them a file with a mistake in it.
- **Showing the odd case first.** Let readers see what normal looks like, then the exception.
- **Building something and not using it.** If the guide makes groups, a later step needs them. Otherwise say what they are for, or leave them out.
- **Provenance and archeology in the text.** Don't narrate "the pilot", "the corrected run", "the browser trial", "the operator", or internal verification backlog. Those belong in `provenance.yml`, `depends.yml`, and `runs/`. Write a clean, self-contained page for the reader.
- **Faults in Galaxy that readers won't meet.** They belong in `docs/galaxy-findings.md`.
- **A dead end for other data.** If the method needs something, such as open links, say so before the first step. Say where to go without it.

**Steps**

Independent readers found these after four reviews had passed. At every step, ask what is on the screen now and what the reader has written down.

- **Asking for something that is gone.** "Write what the tables show", one step after the tables turned into plain text. Have readers note it first, or say how to get back to it.
- **"Type" where a box already holds text.** Say that it does, and to replace it.
- **A setting the reader has to infer.** A form opened again is empty. In the final task, name each setting that isn't part of the exercise.
- **"Go back to step 3" from another screen.** Say how to get there.
- **A label where it can't be read.** In a small window or on a card, words are cut off. Look at the picture at 1280x800, and describe the icon or the place.
- **Something harmless that looks like an error.** An orange message until a file is chosen, or a box that stays gray. Say so in one clause.
- **What the page speaks of is out of sight, or not there yet.** After a click, a form can open at its lower end, and a line can lack its values until a job is done. Say to scroll or to wait, and for what. A replay can't find this, because Playwright scrolls by itself. Go through the pictures of a reader's run, and use those from after the click.
- **A click that changes nothing.** **Create new history** in a new account shows the same empty history. Say that nothing changes, or readers wonder whether it worked.
- **A way back that nobody tried.** Make the failure happen, follow the advice, and go on to the end. After a failed upload the panel stays open, and a deleted file can still change a name three sections later.

When a reader finds such a thing in one guide, look for it in the others too.

**Science**

- **Numbers from one source only.** Calculate the ones that carry a conclusion again from the raw data, with your own script. Compare them with the run before you write.
- **Not following your own advice.** If the page says that an average can hide a mixture, don't call the other samples clean because of their averages. Check each conclusion against each warning on the page.
- **Two numbers that seem to disagree.** Readers will notice. Explain why both can be right, or say that you don't know. A ratio of reads and a ratio of genomes differ when the genomes have different lengths.
- **Ignoring small differences.** "Slightly higher" hides a sample where the difference is large. Look at every sample, find the cause, and say it.

## Check

```sh
pnpm validate <slug>
pnpm dev          # read the page at half a screen's width, next to Galaxy
```

Leave `draft: true`. Leave `maintainers` and `contributions` empty until the people have agreed. Agents go in `provenance.yml` and nowhere else.

## Done when

`pnpm validate <slug>` shows no errors or warnings, no TODO is left, and the only gaps are screenshots, runs, reviews and approval. Next: `skills/replay-and-screenshots`, because the reviewers need the pictures. When the steps are stable, the guide also gets a page for Orbit (`skills/orbit-page`). Its messages reuse your questions, settings and expected results, so keep each setting and its reason together on the page.
