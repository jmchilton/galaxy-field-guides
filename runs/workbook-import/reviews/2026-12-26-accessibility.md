# Accessibility review of workbook-import

Page commit a725e85. Reviewer: claude-opus-5-6, Claude Code. I hadn't seen the guide before and wrote none of it.

Read: the rendered page and its Markdown. I used my own Playwright script with Chromium: the accessibility tree, every Tab stop from top to bottom, 200% and 400% zoom, a 390 pixel screen, WCAG text spacing, reduced motion, forced colors, dark mode, and an A4 PDF of 23 pages. axe found no problems in light, dark, phone or 400% views. I looked at all nine pictures at the width of the page, and at three of them (2.7, 4.5 and 5.3) at phone width too. I also tried the import wizard with a keyboard on the local Galaxy 26.2.rc1 at `fe84c387a65`, without signing in.

Not checked: see the end. Problems in the site's own code are in `docs/reviews/2026-12-26-site-accessibility.md`. This review isn't recorded in `provenance.yml`, because the page will be corrected first.

## Must fix

1. **s2.2, s2.3, s2.4 and s3.3: Galaxy's choices can't be made with a keyboard, and the page doesn't say so.** **Collections**, **External Workbook** and **List of Paired Datasets** are plain boxes that only react to a mouse. Tab skips them, they have no role, and only the border color shows which one is chosen. A reader who uses a keyboard or a screen reader stops at step 2.2 without knowing why.

   *Reproduce:* open `/rules` on the local server and press Tab. The focus goes to **Upload Completed Workbook** and **Next**, never to a card. In the page, `.wizard-selection-card` has `tabIndex` -1, no `role` and no link or button inside. Pressing Enter on the arrow icon (**Upload Completed Workbook**) opens nothing either, so that is no way around. The link **Drop completed workbook here or click to upload.** does work with Enter.

   *Fix:* say it before the first import step, for example under "What you need" or at the start of section 2: "In Galaxy 26.2, three choices in the import page need a mouse or a touch screen." I found no other route to the same result with a keyboard. Add this to `docs/galaxy-findings.md` too, because it should be reported to Galaxy.

## Should fix

2. **s5.1 to s5.3: the main result is only in a plot, with no other way to get it from Galaxy.** The page's words describe the plot well, so a reader who can't see it learns the answer. They can't find it themselves, or do the same with their own data. Step 5.3 also says "Move the pointer over a line to see its name", which needs a mouse.

   *Fix:* add a sentence with a text route. FastQC's RawData output has a section called "Per sequence GC content" with a count for each percentage. Try it on the 6-LMG file first and give the numbers a reader should find. For the names in 5.3, say which lines are which by position: "The two lines with their tall peak on the right are 7-LMG."

3. **s4.2 and s4.4: "both are green" is the only sign that a job is done.** In s2.8 and s3.5 the page also quotes the description of the item. In s4.2 the count of 14 is there before the jobs finish.

   *Fix:* add a second sign. In s4.4, for example, say that the items can be opened, or name the state that Galaxy gives in words.

4. **s2.8 and s3.5: step numbers in the text don't match the numbers on the page.** "Repeat from step 1" means the step labeled 2.1, and "start again from step 2 of this section" means 3.2. A screen reader announces "Done with step 2.1", so there is no step 1 to find.

   *Reproduce:* search the page for "step 1 with" and "step 2 of this section".

   *Fix:* write links, as s3.5 already does for step 2.8: `[step 2.1](#s2.1)` and `[step 3.2](#s3.2)`.

5. **s2.7 and s3.4: the pictures of the rules table are too small to read.** The files are 1718 pixels wide. At the width of the page, the table text is about 9 pixels high. On a 390 pixel screen the picture is 328 pixels wide and the text is about 4 pixels high. The words beside the pictures give the row counts, so nothing is lost, but the pictures don't help there. In s2.7 the column with 1 and 2, which the text asks the reader to find, is cut off.

   *Fix:* crop to the rules and the table, without the help text, the orange message and the empty area. Use a narrower browser window, so that the text is larger in the picture. For s2.7, scroll the table so that the last column shows.

6. **Icons without a name.** The page's own style asks for the looks, the place and then the hidden name. These have no name: the pencil (s1.3), the trash can (s2.8), the Galaxy logo (s2.8 and s3.2, called "homepage" in Galaxy), and the crossed-out eye, plus sign and cross in MultiQC (s5.2, s5.3). A screen reader user hears only the name.

   *Fix:* add the names in bold after the looks, taken from Galaxy and from the report. If a MultiQC icon has none, say so.

7. **Six fold-outs are all called "Solution" when read out of context**, and "Check your answer" is the seventh. In a list of controls they can't be told apart.

   *Fix:* this is the site's fixed wording, so add the question's subject in hidden text through the plugin, not in the page.

## Works well

- Every one of the nine alt texts matches its picture and gives what the step needs. The numbers in the alt text of s4.5, s5.2 and s5.3 agree with the pictures.
- The page tells readers to ignore the plot's colors, and gives peak positions in numbers.
- A failed import is described by its words ("0 pairs") and not only by red.
- All 26 tick boxes have a clear name, such as "Done with step 2.7". Solutions open with Enter.
- At 400% zoom and at 390 pixels nothing scrolls sideways except the tables, inside their own box.
- On paper, all solutions are open, all pictures are there and nothing is cut off.

## Rubric

| Criterion | Score | Reason |
|---|---|---|
| A1* | partly | The text says what the pictures show. "Green" stands alone in s4.2 and s4.4, and s5.3 needs a pointer |
| A2* | met | All nine compared with the pictures |
| A3 | partly | Seven are readable at the width of the page. s2.7 and s3.4 are too small, and unreadable on a phone |
| A4 | partly | Links make sense alone. Two step references have the wrong number, and the "Solution" fold-outs are alike |
| A5 | partly | The page works with a keyboard, on a phone and in print. Four of its steps don't work with a keyboard in Galaxy, and the page doesn't say so |

## Not checked

- No real screen reader. I read the accessibility tree that Chromium gives to one. Try NVDA with Firefox and VoiceOver with Safari before publication.
- Only Chromium. Printing open solutions depends on a newer CSS feature that I didn't test in Firefox or Safari.
- The Galaxy steps after the upload, and all of MultiQC, with a keyboard or a screen reader. That needs an account and a finished run.
- Six of the pictures at phone width. I judged s3.4 from its size and from s2.7, which has the same layout.
