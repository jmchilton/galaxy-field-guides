# Evo2 accessibility browser addendum

**Disposition.** Changes requested on `bcb3caec72373ccb931cf2f975f14ea75721b464`. The static findings about the Galaxy pointer observations and disconnected Orbit instructions remain open. The rendered manual workflow passed the tested keyboard actions. The rendered review confirmed a repeated accessible name on Orbit copy controls and clarified that the manual answers already have distinct accessible names. [Static report](2026-12-29-accessibility-1.md)

Used the supplied existing static preview `evo2-final-preview.3PMw5P` under its `/galaxy-field-guides` base. Ran Chromium 161.0.8219.4 through Playwright 1.66.1 with a temporary loopback-only static server and blocked page requests outside that origin. Closed the browser and server and released the slot to t4c. The review workspace retains the focus traces and PDFs. The test used no external requests or Galaxy session.

## Axe and site checks from t63

These are the verbatim coverage lines from the saved t63 terminal evidence. That operator's separate pathway/browser assertion passed. The site checker reported `48 pages and 38 other files checked: 0 error(s)`.

```
Tested in light: /guides/evo2-finetuning/
Tested in dark: /guides/evo2-finetuning/
Tested in mobile: /guides/evo2-finetuning/
Tested in print: /guides/evo2-finetuning/
  4 passed (11.0s)

Tested in light: /guides/evo2-finetuning/orbit/
Tested in dark: /guides/evo2-finetuning/orbit/
Tested in mobile: /guides/evo2-finetuning/orbit/
Tested in print: /guides/evo2-finetuning/orbit/
  4 passed (10.1s)
```

The separate browser test was `tests/site/model-tuning.spec.mjs:21:1 › the model-tuning preview links to all stops and both Orbit routes`, with `1 passed (6.1s)`.

## Observed keyboard and layout behavior

- **Manual keyboard at 1440 × 900 and 390 × 844.** The first Tab reached **Skip to content**, which moved focus to `main-content`. Enter on **Start: step 1.1** and **Next: step 1.2** set the expected fragments. The next Tab after each reached the matching checkbox. Space ticked step 1.1 and updated progress to **1 of 23 steps done**. Clear then Undo changed the count to 0 and back to 1 while keeping focus on the same button. All three answers opened with Enter and closed with Space. Shift+Tab returned to the final answer summary. At 390 px, settled focus after Next had checkbox top 99 px and progress bar bottom 37 px. The checkbox center was unobstructed and the browser reported focus visible. The rendered summaries append their questions to the short visible labels. This closes the static concern about duplicate manual summary names in a screen-reader control list.
- **Manual touch at 390 × 844.** The contents disclosure opened, its **Upload the yeast reference** link reached the corresponding heading, tapping the step 1.2 checkbox changed the count to **2 of 23 steps done**, and the progress link reached `#s1.3`. The target's top was 80 px below a progress bar ending at 37 px. A solution disclosure opened by tapping. Both manual tables fit in their 358 px containers.
- **Orbit keyboard and touch.** Keyboard activation opened **On this page**, followed `#saved-reader-example`, opened the receipt disclosure and reached its Copy button. Space displayed **Copied**. At 390 × 844, touch reached the same anchor and the receipt copy produced 2,523 characters of valid JSON including the final brace. The seven prompt controls and receipt control all had the accessible name **Copy the text below** when the receipt was open. Name each by its prompt or receipt. The return link was keyboard reachable and its destination was verified by t63's pathway assertion. Clipboard-denial behavior and keyboard activation of the other seven copy buttons remain unchecked.
- **Reflow.** At 390 CSS px both documents measured 390 px wide, and the tested table last columns and Orbit code blocks fit their containers. At an emulated 200% reflow equivalent, a 1280 × 900 screen with a 640 × 450 CSS viewport and device scale factor 2, both documents measured 640 px wide. Tables and Orbit code fit within 592 px. This covered responsive reflow rather than invoking the browser's zoom menu. The host OS phone UI and screen-reader announcements were outside this check.

## A4 print evidence

Generated actual tagged A4 PDFs with backgrounds off and zero open prose disclosures at the start. Read the drawn PDF text and recorded the page positions of matching strings. The 12-page manual PDF contains the three answers on pages 6, 9 and 10, the split counts on page 6, and the restore receipt information on page 8. The 10-page Orbit PDF contains its three answers and all seven prompts, both workflow table hashes, and the example JSON through its closing brace on page 10. Copy buttons were hidden in print media. Full visual page-by-page inspection of clipping, contrast and pagination remains open.

The inline workflow link prints as a label on both pages. The manual guide independently prints the full downloadable URL in **Files** on PDF page 2, so the manual paper route has a usable destination. The Orbit PDF prints the local workflow filename in the preflight table on page 3. It gives no full workflow or manual-guide URL alongside the inline directions. Give paper readers a printed URL or an explicit pointer to the Files section of the manual guide, especially if the live and saved-example routes are rewritten. The test PDFs' clickable local annotations point to the temporary preview used for this check.

## Repeat on the revised source

- Repeat both route-specific four-mode Axe checks and the pathway/site link checks against a clean preview of the revised commit.
- On the manual page, verify the new warnings precede s1.3 and s2.7 in reading order. Repeat Skip, Start, Next and their resulting focus, step ticking, and narrow-view and print checks for the new callouts. Verify any newly proposed keyboard route in a separately authorized Galaxy slot and compare the before and after history, fields, settings and invocations. The saved records still establish only the prior trial's actions.
- On the Orbit page, follow the disconnected instructions from the opening link to receipt setup, then through preflight and the metrics turn. Check that readers are sent to the example before the first prompt and know which live controls to skip. Repeat keyboard and touch navigation and copying, check unique accessible names if changed, and inspect the revised 390 px, zoom-equivalent and A4 output. Verify printed navigation to the workflow or guide.
- Retain the open checks for browser zoom controls, clipboard denial, real-phone controls if in scope, screen-reader announcements, and visual review of every PDF page. Galaxy keyboard and result-preview paths remain outside the local preview evidence.
