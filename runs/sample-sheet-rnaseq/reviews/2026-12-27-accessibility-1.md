# Accessibility review of sample-sheet-rnaseq

Page commit c9d3ba1. Reviewer: claude-opus-5-6, Claude Code. Read: the page as Markdown, built, printed to PDF, at 1440, 390 and 320 pixels, and as an OTTR chapter; the exploration notes; the replay's keyboard part. Galaxy 26.2.rc1 was used with the keyboard only, in a new account, up to **Import** in the form. A finished run of the replay was looked at with the keyboard. Not checked: a real screen reader, everything that starts a job (**Start** in 2.4, **Import** in 3.1, **Run Workflow** in 4.3), a failed run, and other servers.

```text
Tested in light: /guides/sample-sheet-rnaseq/
Tested in dark: /guides/sample-sheet-rnaseq/
Tested in mobile: /guides/sample-sheet-rnaseq/
Tested in print: /guides/sample-sheet-rnaseq/
4 passed
```

## Must fix

1. **The final task has no way for keyboard users.** "Use your own data", "Your turn". It says "Choose the card **Pasted Table**, paste the lines, correct them in the box". The cards can't be reached with Tab (finding 15 in `docs/galaxy-findings.md`). Section 3 says that only steps 3.2 to 3.6 need a mouse, so nothing warns these readers, and nothing sends them back to the way in step 3.1. That way fits: the five lines, saved as a `.tsv` file and chosen through "Already have a completed workbook? Upload it here.", gave the four rows. Add to the task: "With a keyboard only, correct the lines in a text editor, save them as a `.tsv` file, and bring it in as in [step 3.1](#s3.1)."

## Should fix

1. **The keyboard way doesn't say how to notice a file without tabs.** Fold-out after step 3.1. Many text editors write spaces when you press Tab. Galaxy then shows an empty table with "No Rows To Show" and no message about the cause. The fold-out goes from "Choose your file" straight to **Import**. Add after "Choose your file": "The table then shows your four samples. If it says "No Rows To Show", the file has spaces instead of tabs."
2. **A collection in Galaxy can't be described with a keyboard.** "Use your own data", table "Your files", row "In Galaxy, as a collection", and the row below it, which leads there. The card **An Existing Collection** needs a mouse, and we know no other way. Say "This needs a mouse" in the row.
3. **The notice about the mouse comes late.** Introduction of section 3, after signing in, the upload and the import. Nobody is stuck, because there is another way. But the rubric asks for the notice before the start, and the other way needs a text editor or spreadsheet program. Add it to the page's introduction: "Section 3 and the final task need a mouse, or a text editor or spreadsheet program."

## Nice to have

- Step 3.6, recovery: "Make the sheet again from step 3.2" sends a keyboard user to steps that need a mouse. Add "or from step 3.1 with the keyboard".
- Fold-out after step 3.1: a box with the header row and the four links and names, tabs included, would save typing. Leave Condition and Replicate empty, so the reader still does the task.
- Picture in step 3.4: the alt text names the kinds of values and not the values. They are in section 1 and in the expected result, so nothing is lost. "SRR5085167 wt 1, SRR5085168 wt 2, SRR5085169 mut 1, SRR5085170 mut 2" would let a reader compare them.
- "Diagnostic plots from DESeq2" in "Use your own data" is a picture in a PDF file. Say that a reader who can't see it loses no check of the labels, because the first table of the report does that.

## The way with the keyboard

| Part | Checked with the keyboard | Result |
|---|---|---|
| 2.1 to 2.4 | New history, name, link, name of the file. **Start** was reached and not pressed | Works |
| 2.5, 2.6, 3.1 | Workflow imported, form opened | Works |
| Fold-out, file made as the text says | State before: no sheet in the form. After: four rows with the right names, conditions and replicates. **Import** two Tabs further, and enabled | Works. Import not pressed |
| 4.2, 4.3 | All settings follow with Tab. Shift+Tab leads to **Run Workflow**, not yet enabled because the form had no data | Reached, not run |
| 5.1, 6.1, 6.2 | In a finished run: **Report**, the table that scrolls, **View** of Annotated DESeq2 results table | All can be reached |

**Import** by keyboard passed in `2026-12-27-explore-2` and in a replay up to step 4.2, on an earlier text. The replay uses the keyboard only in the fold-out and the mouse in all other steps. So nobody has yet done the whole guide, from step 2.1 to the results, with the keyboard only. The recovery in step 4.3 is untested by keyboard: the finished run has no red item.

## Other checks

- **Copy buttons:** three, one for each box. Each works with Enter and Space, keeps the focus, says "Copied" in a status region, and has a name of its own ("Copy the text in step 3.3"). The copied text is the same as in the guide, with all 15 tabs in the final task. Copying by hand keeps them too, without the sign for continued lines. The buttons aren't in print.
- **Tables:** each has a header row and a name. Those that are too wide on a phone scroll in their own frame, which takes the focus.
- **Colour:** "blue button", "green item" and "green tick" come with a name or a message in words. A "red item" also has a warning triangle, according to Galaxy's code (`states.ts`). We didn't see one.
- **Phone, zoom, text spacing:** nothing is cut off at 390 and 320 pixels. The picture is small on a phone, and opens in full size.
- **Print:** 20 pages, with all fold-outs open. The final task needs the page on a screen, because paper can't show tabs.

## OTTR

`pnpm ottr` reports "ok", and no words are lost. **But the tabs are lost, and the final task doesn't work in the chapter.**

- The chapter's source (`.qmd`) has all five lines with tabs.
- The rendered page has none. Pandoc, which Quarto uses, turns tabs into spaces when it reads the file.
- Text copied from the rendered page has spaces. In **Pasted Table**, **Next** stays disabled. As an uploaded file it gives "No Rows To Show".
- The converter's check compares words and not the spaces between them, so it didn't notice.

This is a fault of the converter and not of the page. `preserve-tabs: true` in the chapter's front matter fixes it: with this line, a trial render kept all 15 tabs, also in the selected text. The check should then compare the text of code boxes character by character.

## Rubric

| Check | Result | Why |
|---|---|---|
| A1* | pass | Nothing depends on colour, place or the picture alone |
| A2* | pass | One picture. Its content is in the text |
| A3 | pass | Cropped, readable at page width, full size on a phone |
| A4 | pass | Links and headings make sense in a list |
| A5 | fail | Page, phone and print work. The final task needs a mouse and doesn't say so |
