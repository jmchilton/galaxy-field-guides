# Accessibility review of sample-sheet-rnaseq, seventh

Page commit 6586dcf. Reviewer: claude-opus-5-6, Claude Code, as in the first six reviews.

Read: the difference to 0b35902, for which I requested changes; the built page and the OTTR chapter at 200% zoom of a 1280 pixel window and at 390 and 320 pixels, with the keyboard in the box "How to change your tables in Galaxy". Both came from a clean copy of 6586dcf. Not checked: Galaxy itself, a real screen reader, and whether the new text is right about Galaxy or the science. That CSV files can be converted without a mouse is what the author found by trying, not I.

Approved.

```text
Tested in light: /guides/sample-sheet-rnaseq/
Tested in dark: /guides/sample-sheet-rnaseq/
Tested in mobile: /guides/sample-sheet-rnaseq/
Tested in print: /guides/sample-sheet-rnaseq/
4 passed
```

- **The must of my sixth review is fixed:** "Use your own data" says in its second paragraph, before any table is changed, that readers with only a keyboard need open links, and which three cards need a mouse. The box says so again at **Flat List**. The paragraph is in the chapter too, and its link to step 3.1 works in both.
- **The box with the keyboard:** Tab reaches it with a visible outline, Enter and Space open and close it, and the focus stays. This holds for the page and the chapter at all three sizes.
- **Its new first item, "Change CSV files before you use Cut":** it fits at 390 and 320 pixels, on the page and in the chapter, and no text is cut off. It begins with its name in bold like the other four, and names each button and tab by its words.
- **"The button at the start of each item":** this was a wish of my sixth review. It helps because these buttons have no name of their own.
- **The three tables of the section:** they fit at 390 and 320 pixels without scrolling, and no text is cut off.
- **Links:** every link within the page and the chapter leads somewhere, and neither scrolls sideways as a whole.
- **OTTR:** `pnpm ottr` reports "ok".

## Must fix

None.

## Should fix

None.

## Next time

- **The new first item:** it holds two ways, one for a file and one for a collection. As two short items inside it, each would be easier to find again after a switch to Galaxy.
- **OTTR chapter on paper:** closed boxes stay closed there, as I noted in the sixth review.

## Rubric

A1 to A5 met.
