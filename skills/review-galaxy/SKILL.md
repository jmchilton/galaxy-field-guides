---
name: review-galaxy
description: Review the Galaxy instructions in a guide, such as labels, settings, expected results, mistakes and recoveries. Use before publication and when the Galaxy version changes.
---

# Galaxy review

Follow `skills/shared/reviewing.md`. Score G1 to G6, R1 and R2 in `skills/shared/rubric.md`.

Work with the page open next to a Galaxy server of the stated version (`docs/GALAXY_SERVER.md`). You may use the API and Galaxy's source. You are not the literal reader.

## Check

1. **Labels.** Find each bold label on the screen. Compare spelling and capitals. For an icon, check that a person could find it from the words alone.
2. **Settings.** Compare the settings on the page with those in the run's `state.json`. Look for a setting that was changed in the run and isn't mentioned.
3. **Expected results.** For each one, ask: what would the reader see if they had made the likely mistake? If it looks the same, the expected result is too weak.
4. **Mistakes.** Make each one on purpose. Is the message word for word? Does the recovery work from that state?
5. **Silent failures.** For each step, think of an input or click that gives a wrong result with no message. Is there a warning before it?
6. **Dependencies.** Does `depends.yml` list every tool, version, dataset and known bug the page relies on? Run `pnpm check:online <slug>`.
7. **Other servers.** Would the steps differ on the public servers it names, for example in tool versions or panel names?
