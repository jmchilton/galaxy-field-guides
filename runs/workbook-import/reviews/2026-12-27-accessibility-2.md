# Accessibility review of workbook-import, second

Page commit 6be0e5f. Reviewer: claude-opus-5-6, Claude Code. I reviewed an earlier version on 2026-12-26 and wrote none of the page.

Read: the whole Markdown, then the page in Chromium. That was the accessibility tree, all 128 Tab stops, 200% and 400% zoom, a 390 pixel screen, text spacing, forced colors, and an A4 PDF of 25 pages. I looked at all seven pictures at the width of the page, and at two of them (2.6 and 4.2) at phone width. I also went through the Galaxy steps with a keyboard on the local server, in a fresh account.

`GUIDE=workbook-import pnpm test:site accessibility`, on a fresh build of that commit, 4 passed:

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
```

Not checked: see the end.

## Verdict

Changes requested, because of one thing: the page tells a reader who depends on a keyboard too late that two choices need a mouse, and offers no way on. Two or three sentences fix it. Everything else is in good shape.

## Must fix

1. **Before you start, and the introduction to section 2: the notice about the keyboard comes too late.** **Collections** (2.3) and **External Workbook** (2.4) still can't be chosen with a keyboard. Tab skips them, and they have no role. The page says so in section 2, before the steps concerned. By then the reader has an account, has signed in and has downloaded the sheet. For somebody who can't use a mouse, this is a dead end, and the page names no way out.

   I found no other way to choose them: the cards have only a click handler, and the page's address takes no options. I went through the rest of sections 2 to 4 with keys and got stuck nowhere else (the few gaps are under "Not checked"), so help with two clicks should be enough.

   *Fix, a new entry under `requirements`, which shows under "What you need":* `- type: none` with the title "A mouse or a touch screen for one choice each in steps 2.3 and 2.4"

   *Fix, in section 2, in place of "We found no way to make them with a keyboard.":* "If you use only a keyboard, ask somebody for these two clicks. We found nothing else on this page that needs a mouse."

   This changes what such a reader does.

## Should fix

2. **Step 2.6: "click a cell" leaves out the keyboard, which works well here.** Tab goes into the table cell by cell. The arrow keys move through it, the last column scrolls into view, and the current cell has a visible frame.

   *Fix:* "Then scroll the table sideways to its last column, Paired Indicator, or go to a cell with a click or the Tab key and press the right arrow key."

   This changes what a keyboard reader does.

3. **Links that are only a number: 2.7, 3.2, 3.4 and "Use your own data".** In a list of links, a screen reader reads "3.4", "3.3", "3.4". Under section 4 the page already does it better, with "step 3.5" as the link.

   *Fix:* move the word into the link, as in `[step 3.4](#s3.4)` and `[steps 2.2](#s2.2) to [2.4](#s2.4)`. Words only.

4. **"Use your own data", files on your computer: say that this route works with a keyboard.** It is the only import on the page that does from start to end, and a keyboard reader will assume the opposite after section 2.

   *Fix, after "This gives you a list without groups.":* "This way works with a keyboard alone." Words only.

## What was asked

- **Sorting by Name.** The title **Name** takes the focus, and Enter sorts. I chose S2_2, S1_1, S1_2 and S2_1. After Enter the list was in order, the preview paired S1_1 with S1_2 and S2_1 with S2_2, and a screen reader is told "ascending". The page doesn't mention **Name** yet. The words proposed in the Galaxy review of today, "click the column title **Name**", are fine for a keyboard too.
- **"Done with step" boxes.** They help. A screen reader hears "Done with step 2.6" before the text, which is how it learns the number that the links use. Space ticks, the focus stays, and the new count is a status message, which screen readers announce. After a link to a step, the next Tab lands on that step's box.
- **"Didn't work?" links.** They come last in each step, and their names hold the step number. With the boxes they make 40 of 128 Tab stops. That is acceptable, because headings, step links and "Next" skip them.
- **Recovery in 2.7.** Its list of three is read after "Recovery:" as a list of its own, inside step 2.7. On the page it is indented and numbered 1 to 3, so it doesn't look like steps.
- **Solutions.** They open with Enter, and each has the start of its question in its name.

## Fixed since the first review

The peaks can also be read as numbers (the tip in section 4). Green is never the only sign. Icons have names. References to steps are links. The picture of the rules table is cropped and shows the last column. The progress bar shows in forced colors, and Clear can be undone.

## Rubric

| Criterion | Score | Reason |
|---|---|---|
| A1* | met | Every result is also in words or numbers, and the page says that the plot's colors aren't libraries |
| A2* | met | All seven compared with their pictures. The numbers for 3.5, 4.2 and 4.3 agree |
| A3 | met | All are readable at the width of the page. On a phone, 2.6 and 4.2 are small, the step says the same in words, and "Full size" opens the file |
| A4 | partly | Ten links are only a number. Headings and all other links make sense alone |
| A5 | partly | The page works with a keyboard, on a phone and in print. The two mouse steps are announced before they start, but not before the reader starts |

## Tried in Galaxy with a keyboard

| Step | Seen |
|---|---|
| 2.2 | **More** and **Rule-based Data Import** open with Enter |
| 2.3, 2.4 | The choices can't be reached. I used the mouse for them. **Next** works |
| 2.5, 2.6 | Enter on **Drop completed workbook here or click to upload.** opens the file dialog. The table: see 2 |
| 2.7 | **Name** and **Import** can be reached. From the start of the form it takes about 80 presses of Tab, because every cell is a stop |
| 2.8 | A collection opens with Enter |
| 3.1 to 3.4 | All three tools run, with the folder icons, the lists and **Insert FastQC or Falco output** |
| 3.5, 4.1 | **View** opens the report. Its menu can be reached |
| 4.2, 4.3 | **Hide**, **Show only matching samples** (arrow keys), Enter in the box and **Apply** work. **Clear all** and **Close** can be reached. **Apply** comes before the box, so it takes Shift+Tab |
| Your own files | **Upload**, **Upload from Computer**, **Browse Files**, the switch, the name, **Collection Type**, the preview and **Start**. The result was a list with two pairs |

From 2.8 on I used that small list, not the libraries of the guide.

## Not checked

- No real screen reader. Some can click a plain box from their reading mode, so 2.3 and 2.4 may work there. Try NVDA with Firefox and VoiceOver with Safari before publication.
- Any browser but Chromium, and any server but ours.
- I didn't press **Import**, **Clear all** or **Close** in the report, and I didn't use a keyboard for steps 1.2 and 1.3, **Back** in step 2.6 or the deletion in 2.7's recovery.
- Five of the pictures at phone width.
- `pnpm ottr` and the converted chapter.
