# Accessibility review of sample-sheet-rnaseq, fourth

Page commit 31ef993. Reviewer: claude-opus-5-6, Claude Code, as in the first three reviews.

Read: the difference to 36fbc95, which I approved, and the built page at 200% zoom of a 1280 pixel window and at 390 and 320 pixels. Not checked: Galaxy, the OTTR chapter of this text, and a real screen reader. What I say about the keyboard in Galaxy comes from my second review, where I went from step 2.1 to step 6.2 with the keyboard only.

Approved.

```text
Tested in light: /guides/sample-sheet-rnaseq/
Tested in dark: /guides/sample-sheet-rnaseq/
Tested in mobile: /guides/sample-sheet-rnaseq/
Tested in print: /guides/sample-sheet-rnaseq/
4 passed
```

## The way with the keyboard only

By the text, it is still complete.

- **Section 3:** the way in step 3.1 goes through the same controls as in my second review. "Fill in every replicate, because an empty cell stops the import" is said before the file is made, where it helps.
- **Failed downloads:** the recovery in 3.6 leads to step 3.1, where the way with the keyboard starts, and the file is still there. The one in 2.4 names its button (**Delete**).
- **Final task:** "bring it in as step 3.1 says, and wait for the same line" is enough. The line depends on the values in the file and not on the name of the sheet, so it is the same on both ways. It is also the only sign that the new sheet is chosen, because both sheets then have the name Sample Sheet for Workflow Input. In my second review I did this task without an older sheet in the history, so I haven't seen the change from the old line to the new one.
- **Hints on scrolling:** they stand beside the name of what to look for, so nobody has to go by a place.

## The list in the final task

- **Screen reader:** in the accessibility tree it is a list of five items after "Then tell your colleague:". The lines with the Copy button follow, then "Check your answer". The answers come in the order of the questions, each with a name in bold.
- **Phone and 200% zoom:** nothing is cut off, and the page doesn't scroll sideways. The five lines wrap with a sign for continued lines, and they hold all 15 tabs.
- **Keyboard:** Tab goes through the three links, the Copy button and "Check your answer", in the order of the page. Enter opens the answer.

The page has 18 steps, and every link within it leads somewhere.

## Must fix

None.

## Should fix

None.

## Next time

- **Final task, the sentence for keyboard users:** it stands at the end of a long paragraph for the mouse. As a paragraph of its own, with a link on "step 3.1", it would be found sooner.
- **Final task, "Copy all five lines":** since the list came in, the lines are further down. "Copy all five lines at the end of this task" would tell readers who can't see the whole box where they are.

## Rubric

A1 to A5 met.
