---
name: review-accessibility
description: Review a guide for readers who use a screen reader, a keyboard, a phone, large text or paper. Use before publication and after new screenshots.
---

# Accessibility review

Follow `skills/shared/reviewing.md`. Score A1 to A5 in `skills/shared/rubric.md`.

## Run the checks

```sh
pnpm build
GUIDE=<slug> SITE_DIR=dist pnpm test:site accessibility   # axe on this guide in light, dark, mobile and print
```

The test names the page and the four modes it ran in. Copy those lines into your report. It works for drafts, and fails if the page isn't there. Fix what it finds in the site before you go on. It can't judge meaning, so do the rest by hand, in a browser.

## Check

1. **Without pictures.** Read only the text and the alt text. Can you do every step and learn what each plot shows?
2. **Without color.** Find "green", "red", "the blue line". Is there also a word, number or shape? Galaxy's green dataset also says how many lines it has.
3. **Alt text.** Does it give the information the step needs, in one or two sentences, without repeating the caption?
4. **Pictures.** Look at each one at the width of the page and on a 390 pixel wide screen. Can you read what matters?
5. **Out of context.** Read the links and headings as lists. Does each make sense?
6. **Keyboard.** Tab from top to bottom. Tick a step, open a solution, follow "Next".
7. **Paper.** Print to PDF. Are the solutions there, and is nothing cut off?

Galaxy's own barriers matter too. Compare the page with the keyboard notes in the exploratory run's `findings.md`, and try the steps yourself on the local server, which agents share (`docs/GALAXY_SERVER.md`). If a step needs a mouse, the page must say so before the reader starts, and offer another way if there is one.

Before you propose a way by keyboard, compare Galaxy's state before and after it: connections, settings, items in the history, the undo button. A key can open the right panel and break something else. In the workflow editor, Enter on **Connect output** opened the settings and removed a connection, and a review had recommended it.
