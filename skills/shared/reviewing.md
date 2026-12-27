# How to review a guide

All reviewers follow this. Your own skill says what to look at.

## Rules

- You must not have written or run the guide. If you did, stop and ask for a fresh agent, from another model family if there is one.
- Read the whole rendered page first, as a reader. Then read the files behind it.
- Look for what is **missing** as well as what is wrong. Agents miss omissions most. For each section, ask what a careful expert would expect to find here.
- Check numbers and labels against the evidence, not against the rest of the page. The page may be wrong the same way twice.
- Don't rewrite the guide. Report what is wrong, where, and why it matters to the reader.
- If you can't check something, say "can't tell" and what you would need. Don't guess.
- Reviewers who know a page stop seeing what is missing. After several rounds of short reviews, a new agent who has never seen the guide reads all of it once more before it is published. In one guide that found a gap that seven earlier reviews had missed.
- A page with no problems is a possible result. Don't invent findings.

## Report

Save it as `runs/<slug>/reviews/<date>-<kind>-<number>.md`. Never write over an earlier report:

```markdown
# Science review of workbook-import

Page commit 1a2b3c4. Reviewer: <model>, <tool>. Read: the page, provenance.yml, the abstract of the study.
Not checked: the full text of the study, because it isn't open.

## Must fix

1. **s4.2, wrong direction.** The page says "higher in lactation". The table's fold change is pregnant minus lactating, and the value is +2.1. A reader would conclude the opposite. Evidence: runs/…/state.json.

## Should fix

## Rubric

| Criterion | Score | Reason |
|---|---|---|
```

"Must fix" is for anything that would give a reader a wrong result, a wrong belief or a dead end. Everything else is "should fix".

## Record it

Add an entry under `reviews` in `content/guides/<slug>/provenance.yml`. The result is `approved` only if "Must fix" is empty. Then name the commit that you read, and sign that: `pnpm fingerprint <slug> --review <kind> --at <commit>`. It ties your review to what you read, and records the version of your skill. Get the commit with `git rev-parse HEAD` before you start, and check with `git status` that nobody has uncommitted edits in the guide. If somebody does, or starts while you read, read the committed version: `git show <commit>:content/guides/<slug>/index.md`.

After the fixes, a new review gets a new entry and a new report. Any change to the page, its pictures or its records ends the old review's effect, so make all the fixes first. A second review can be short: read the difference, and say what you didn't read again.

`catch_rate` comes from `skills/test-a-reviewer`. Leave it `null` if you haven't been tested. The page then gives no number.

Then run `pnpm validate <slug>`.
