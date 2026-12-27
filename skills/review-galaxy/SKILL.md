---
name: review-galaxy
description: Review the Galaxy instructions in a guide, such as labels, settings, expected results, mistakes and recoveries. Use before publication and when the Galaxy version changes.
---

# Galaxy review

Follow `skills/shared/reviewing.md`. Score G1 to G6, R1 and R2 in `skills/shared/rubric.md`.

Work with the page open next to a Galaxy server of the stated version (`docs/GALAXY_SERVER.md`). You may use the API and Galaxy's source. You are not the literal reader.

## Check

1. **Labels.** Find each bold label on the screen, also in a window of 1280x800, where words can be cut off. Compare spelling and capitals. For an icon, check that a person could find it from the words alone. If a box already holds text, the page must say to replace it.
2. **Settings.** Compare the settings on the page with those in the run's `state.json`. Look for a setting that was changed in the run and isn't mentioned.
3. **What is on the screen.** At each step and question, ask whether what it needs is still in view or was written down before. Look for a table that turned into text, a form that opens empty again, and "go back to step 3" without the way there. Independent readers found these after every reviewer had passed them.
4. **Expected results.** For each one, ask: what would the reader see if they had made the likely mistake? If it looks the same, the expected result is too weak.
5. **Mistakes.** Make each one on purpose. Is the message word for word? Does the recovery work from that state?
6. **Silent failures.** For each step, think of an input or click that gives a wrong result with no message. Is there a warning before it?
7. **Optional parts.** If the page calls something optional or allowed, leave it out once on each route it offers.
8. **Dependencies.** Does `depends.yml` list every tool, version, dataset and known bug the page relies on? Run `pnpm check:online <slug>`.
9. **Other servers.** Would the steps differ on the public servers it names, for example in tool versions or panel names?
