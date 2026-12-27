# Accessibility review of notebook-to-workflow, ninth

Page commit c7e6cac. Reviewer: claude-opus-5-6, Claude Code, as in the first eight reviews.

Read: the difference to f14c2ab, which I approved; the built page and the OTTR chapter at 200% zoom of a 1280 pixel window and at 390 and 320 pixels. Both came from a clean copy of 6586dcf, where this page is the same as in c7e6cac. Not checked: Galaxy, Excel, a real screen reader, and whether the new text is right about them or the science.

Approved.

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
4 passed
```

- **The new row:** numbers with a point now have a row of their own, so the first column names them. That was the wish of my eighth review.
- **The first table:** with its 11 rows it fits at 390 and 320 pixels without scrolling, on the page and in the chapter, and no text is cut off. Its name hasn't changed.
- **The paragraph on few genes:** it now says what it is about, and no longer "such a result".
- **Links:** every link within the page and the chapter leads somewhere, and neither scrolls sideways as a whole.
- **OTTR:** `pnpm ottr` reports "ok".

## Must fix

None.

## Should fix

None.

## Next time

Nothing new.

## Rubric

A1, A2, A4 and A5 met. A3 partly, because the names in the picture of 5.5 are small.
