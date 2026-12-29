# Evo2 accessibility review of the revised preview

**Disposition.** One change remains on `b174be0438d96c356c0b618f5d0a737d8858b3c2`. The pointer tips precede the actions in sequential reading order, but the manual guide's **Next** link skips them at 390 px. Disconnected Orbit guidance, unique copy names, and the printed Orbit workflow address passed the revised checks. [Prior static review](2026-12-29-accessibility-1.md) · [Prior browser addendum](2026-12-29-accessibility-browser-addendum.md)

Tested the existing `evo2-accessible-preview.DtEeRt` static preview at its `/galaxy-field-guides` base using Chromium 161.0.8219.4 and Playwright 1.66.1. The browser and the temporary loopback server were closed before releasing the slot to t4c. All browser requests were confined to that server. No browser build, external requests, Galaxy, Brev or Orbit session.

## Must fix

- **s1.3 and s2.7, the Next shortcut skips the pointer tips.** Sequentially, the **Create new history** tip belongs to the end of s1.2 and the **Workflow Run Settings** tip belongs to the end of s2.6. Both state that the trial used a pointer and a keyboard alternative remains unverified. At 390 × 844, with the earlier steps marked complete, Enter on **Next: step 1.3** or **Next: step 2.7** set the corresponding fragment. For both jumps, the tip spanned y = −65 to 60 px, with the sticky progress bar covering y = 0 to 37 px and the target step starting at y = 80 px. After one Tab, focus moved to the target step checkbox and the tip stayed at the same position. A keyboard reader following Next misses the start of the warning. Put each tip inside its target step before the action, or make the step jump land before the tip. Repeat both jumps at 390 px and verify that the warning text is visible and precedes the action in reading order.

## Verified in the revised preview

- **Manual reading and keyboard.** The two tips appear before the affected actions in source order and the settings step tells readers to continue in the checked history if the toggle is absent. At 390 × 844, the first Tab reached **Skip to content**, Enter set focus on main, and Start followed by Tab reached s1.1. Space set **1 of 23 steps done**. Next followed by Tab reached s1.2 with visible focus below the sticky bar. Enter opened the first solution and Space closed it. The rendered heading list starts with the guide title and groups the four numbered sections as level-two headings.
- **Disconnected Orbit reading and navigation.** **Saved reader example** is a level-two heading before **Predict what the splits will show** and the first prompt. Its text says to save `evo2-receipt.json` before the first message, keep Galaxy disconnected, and skip live sign-in, workflow import, current-form comparisons, submission and relay setup. The preflight and handoff sections explicitly send saved-example readers to their next prompt, and the loss section points them to the two `validation_snapshots` in the receipt. Keyboard activation opened **On this page**, followed `#saved-reader-example`, and opened **Show the example receipt**. The return link navigated to the manual guide.
- **Orbit copy names and behavior.** The accessibility tree exposed **Copy the saved reader receipt**, followed by **Copy Orbit message 1, plan**, **2, preflight**, **3, handoff**, **4, splits**, **5, lineage**, **6, snapshots**, and **7, limits**, each with the same “Copy Orbit message” prefix. All eight were reached by Tab, showed visible focus, and reported **Copied** after Space. Each clipboard value exactly matched the associated rendered text. The receipt contained 2,523 characters, parsed as JSON, and ended with its closing brace.
- **Orbit A4 workflow address.** Printed an actual tagged A4 PDF with backgrounds off and the disclosures initially closed. On page 6 of 10, the drawn text has the complete public workflow URL in parentheses directly after **companion workflow**. The saved receipt starts on page 2 and its final closing brace appears on page 4. This verified printed text, without a page-by-page visual inspection.

## Operator evidence from t65

The model-tuning browser assertion passed (`1 passed (8.5s)`). The site checker reported `48 pages and 38 other files checked: 0 error(s)`. The saved Axe coverage lines were:

```
Tested in light: /guides/evo2-finetuning/
Tested in dark: /guides/evo2-finetuning/
Tested in mobile: /guides/evo2-finetuning/
Tested in print: /guides/evo2-finetuning/
  4 passed (7.9s)

Tested in light: /guides/evo2-finetuning/orbit/
Tested in dark: /guides/evo2-finetuning/orbit/
Tested in mobile: /guides/evo2-finetuning/orbit/
Tested in print: /guides/evo2-finetuning/orbit/
  4 passed (11.9s)
```

A5 remains partly met because the browser shortcut hides most of both tips. The live Galaxy keyboard route, screen-reader speech, clipboard denial, and PDF visual pagination remain outside this verification. After a tip-placement change, repeat the targeted manual Next checks and the relevant guide validation and Axe modes against the changed source.
