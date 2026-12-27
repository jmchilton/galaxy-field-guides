# Accessibility review of notebook-to-workflow

Page commit 5aaba37. Reviewer: claude-opus-5-6, Claude Code. I hadn't seen the guide before and wrote none of it.

Read: the whole Markdown, then the page in Chromium: the accessibility tree, all 132 Tab stops, 390 and 320 pixel screens, text spacing, forced colors, and an A4 PDF of 24 pages. I looked at the three pictures as files, and at both heatmaps at phone width. In Galaxy on the local server I looked at the finished run of a replay, with a keyboard and in small windows, and saved nothing. I read the keyboard notes in both exploratory runs and in `docs/galaxy-findings.md`.

`GUIDE=notebook-to-workflow pnpm test:site accessibility`, on a fresh build: **4 failed**, all for the same three table headers (number 6 below).

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
```

Not checked: see the end.

## Verdict

Changes requested. Three things stop some readers: one on paper, one with a keyboard, and one without the picture. Each has a short fix, and none needs a new step.

## Must fix

1. **Steps 1.2, 3.2 and 5.1 on paper: the boxes with text to copy are cut off.** The links end in the middle ("limma-voom_normalised_co"), and four of the five lines for the notebook lose most of their words. The letters are also pale gray on white. On the screen the same lines run up to 1,729 pixels wide, so even on a wide screen a reader has to scroll sideways to read plain sentences.

   *Fix, in the site's styles and not in the page:* wrap the lines of `.prose pre` with `white-space: pre-wrap; overflow-wrap: anywhere;`, and in `print.css` give it and its `span`s a dark color. Copied text stays the same.

   Changes neither the words nor what the reader does.

2. **"Use your own data" and "Your turn": "click the box of the tool" can't be done with a keyboard, and the page doesn't say what can.** Tab skips the box and stops only at small buttons inside it. The final task depends on this. There is a way, which I tried on Sort: the button **Connect output** in the box opens the tool's settings with Enter, and **on column** can then be reached with Tab.

   *Fix, after "click the box of the tool in the workflow editor.":* "With a keyboard, press Tab until you reach the button **Connect output** in that box, then Enter and Escape. The settings open on the right." In "Your turn", a link to this sentence is enough.

   Changes what a keyboard reader does. A screen reader doesn't hear which tool the button belongs to, but the settings have the tool's name as a heading. One button in each box has no name and removes a connection, so the page should name the right one.

3. **Step 5.5: the most important check can be made only by looking at the picture.** When the inputs are wrong, both tables are right and only the names below the heatmap are wrong. Galaxy gives the picture in the report an empty text alternative, so a screen reader passes over it without a word. The reader would send on a wrong figure.

   The same check exists as a table: the tab **Inputs**, two places left of **Report**, lists each input with its dataset.

   *Fix, after the expected result:* "You can also check this without the picture. The tab **Inputs** must show Normalised counts beside Normalised counts, and Basal differential expression table beside Differential expression table."

   Changes what a reader who can't see the picture does, and helps everybody.

## Should fix

4. **Step 2.8 and the question after it: say where the numbers are.** The colors are the only thing that the page offers for "Where is Csn1s2b highest?". Dark red and dark blue also look alike in gray print.

   *Fix, after "The values are on a log2 scale.":* "You find them as numbers in the item that starts with Cut." Changes what some readers do.

5. **The keyboard paragraph in section 3 is in the right place and true, but hard to follow.** It starts like any other paragraph. It says "step 3" where the page says 3.3. Step 3.1 then tells everybody to switch to **Editor**, although keyboard readers should stay in **Text** for 3.2. It leaves out two things that the second exploratory run found.

   *Fix, the whole paragraph:* "**With a keyboard only,** stay in **Text** for steps 3.2 and 3.4, because Tab can't leave a box of text or code in **Editor**. Use Editor only for the three results in step 3.3. The arrow keys switch between the two. After you insert a cell, press Escape. To choose its dataset, type the start of its name and press Enter. Then press Shift+Tab until you reach **Collapse Editor**, and Enter. Now Tab moves on."

   Changes what a keyboard reader does.

6. **Three tables have an empty first header:** the samples in section 2, the comparison in the solution of section 6, and Hmgcr. A screen reader has no name for the first column, and the project's own test fails.

   *Fix:* "Cells", "Compared" and "Cells". Words only.

7. **Step 3.4's hint about a small window comes too late, and isn't enough at 200% zoom.** With Tools open, which it is after section 2:

   | Width of the window | Cut off with Tools open | With Tools closed |
   |---|---|---|
   | 1,400 | nothing | nothing |
   | 1,200 | **Save** | nothing |
   | 1,024 | **Save** and the switch to **Editor** | nothing |
   | 700, which is 1,400 at 200% zoom | also **Extract Workflow** | **Save**, **Editor** and a part of **Extract Workflow** |

   So some readers are stuck in 3.1, before they get to the hint. At 700 everything fits once the history is closed too, with the button **Close panel** on its left edge.

   *Fix, at the end of the first paragraph of 3.1, and out of 3.4:* "If buttons at the top are cut off, click **Tools** on the left, which closes that panel. If that isn't enough, close the history too, with the arrow on its left edge (**Close panel**)." Changes what the reader does.

8. **Step numbers and links.** Section 2 says "Steps 1 to 3", "steps 4 and 5" and "steps 6 to 8", but the page and a screen reader say 2.1 to 2.8. In the recovery of 5.5, two links are only a number, and step 5.3 isn't a link.

   *Fix:* "Steps 2.1 to 2.3", "steps 2.4 and 2.5", "steps 2.6 to 2.8". `[steps 5.2](#s5.2) to [5.4](#s5.4)` and `[step 5.3](#s5.3)`. Words only.

For a later version: the names in the picture of 5.5 are about 8 pixels high at the width of the page. A crop to the lowest rows would make them larger. The alt text and the step give the names, so nothing is lost.

## What was asked

- **The heatmaps.** 2.8 can be followed from the text, the picture's description and the Cut table, once the page names that table (4). 5.5 can't yet (3). The final task is checked with names and counts from tables, so it needs no picture.
- **5.3.** It works without the green ticks. The names of the input and of the dataset are text, the eye has a name (**View currently selected**), and the page explains that the tick proves nothing. The name of the chosen dataset isn't part of the list's own name, so a screen reader user has to read on past the list.
- **The alt texts** agree with the pictures. I compared the red and blue rows of 2.8 one by one. None gives away an answer. In 2.8, the reader still has to find Csn1s2b among the 17 rows, and in 5.5 the question is about the sentences, not the picture.
- **Section 6 with a keyboard.** Both reports open as plain text, and Tab leaves both boxes. **Save** and **Exit** in the workflow editor can be reached. Nobody had tried this before.
- **Headings, words and copied text** are fine. The headings make sense as a list, and the text for the notebook is plain Markdown that also works in **Text**.

## Rubric

| Criterion | Score | Reason |
|---|---|---|
| A1* | not met | The check in 5.5 depends on the picture alone (3) |
| A2* | met | All three compared with their pictures |
| A3 | partly | 2.8 and 4.1 are readable at the width of the page. The names in 5.5 are small, and on a phone both heatmaps need "Full size" |
| A4 | partly | Two links are only a number, and three headers are empty |
| A5 | partly | The page works with a keyboard and on a phone. On paper, text is cut off (1). One Galaxy step has a keyboard route that the page doesn't name (2) |

## Not checked

- No real screen reader, and only Chromium.
- The eight tools of section 2 with a keyboard. The first exploratory run did a part of them.
- Section 3 in **Editor** with a keyboard. I rely on the second exploratory run, and tried only the switch between **Text** and **Editor**.
- **Close panel** with a mouse. I used Enter, and my scripted click on the edge missed it.
- Saving anything in section 6 or in the final task.
- `evals/notebook-to-workflow/faults.yml` and the process notes. I was asked not to open them.
