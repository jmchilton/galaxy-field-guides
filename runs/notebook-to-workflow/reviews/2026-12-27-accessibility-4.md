# Accessibility review of notebook-to-workflow, fourth

Page commit 29a3521. Reviewer: claude-opus-5-6, Claude Code, as in the first three reviews.

Read: the difference to 4841bb0, which I approved; the built page; section 6 in Galaxy 26.2.rc1, with the keyboard only, in a finished run on basal cells; and the OTTR chapter. Not checked: steps 6.6 and 6.7, whose text only got new numbers, a real screen reader, and other servers. The box "About this guide" was being changed at the time, so I left it out.

Approved.

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
4 passed
```

## Must fix

None.

## Should fix

None.

## Section 6 with the keyboard only

I typed one sentence into a new copy of the report and followed it. All buttons were reached with Tab or Shift+Tab, showed the focus and worked with Enter.

| Step | Before | After |
|---|---|---|
| 6.1 **Edit**, **Create Report** | The report of the run | A new copy, open as text. Tab can leave the box of text |
| 6.3 **Save** | "Save Invocation Report" | One change sent. The button says that there are no changes to save |
| 6.3 **Preview** | Text | The report with my sentence, two tables and the heatmap |
| 6.4 **Edit** in the shown report | The report | The same copy as text |
| 6.5 **This Invocation's Reports** | The shown report, or its text after **Save** | The list of copies. The same from both |
| 6.5 **View** | The list | The same copy, with my sentence |
| 6.5 tab **Report** again | | The old sentences, without mine, as the page says |
| 6.5 **View Existing Reports** there, then **View** | The old sentences | The same copy as with **This Invocation's Reports** |

None of these buttons changed anything besides **Create Report** and **Save**.

## The page

- **Headings and contents:** "6. Compare basal and luminal cells" is in the outline and in both lists of contents, and every link leads to its place. It makes sense alone, and better than "Make the report true".
- **Steps:** 30, and the counter says so. The tick boxes of 6.1 to 6.7 have the right names. "step 6.6" leads to the workflow's report.
- **Question after 6.3:** the 20 luminal names are now text. Before, readers needed the picture in section 2, so this is better for everybody who can't see it well.
- **Step 5.2:** "the blue button with the triangle, at the bottom right (**Run workflow**)" still gives the name.
- **Narrow screen:** nothing is cut off at 320 pixels.

## OTTR

`pnpm ottr` reports "ok" with the check of code boxes character by character (af9a850). The chapter has the new heading, steps 6.1 to 6.7 and the link to 6.6. This guide has no tabs in its code boxes, so it doesn't test that part of the fix.

## Rubric

The scores of the second review stand: A1, A2, A4 and A5 met, A3 partly, because the names in the picture of 5.5 are small.
