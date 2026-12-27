# Accessibility review of notebook-to-workflow, eighth

Page commit f14c2ab. Reviewer: claude-opus-5-6, Claude Code, as in the first seven reviews.

Read: the difference to 6418f0c, which I approved; the built page and the OTTR chapter at 200% zoom of a 1280 pixel window and at 390 and 320 pixels. Both came from a clean copy of f14c2ab. Not checked: Galaxy, a real screen reader, and what the new text says about Galaxy or the science.

Approved.

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
4 passed
```

- **Sentences for keyboard users:** they now stand right after "To change a setting, click the box of the tool", before both tables, on the page and in the chapter. That was the first wish of my seventh review.
- **Question mark in section 1:** it now has its name, **Support, Contact, and Community**. That was the second wish.
- **The longer first table:** it still fits at 390 and 320 pixels without scrolling, on the page and in the chapter, and no text is cut off. At 390 pixels it is 1,638 pixels high on the page, 180 more than before. Its name hasn't changed, and it differs from that of the second table.
- **Failed jobs:** the page names two signs besides the red color, the number of jobs and the tab **Debug**.
- **Links:** every link within the page and the chapter leads somewhere, and neither scrolls sideways.
- **OTTR:** `pnpm ottr` reports "ok".

## Must fix

None.

## Should fix

None.

## Next time

- **First table, second row:** it holds two subjects, the kind of file and the decimal point, and the longest cell of the table. As two rows, each could be found by its first column, which helps most on a phone and with a screen reader.

## Rubric

A1, A2, A4 and A5 met. A3 partly, because the names in the picture of 5.5 are small.
