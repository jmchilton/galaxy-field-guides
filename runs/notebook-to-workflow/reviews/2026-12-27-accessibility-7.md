# Accessibility review of notebook-to-workflow, seventh

Page commit 6418f0c. Reviewer: claude-opus-5-6, Claude Code, as in the first six reviews.

Read: the difference to 353f05a, whose text is the one I approved at 6d61029; the built page and the OTTR chapter at 200% zoom of a 1280 pixel window and at 390 and 320 pixels; and the home page, `/guides/` and `/pathways/` of the preview. All came from a clean copy of 6418f0c, built with `SHOW_DRAFTS=1` and served under `/galaxy-field-guides/`. Not checked: Galaxy, a real screen reader, the public address, and what the new text says about Galaxy or the science.

Approved.

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
4 passed
```

## The two tables in "Use your own data"

- **Names:** "Table: Where things are in your files. The workflow expects, If yours is different" and "Table: What your numbers and words mean. The workflow expects, If yours is different". They differ from the first words on, so a reader can choose between them in a list of regions. The names are the same in the OTTR chapter. No two of the seven tables share a name.
- **390 and 320 pixels:** both fit without scrolling, on the page and in the chapter, and no text is cut off. They are long on a phone. At 390 pixels the first is 1,458 pixels high on the page, about one and three quarter screens.
- **Order:** what the workflow expects comes first, then what to do. The row that has to be done first is the first row and says so. Cells with two cases name each case before its remedy.

## The preview

- **Keyboard:** Tab goes from "Skip to content" through the menu, the theme button and the link in the notice to the three guides, in the order of the page. Each has a visible outline and scrolls into view. Enter on a card opens its guide.
- **200% zoom and phones:** nothing scrolls sideways at 640, 390 or 320 pixels.
- **Drafts:** the label is a word and not only a color, and "(draft)" is part of each link's name, so it is also heard in a list of links. The notice is a note with its own text before the list.
- **axe:** no findings on the three pages in light and dark, on a phone and at 200% zoom. With forced colors in the light theme it reports contrast, but by the colors that the browser replaces. In the picture the texts are readable.

## The rest

- **"Select Versions":** the icon with three cubes now has its name.
- **Links:** every link within the page and the chapter leads somewhere.
- **OTTR:** `pnpm ottr` reports "ok".

## Must fix

None.

## Should fix

None.

## Next time

- **"Use your own data", the sentences for keyboard users:** "With a keyboard, press Tab in the workflow editor until …" now stands after both tables, and "To change a setting, click the box of the tool" before them. Move it up to that paragraph, so that readers meet both ways before they need one.
- **Section 1, "a click on the question mark at the top":** by Galaxy's code the icon has the name "Support, Contact, and Community", and nobody hears "question mark" there. Add the name: "the question mark (**Support, Contact, and Community**) at the top".

## Rubric

A1, A2, A4 and A5 met. A3 partly, because the names in the picture of 5.5 are small.
