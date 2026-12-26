# Accessibility review of the site

26 December 2026, by an agent (claude-opus-5-6 in Claude Code) that wrote none of the project. The site was read at commit `a725e85`.

## What we did

Added on 26 December by the agent that built the site. We checked each finding against the code and agree with all of them. All are fixed except the parts named here. `tests/site/guide.spec.mjs` tests findings 1 to 8 on the sample guide.

**Done differently from the suggestion**

- **Finding 2:** the focus doesn't move to the Start link. **Clear** turns into **Undo** and keeps the focus, so one more key press brings the ticks back.
- **Finding 5:** the link "Full size" stands under the caption, and covers the picture too, so a click on the picture still works.
- **Finding 7:** the names come from the table's headers. A small script removes the Tab stop when a table fits. Without scripts every table keeps it. The names are set in a plugin of our own, because the hub's file is a copy.

**Not done**

- **Finding 7, telling the hub.** We don't open issues without being asked. The suggestion for the hub: name each table after its headers in `rehype-scrollable-tables.mjs`.
- **Finding 9, a screen reader.** The lists have their role now, and nobody has tried VoiceOver.

**Also done:** each "Solution" is read with its question, as the review of the workbook guide asked. The text under this section is unchanged and describes the site as it was.

**Result.** I found no clear failure of WCAG 2.1 AA in what I could test. Two findings, 1 and 2, are close enough to a criterion that they should be fixed first. The rest makes the page better to use with a screen reader, in high contrast or on paper.

**What I did.** In Chromium, with my own Playwright script:

- axe with all its rules on nine pages (home, guides, the workbook guide, about, feeds, pathways, a topic, a tag and 404) in light, dark, at 390 pixels and at 320 by 256 pixels, which equals 400% zoom. No violations and no sideways scrolling.
- axe marked the text on the gradient header as "can't tell". I looked at it: white and near-white text on dark blue.
- On the guide page: the accessibility tree, all 132 Tab stops, 200% zoom, WCAG text spacing, reduced motion, forced colors and an A4 PDF.
- The built site lists no guide yet. I looked at guide cards and a pathway in an existing build of the test content.

## Must fix

None.

## Should fix

### 1. The current page in the main menu is marked by color only

The current link is gold and the others are light grey. The contrast between the two is about 1.1 to 1, so many people can't see the difference. In forced colors there is none. Screen readers do get `aria-current`. This touches WCAG 1.4.1, Use of Color.

*Reproduce:* open `/guides/` and compare "Guides" with "Pathways". Then turn on forced colors.

*Fix:* underline the current link, or give it a line below, in `src/layouts/BaseLayout.astro`. A border or an underline survives forced colors.

### 2. The change in progress isn't announced, and Clear can't be undone

Ticking a step changes "0 of 26 steps done" and the Next link elsewhere on the page. Nothing tells a screen reader, because the page has no live region. This touches WCAG 4.1.3, Status Messages. **Clear** removes all ticks at once, with no question and no undo. The button then disappears while it has the focus.

*Reproduce:* tick two steps, then press Enter on **Clear**. `document.activeElement` is the page body. In Chromium the next Tab goes on from the same place, and other browsers may start at the top.

*Fix:* in `GuideProgress.vue`, put `role="status"` on the count. After Clear, move the focus to the Start link and offer "Undo".

### 3. The progress bar vanishes in forced colors

The bar and its filling are only background colors, and Windows high contrast replaces those. The space stays empty. The count beside it still says the same in words.

*Reproduce:* emulate `forced-colors: active`, tick ten steps and look at the side column.

*Fix:* add `@media (forced-colors: active)` with a border on the bar and `background: Highlight; forced-color-adjust: none` on the filling.

### 4. Every section heading is read with "Link to this section" at its end

The `#` link is inside the heading. A list of headings says "1. Meet the samples Link to this section". The seven links also share one name.

*Reproduce:* look at the headings in Chromium's accessibility tree.

*Fix:* put the link after the heading, not in it, and name it after the section: "Link to 1. Meet the samples".

### 5. The links on pictures don't say what they do

Each picture links to its full size. The link's name is the alt text, so a screen reader reads a long description as a link and doesn't say that it opens a picture. Sighted readers get no hint either, although two pictures in the workbook guide need it on a phone.

*Fix:* in `renderFigure`, give the link a name such as "Open the picture for step 2.7 at full size" and keep the alt text on the picture. A link's `aria-label` can hide the alt text inside it, so put a separate link in the caption: "Full size".

### 6. Boxes have the role "note" and no name

A screen reader can say "note" for an expected result, a warning and a question alike. The plugin also removes the colon, so the words run together: "Expected result The sheet has one row".

*Reproduce:* the accessibility tree shows `note ""` for each box.

*Fix:* in `renderBox`, give the label an ID and point `aria-labelledby` at it. Keep the colon in hidden text.

### 7. Scrolling tables are called "Table 1" and "Table 2"

These names appear as landmarks and don't say what is in the table. The box is also a Tab stop when the table fits and nothing scrolls.

*Fix:* build the name from the headers ("Table: Header in the lab sheet, Change it to"), or let the guide give a caption. The file comes from the hub, so suggest it there.

### 8. On paper, some addresses are missing

Links in the running text are printed with their address. The sources, the tutorials under "Where to go next", the downloads and the servers are printed as titles only. The page's own address isn't printed.

*Reproduce:* print the guide to PDF and look at pages 1, 2, 21 and 22.

*Fix:* in `print.css`, extend the rule for `.prose a[href^='http']::after` to those lists, and print the page's address under the title.

### 9. Smaller points

- **Lists without bullets.** Safari with VoiceOver may not announce a list that has `list-style: none`. The steps, the status list and the cards are such lists. Add `role="list"`. I couldn't test this.
- **Drafts in lists of links.** The word Draft on a card is outside the link, so a list of links doesn't show it. Drafts are only listed in development, so this matters little.
- **Progress in percent.** The bar has no `aria-valuetext`, so it may be read as "4 percent". Set it to "1 of 26 steps".
- **Reduced motion.** Smooth scrolling is turned off. The 0.2 second change of the bar isn't.

## Works well

- The skip link works. Every Tab stop shows a clear outline, in the order of the page.
- Going backwards with Shift+Tab, the bar that stays at the top never hides the focused element completely.
- "Next: step 1.2" scrolls to the step, and the next Tab reaches its tick box.
- Tick boxes and fold-outs are plain HTML and work with a keyboard.
- The "Didn't work?" links are hidden until needed with a mouse, but they show when they have the focus.
- With wider text spacing, nothing is cut off.
- Each feed link has a full name, such as "Atom feed for" and the feed's title.
- Solutions print open.

## Not checked

- Real screen readers, voice control and magnifiers. I read the accessibility tree instead.
- Firefox, Safari and real phones. The phone view was emulated.
- `pnpm build` and `pnpm test:site`. I ran axe on the site that was already being served, because the machine was busy.
- The real appearance of a published guide in lists, because none is published.
