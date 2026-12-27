# Accessibility review of notebook-to-workflow, fifth

Page commit 251a3e3. Reviewer: claude-opus-5-6, Claude Code, as in the first four reviews.

Read: the difference to 29a3521, which I approved; the built page, its print version and the OTTR chapter. In Galaxy 26.2.rc1 I tried the buttons of 6.1, 6.5, 6.6 and 6.7 with the keyboard only, at 1400 and 1280 pixels and partly at 200% zoom. For that I used a finished run and a workflow of another guide, because these pages are the same for every workflow. Not checked: the final task in Galaxy, **Save** in 6.7 after reaching it, a real screen reader, and other servers.

Approved.

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
4 passed
```

## Must fix

None.

## Should fix

None.

## Nice to have

- **Large zoom.** Section 1, no step. At 200% zoom in a window of 1280 × 800 pixels, Galaxy's middle part has no width while **Tools** and the history are both open. Step 3.1 says how to close both, but the reader needs it from the start. I would accept, before step 1.1: "If you zoom in and the middle of Galaxy gets too narrow, click **Tools** on the left and **History** at the top right to close these panels." One place for all guides would be better.

## The changes

- **Step 1.1:** "you see no change" spares a reader who can't see the panel well from looking for one.
- **Step 3.3:** the orange box is named with its words, not only its color.
- **Steps 6.1 and 6.2:** writing the numbers down first helps everybody who would have to go back and forth, above all with a screen reader or a large zoom. After **Create Report** the tables are gone, as the page says.
- **Question after 6.3:** the luminal numbers now stand beside the names, so no reader needs the picture or section 2.
- **Step 6.5:** "the button with the eye (**View**)" fits both forms. At 1400 pixels the button says View. At 1280 pixels only the eye is left. It then has no name of its own, and "View Invocation Report" as its description, so the word is still there for a screen reader. Enter opened the copy in both.
- **Step 6.7:** Tab leads to **Save** after a change, and the bar scrolls to it by itself, also at 200% zoom. The icon is named by its shape and its word.
- **Final task:** the new sentence names the report by its place. The way to the settings with the keyboard is linked, as before.
- **Page:** 30 steps, and every link within the page leads somewhere. Nothing is cut off at 390 and 320 pixels.
- **OTTR:** `pnpm ottr` reports "ok".

## Rubric

A1, A2, A4 and A5 met. A3 partly, because the names in the picture of 5.5 are small.
