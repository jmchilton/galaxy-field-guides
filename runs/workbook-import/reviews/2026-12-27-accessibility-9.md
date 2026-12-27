# Accessibility review of workbook-import, ninth

Page commit 0e74adf. Reviewer: claude-opus-5-6, Claude Code, as in the second to eighth reviews.

Read: the difference to b87488f, which I approved; the built page at 200% zoom of a 1280 pixel window and at 390 and 320 pixels; and the code of Galaxy's history panel. Not checked: Galaxy itself, a real screen reader, and the OTTR chapter of this text.

Approved.

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
4 passed
```

## Finished items in 3.2 and 3.4, without color or motion

They can be recognized, by Galaxy's code.

- **Without color:** the steps name a second sign, the bar or the circle that disappears. The bar also disappears if a job failed. Then the item has a warning triangle, which a finished item doesn't have.
- **Without motion:** with the setting for reduced motion the circle stands still, but it is still there until the job is done, and then it disappears. "Turning" is then the wrong word, but there is no other circle in front of the number. The bar doesn't depend on motion.
- **With a screen reader:** the circle has a text, "This job is currently running.", and before that a clock has "This job is waiting to run." I built an item in the same way and looked at its name in Chromium. It was "This job is currently running. 5: FastQC on collection 4: RawData". When the job is done, the message is gone. This holds for the collections of 3.2 too. The bar has no name of its own, but nobody needs it, because the message says more. The page doesn't mention the message, so the reader has to find it. They meet it at the start of the item's name.

## The other changes

- **Step 4.4:** the sentence is now true on the site and in the OTTR chapter.
- **Step 4.1:** "a plot whose title says 14 lines" can be checked by reading, and counting lines can't.
- **"Check your headers before the import":** the longer item says the sign of the mistake in words, a second row for each sample.
- **Page:** nothing is cut off in the steps, boxes and lists, the page doesn't scroll sideways, and every link within it leads somewhere.

## Must fix

None.

## Should fix

None.

## Next time

- **Finished items, best in "If something goes wrong in Galaxy" for all guides:** "With a screen reader, the name of an unfinished item begins with a message, such as "This job is currently running." When it is done, the message is gone."
- **Step 2.6, "The arrow in its place":** since "Compare them first." stands before it, "its" has lost the panel it is about. "The arrow in place of the panel brings it back" would be clear alone.

## Rubric

A1 to A5 met.
