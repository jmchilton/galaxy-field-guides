# Accessibility review of workbook-import, eighth

Page commit b87488f. Reviewer: claude-opus-5-6, Claude Code, as in the second to seventh reviews.

Read: the difference to 4d7a19c, whose text is the one I approved at 6d61029; the built page at 200% zoom of a 1280 pixel window and at 390 and 320 pixels; and the OTTR chapter. Not checked: Galaxy and a real screen reader. What I say about the keyboard in Galaxy comes from my second and sixth reviews.

Approved, with one sentence to correct for the OTTR chapter.

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
4 passed
```

- **Hints on scrolling (2.2, 2.4, 2.6, 2.7, 3.3):** each stands beside the name of what to look for, so nobody has to go by a place. With the keyboard they do no harm, because these controls are reached with Tab or the arrow keys. They help most at a large zoom, where less fits on the screen.
- **Step 2.6:** the action, the expected result and the picture now come first, and the help for small windows and a large zoom follows. A reader with a large zoom meets the check before the way around it, but in the same step and right after the picture. "Compare them before you bring the panel back" says the order of the actions, which matters most to readers who can't see the table jump.
- **Step 4.4:** on the site the records do open in place of the page, and the Back button is right.
- **Page:** nothing is cut off in the changed steps and the boxes, the page doesn't scroll sideways, and every link within it leads somewhere.
- **OTTR:** `pnpm ottr` reports "ok", and all the new sentences are in the chapter, in the same order.

## Must fix

None.

## Should fix

1. **Step 4.4 is wrong in the OTTR chapter.** The settings of the OTTR book (`link-external-newwindow: true`) open links to other sites in a new tab. I served the chapter and pressed Enter on the link to 6-LMG: a second tab opened, and it had no earlier page, so the Back button does nothing there. Nobody is stuck, because the chapter is still open in the first tab. Wording that is true in both places: "If a record opens in place of this page, use your browser's Back button to return." It changes the text of step 4.4, but not what the reader does.

## Next time

Nothing.

## Rubric

A1 to A5 met on the site.
