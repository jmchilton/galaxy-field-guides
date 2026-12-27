# Accessibility review of workbook-import, sixth

Page commit 251a3e3. Reviewer: claude-opus-5-6, Claude Code, as in the second to fifth reviews.

Read: the difference to 57f4f5f, which I approved; the built page, its print version and the OTTR chapter. In Galaxy 26.2.rc1 I did steps 1.3 and 2.2 to 3.4, the Tip after 4.3 and the way back to an empty import page with the keyboard, and used the mouse only for the two cards that the page names. I looked at step 2.6 in four sizes. Not checked: the import for the final task, a real screen reader, and other servers.

Approved. Both points under "Should fix" are wishes and don't stop anybody for good. Each changes the words of a numbered step, so they are best made before the next literal run.

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
4 passed
```

## Must fix

None.

## Should fix

1. **Step 2.6: "make the browser window wider or zoom out" doesn't help readers who need a large zoom.** The keys for zooming work without a mouse. But zooming out takes away what a reader with low vision needs. The end of a link and its indicator can be seen together at 1400 pixels, and at 1280 only after closing the history. At 200% zoom of a 1920 pixel window they can't, even with both side panels closed. At 200% of 1280 pixels the ends of the links don't show at all. The same check is possible in the sheet itself, at any size. I would accept:

   "If you can't see the ends of the links beside it, click **History** at the top right to close that panel, or make the browser window wider. The arrow in its place brings the panel back. If you need a large zoom, check your copy of the sheet instead: the links under `URI 1` must end in `_1.fastq.gz`, and those under `URI 2` in `_2.fastq.gz`."

2. **Step 3.4: with the keyboard, the wrong icon comes first.** After **Insert FastQC or Falco output** the focus stays on that button, below the new bar. Tab then leads to the icon under Image content, which has the same name, **Dataset collection**. I followed it, and both MultiQC items turned red. The recovery in step 3.2 sends the reader back to the same place. "Leave the orange box under Image content" helps, but doesn't say where the right icon is. I would accept, after "Click the icon with two folders (**Dataset collection**) beside it.":

   "With a keyboard, go up to it with Shift+Tab, because Tab leads to the one under Image content."

## Nice to have

- **Large zoom.** Introduction to section 2, no step. At 200% zoom in a window of 1280 × 800 pixels, Galaxy's middle part has no width while **Tools** and the history are both open. I would accept: "If you zoom in and the middle of Galaxy gets too narrow, click **Tools** on the left and **History** at the top right to close these panels." One place for all guides would be better.
- **Final task:** "repeat steps 2.2 to 2.4 with the same choices" needs the same two clicks with a mouse again. The page says before section 2 which ones, so this isn't a trap.

## What works

- **Steps 3.1 to 3.3:** the search box still held "flatten", as "in place of `flatten`" says, and typing replaced it. The tool panel was open at the start, as "unless the tool panel is already open" allows for.
- **Step 3.4 with Shift+Tab:** the RawData item could be chosen, and MultiQC finished.
- **Tip after 4.3:** the items of the list open with Enter, and Tab leads into the file shown. I didn't scroll down to the values. "Answer the question below first" also spares keyboard users the way back.
- **Final task, answer:** the Galaxy logo is reached with Tab, is called "homepage", and clears the import page. The wizard then starts at its first question.
- **Page:** 20 steps, and every link within the page leads somewhere. Nothing is cut off at 390 and 320 pixels.
- **OTTR:** `pnpm ottr` reports "ok". The guide has no code boxes.

## Rubric

A1 to A5 met. For A5, the two points above are Galaxy's barriers, and the page could lead around them.
