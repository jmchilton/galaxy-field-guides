---
name: review-science
description: Review the scientific claims, numbers and limits in a Galaxy guide. Use before publication and after any change to results or conclusions.
---

# Science review

Follow `skills/shared/reviewing.md`. Score S1 to S6 and R3 in `skills/shared/rubric.md`.

Read the page, `provenance.yml`, the run's `state.json`, and the study itself. If you could read only the abstract, say so: some claims can't be checked from it.

## Check in this order

1. **List the claims yourself** before you look at `claims` in `provenance.yml`. Include small ones, such as "about one in ten of these genes". Then compare the lists. A claim on the page that isn't recorded is a finding.
2. **Trace each number** to the run or a source. Recalculate the ones that carry a conclusion from the raw data, with your own script, before you look at the project's `independent_check.py`. Look at every sample, not only the ones the page names.
3. **Check directions.** Which group is the reference? Does a positive value mean what the page says? Do the sample labels match the archive record?
4. **Check the statistics.** What does the cutoff control, before and after any later filter? Is the ranking by P value or by size? How many replicates are there?
5. **Ask what else could explain the result**: contamination, batch, the reference genome, the counting method, chance.
6. **Read the limits.** Do they name what would mislead a reader of this data? Is anything stated more firmly than its support?
7. **Hold the page to its own advice.** List its warnings, such as "an average can hide a mixture". Does each conclusion respect them, for every sample?
8. **Look for numbers that seem to disagree**, on the page or between the page and a source. Is the difference explained?

An agent's science review isn't an expert review. An expert is a named person who knows the field and has read the study.
