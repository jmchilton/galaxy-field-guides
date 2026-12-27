# Accessibility review of notebook-to-workflow, second

Page commit 1b1f8a2. Reviewer: claude-opus-5-6, Claude Code. I wrote the first review and none of the page.

Read: the difference between 5aaba37 and 1b1f8a2, against my first report, the site's styles from 5727e12, and finding 13 in `docs/galaxy-findings.md`. In Galaxy I looked at two things in the finished run of a replay, and saved nothing.

## Verdict

Approved. All eight points are fixed.

**My second fix was wrong.** I proposed Enter on **Connect output** to open a tool's settings. It opens them, but it also removes the connection to the next tool. I had looked only at whether the panel opened. The notebook agent found the mistake before the page used it. The skill for this review now says to compare the state before and after.

## Tried

| What | Seen |
|---|---|
| **Output will be visible in history** on Sort, Enter twice | The settings open. All 9 connections are there before, between and after. The output is hidden after the first Enter and visible again after the second |
| Window of 700 pixels, step 3.1's hint | With Tools closed, **Save** and **Editor** are still cut off. After a click on **History** at the top right, both and **Extract Workflow** are visible. The arrow in its place brings the history back |
| The boxes with text to copy, with the site's styles on a small test page | Nothing is cut off at 328 pixels or in print, the print is dark on white, and the copied text is the same, without the sign for a continued line |

The check of 5.5 on the tab **Inputs** is the one I saw in the first review, and the added sentence about the word Basal covers the old luminal table too.

## Must fix

None.

## Should fix

None.

## Rubric

| Criterion | Score | Reason |
|---|---|---|
| A1* | met | The check in 5.5 is also there in words, and the numbers behind the colors are named |
| A2* | met | From the first review. The descriptions haven't changed |
| A3 | partly | The names in the picture of 5.5 are still small. The step and the description give them |
| A4 | met | The headers have names, and the links say "step" |
| A5 | met | Paper, small windows and the workflow editor have a way that works |

## Not checked

- The page as built, and axe. I built nothing. The coordinator reports that the test passes in all four modes.
- A real screen reader, and any browser but Chromium.
- The three new names in step 6.4, **This Invocation's Reports**, **View** and **View Existing Reports**, with a keyboard.
- `evals/notebook-to-workflow/faults.yml` and the process notes, which I was asked not to open.
