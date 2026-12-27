# Accessibility review of workbook-import, eleventh

Page commit 3619664. Reviewer: claude-opus-5-6, Claude Code, as in the second to tenth reviews.

Read: the difference to ea7aa78, which I approved; the built page and the OTTR chapter at 200% zoom of a 1280 pixel window and at 390 and 320 pixels. Both came from a clean copy of 3619664, with the new tables of 6c67755. Not checked: Galaxy, a real screen reader, and what the new sentences say about Galaxy.

Approved.

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
4 passed
```

## The tables

I measured all four tables. No text is cut off in a cell, and neither the page nor the chapter scrolls sideways in any of the three sizes. Both wishes of my tenth review are done.

- **Page at 390 pixels:** the three tables in "Use your own data" now fit without scrolling. The table of messages is 810 pixels high instead of 990, with three columns of the same width. Only the small table of headers in section 2 still scrolls, by 41 pixels.
- **Page at 320 pixels:** all four scroll in their own frames, by 22 to 111 pixels. "What to do" is now partly visible at the edge, which shows that there is more.
- **OTTR chapter:** each table is in a frame that has a name, such as "Table: Message, Usual cause, What to do", and takes the focus with a visible outline. At 390 pixels all fit. At 320 pixels three of them scroll in their frames.
- **Keyboard:** at 320 pixels the right arrow key scrolled the frame of "Your column holds" to its end, on the page and in the chapter.

## The text

- **New row on MD5:** it says the sign in words, a file that is empty although the collection turns green. So a reader learns not to trust the color.
- **R1 and R2:** the reader is told which part of a file name to go by, in words that can be searched for.
- **Order:** the new sentences stand beside the check they belong to. Every link within the page and the chapter leads somewhere.

## Must fix

None.

## Should fix

None.

## Next time

- **OTTR chapter:** a table's frame is a stop for the Tab key even where nothing scrolls. On the site it isn't. This costs a few key presses and stops nobody.

## Rubric

A1 to A5 met.
