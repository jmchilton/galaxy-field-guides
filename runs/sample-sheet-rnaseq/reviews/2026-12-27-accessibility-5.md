# Accessibility review of sample-sheet-rnaseq, fifth

Page commit b91ac1f. Reviewer: claude-opus-5-6, Claude Code, as in the first four reviews.

Read: the difference to 31ef993, which I approved; the built page at 200% zoom of a 1280 pixel window and at 390 and 320 pixels; and the OTTR chapter. Not checked: Galaxy and a real screen reader. So I haven't seen the table disappear in 3.3, the new order of the messages in 3.6, or **History: CHD1 RNA-seq** in use.

Approved.

```text
Tested in light: /guides/sample-sheet-rnaseq/
Tested in dark: /guides/sample-sheet-rnaseq/
Tested in mobile: /guides/sample-sheet-rnaseq/
Tested in print: /guides/sample-sheet-rnaseq/
4 passed
```

- **Final task:** both wishes of my fourth review are in. The way with the keyboard is a paragraph of its own with a link to step 3.1, and "at the end of this task" says where the five lines are.
- **"The first input soon holds the new sheet, but its files are still on their way":** this holds for the keyboard too. After section 3 with the keyboard both sheets have the same name, so the line below the input is the sign to go by, and the text says so.
- **Step 3.3:** "start again at step 3.1" leads to the place where the way with the keyboard starts.
- **Step 3.6:** **History: CHD1 RNA-seq** is a button with this text in Galaxy's code, so it can be found by its name.
- **Page:** nothing is cut off in the changed steps and the boxes, the page doesn't scroll sideways, and every link within it leads somewhere.
- **OTTR:** `pnpm ottr` reports "ok". The new sentences are in the chapter, the list in the final task is a list, and the five lines have their 15 tabs.

## Must fix

None.

## Should fix

None.

## Next time

Nothing.

## Rubric

A1 to A5 met.
