---
name: test-a-reviewer
description: Measure how many planted mistakes a review skill or literal reader catches in a guide. Use before an agent review counts as "checked", and when a review skill or model changes.
---

# Test a reviewer

A page may say "checked by an agent" only if we know how many mistakes that kind of reviewer misses. You plant mistakes, run the reviewer, and count. `docs/EVALS.md` has the file format and commands.

## Plant

- Write `evals/<slug>/faults.yml` with about ten mistakes per kind of reviewer. Each must be wrong for certain, matter to a reader, and be possible to notice from what the reviewer can see.
- Mix the kinds. Include at least three omissions, such as a missing warning or step. Reviewers miss those most.
- Use real mistakes from runs and earlier reviews when you have them. Don't use typos.
- Keep mistakes apart, so that one doesn't reveal another. Plant them in two or three sets if they would.
- Try mistakes about Galaxy steps in Galaxy first. Some changes turn out to be harmless.

## Run

1. `pnpm plant <slug> <ids>` writes a faulty copy to `.cache/planted/<slug>/`. Copy that folder out of the repository.
2. Start a fresh agent with the review skill, `skills/shared/`, and the copy. It must not see `evals/`, the original page or this conversation. Don't tell it that mistakes were planted, or how many.
3. Give another fresh agent the correct page. What it reports as "Must fix" and is wrong counts as a false alarm.
4. Repeat with a new agent if you can. One run is a weak measurement.

## Count

A mistake is caught if the report names the right place and the right problem. "This section is unclear" doesn't count. Have someone other than the reviewer do the counting.

Write `evals/<slug>/reviewers.md`: date, model, skill commit, each mistake with caught or missed, the false alarms, and what the missed ones have in common. Put the totals in `catch_rate` for reviews made with the same model and the same version of the skill.

If a reviewer catches less than half, improve the skill or use another model. After you change a skill because of a mistake, that mistake no longer measures anything. Write new ones.
