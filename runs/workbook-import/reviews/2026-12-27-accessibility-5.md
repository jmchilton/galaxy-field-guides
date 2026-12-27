# Accessibility review of workbook-import, fifth

Page commit 57f4f5f. Reviewer: claude-opus-5-6, Claude Code, as in the second to fourth reviews.

Read: the difference to 2369193, which I approved; the built page and its print version; the OTTR chapter. Not checked: Galaxy, the two archive pages, and a real screen reader. The box "About this guide" is the same on all guides, so I reported on it to the coordinator and it doesn't count here.

Approved.

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
4 passed
```

- **Links in step 4.4:** "sample 6-LMG" and "sample 7-LMG" make sense in a list of links, and each differs from the other.
- **Step 4.4, "Only one record has a line called Description":** the reader looks for a word and not for a place or a color.
- **Step 2.6:** "the number in a link and the indicator beside it" can be checked in the text of the table. The red message is still given with its words.
- **Solution after 3.5 and introduction of section 4:** the explanation is inside the fold-out, and print shows it. The new introduction follows its heading, and the text still leads to step 4.1.
- **Headings, steps and fold-outs:** the headings are the same, there are 20 steps, and every link within the page leads somewhere. The name of each solution begins with its new question.
- **OTTR:** `pnpm ottr` reports "ok". The moved text, both links and the longer advice are in the chapter. The guide has no code boxes, so the check of code boxes has nothing to compare here.

## Must fix

None.

## Should fix

None.

## Rubric

All five scores are "met", as in the third review.
