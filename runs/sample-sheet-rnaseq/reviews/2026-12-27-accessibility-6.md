# Accessibility review of sample-sheet-rnaseq, sixth

Page commit 0b35902. Reviewer: claude-opus-5-6, Claude Code, as in the first five reviews.

Read: the difference to b91ac1f, which I approved; the built page and the OTTR chapter at 200% zoom of a 1280 pixel window and at 390 and 320 pixels; the text of both as PDF; and the code of Galaxy's history and list builder. All came from a clean copy of 0b35902. I also opened the public home page. Not checked: Galaxy itself, a real screen reader, and what the new text says about Galaxy or the science.

Changes requested, because of one sentence that is missing.

```text
Tested in light: /guides/sample-sheet-rnaseq/
Tested in dark: /guides/sample-sheet-rnaseq/
Tested in mobile: /guides/sample-sheet-rnaseq/
Tested in print: /guides/sample-sheet-rnaseq/
4 passed
```

## Must fix

1. **"Use your own data": readers without a mouse are stopped late, and once without a word.** In "Make a collection of single files", the card **Flat List** reacts only to a mouse, by Galaxy's code, like the cards of finding 15 in `docs/galaxy-findings.md`. Galaxy chooses it by itself if the names don't look like pairs. With names such as `wt_1` and `wt_2`, which the box itself uses, it chooses **List of Paired Datasets**. A reader with only a keyboard can't change that, and the box says nothing about it. Even with a good collection they are stopped again at **An Existing Collection**. The page says "This needs a mouse" there, but only after the box, when the tables are already changed. The introduction promises that a text editor is enough for section 3, and that holds only for open links.

   Words that would do, as a paragraph of its own after "You need a count table for each sample, …":

   "If you use only a keyboard, your count tables need open links, for the way in [step 3.1](#s3.1). For tables in Galaxy or on your computer, ask somebody with a mouse to help: the cards **Flat List**, **An Existing Collection** and **Select collection** react only to a mouse or a touch screen."

   And in the box: "Choose the card **Flat List** (this needs a mouse), click **Next** …". No numbered step changes.

## Should fix

None.

## What works

- **The closed box with the keyboard:** Tab reaches "How to change your tables in Galaxy" with a visible outline. Enter and Space open and close it, and the focus stays. This holds for the chapter too.
- **For a screen reader:** the box is a group with its title, two paragraphs and a list of four items. Each item begins with a name in bold, and the table above uses the same words, such as "Cut the tables down".
- **Printed:** the page prints the box open, with all four items.
- **Select Items:** by the code it is a button with this title, and the button with the number of selected items has its number as text. Both are normal buttons, and the menu with **Advanced Build List** works with the arrow keys. So only the card stops a reader here.
- **The tables:** all three tables of the section fit at 390 and 320 pixels without scrolling, on the page and in the chapter. No text is cut off, and each has a name of its own. The page and the chapter don't scroll sideways.
- **OTTR:** `pnpm ottr` reports "ok".
- **Public home page:** axe finds nothing in light and dark, at 390 and 320 pixels and at 200% zoom. Nothing scrolls sideways, Tab follows the order of the page, and all eight addresses of the site that it links to answer.

## Next time

- **The box, "tick the files":** by the code, the small boxes in the history are buttons without a name. For a screen reader it would help to say where they are: "the button at the start of each item".
- **OTTR chapter on paper:** closed boxes stay closed there, so these instructions are missing in print. On the site they are printed.

## Rubric

A1 to A4 met. A5 fails until the must is fixed.
