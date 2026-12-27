# Accessibility review of sample-sheet-rnaseq, second

Page commit 251a3e3. Reviewer: claude-opus-5-6, Claude Code, as in the first review.

Read: the first review's findings, the difference to c9d3ba1, the built page, its print version and the OTTR chapter. In Galaxy 26.2.rc1 I went from step 2.1 to step 6.2 in a new account with the keyboard only, with the corrected sheet of the final task, and ran the workflow. Not checked: a real screen reader, other servers, and the rows of "Your files" other than what they say.

Approved.

```text
Tested in light: /guides/sample-sheet-rnaseq/
Tested in dark: /guides/sample-sheet-rnaseq/
Tested in mobile: /guides/sample-sheet-rnaseq/
Tested in print: /guides/sample-sheet-rnaseq/
4 passed
```

## Must fix

None.

## Should fix

None.

## Nice to have

1. **Large zoom.** Introduction, no step. At 200% zoom in a window of 1280 × 800 pixels, Galaxy's middle part has no width at all while **Tools** and the history are both open, so the report can't be seen. With both closed, everything works, also with the keyboard. I would accept: "If you zoom in and the middle of Galaxy gets too narrow, click **Tools** on the left and **History** at the top right to close these panels." This holds for all guides, so one place for all would be better.
2. **"Diagnostic plots from DESeq2"** in "Use your own data", no step. Open since the first review. I would accept: "You can leave this picture out. The first table of the report is the check of the labels."

## Findings of the first review

| Finding | Now |
|---|---|
| Must: no way for keyboard users in the final task | Fixed, and it works |
| Should: a file without tabs isn't noticed | Fixed. The fold-out names "No Rows To Show" and the cause |
| Should: **An Existing Collection** needs a mouse | Fixed. The row says so |
| Should: the notice about the mouse comes late | Fixed. It is in the introduction |
| Nice: recovery in 3.6 leads to steps with a mouse | Fixed. It leads to step 3.1 |
| Nice: a box with the header, links and names | Not taken up. Nothing is lost |
| Nice: values in the alt text of step 3.4 | Fixed |
| Nice: the picture in "Diagnostic plots" | Open, see above |
| OTTR: tabs lost in the rendered chapter | Fixed, see below |

## With the keyboard only

- **Final task:** the corrected lines, saved as a `.tsv` file and brought in as step 3.1 says, gave four rows with the right names and values. **Import** took 16 seconds. The first table of the report then said "no other sample" in all four rows, as the answer says.
- **Step 4.2:** Tab reaches all four values, and typing replaces what a box holds.
- **Recovery in 4.3:** I ran the workflow with a misspelled reference first. The red items carry a warning triangle. Enter on one opened it and showed "Reference level 'Control' not found". **Rerun** opened the form with the values filled in. I corrected only the reference, and the second run passed.
- **Step 6.1:** the table takes the focus, and the arrow keys scroll it. The headings scroll away, and the rows stay in place when it scrolls to the right, as the page says. At 200% zoom with the panels closed, the table is visible and takes the focus. I didn't scroll it there.
- **Step 6.2:** **View** is reached, and the table takes the focus. Columns 3 and 7 are numbered at the top.

## OTTR

`pnpm ottr` reports "ok". The five lines have their 15 tabs in the source, in the rendered page, and in text selected there, which is the same as in the guide character by character.

## Rubric

A1 to A5 met. A5 failed in the first review because of the final task.
