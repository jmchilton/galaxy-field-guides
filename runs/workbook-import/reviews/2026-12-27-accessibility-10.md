# Accessibility review of workbook-import, tenth

Page commit ea7aa78. Reviewer: claude-opus-5-6, Claude Code, as in the second to ninth reviews.

Read: the difference to 0e74adf, which I approved; the built page at 200% zoom of a 1280 pixel window and at 390 and 320 pixels; the OTTR chapter in the same sizes; and the new note in "Before you start". Not checked: Galaxy, a real screen reader, and what the tables say about Galaxy.

Approved.

```text
Tested in light: /guides/workbook-import/
Tested in dark: /guides/workbook-import/
Tested in mobile: /guides/workbook-import/
Tested in print: /guides/workbook-import/
4 passed
```

## The two new tables

- **Screen reader:** each has a row of three column headers, and each table's frame has a name made of them, such as "Table: Message, Usual cause, What to do". Read row by row, the order is right: what the reader sees comes first, then the cause, then the remedy. Where a cell lists several causes, the remedies follow in the same order.
- **200% zoom:** both fit without scrolling.
- **390 and 320 pixels:** both scroll sideways in their own frame, which takes the focus, and the page itself doesn't scroll. At 320 pixels the column "What to do" of both tables starts outside the frame or at its edge, so readers have to scroll to it.
- **Messages:** they are text in quotation marks, so a reader can search the page for the words that Galaxy shows. No table uses color to say something.
- **OTTR:** `pnpm ottr` reports "ok". Both tables have their headers and rows. At 200% zoom and at 390 pixels nothing scrolls sideways. At 320 pixels the page is 41 pixels too wide, because of the older table of headers and not of the new ones.

## The rest

- **Bold sentences** start the parts of the section, and each says what it is about when read alone.
- **"The words in brackets above the columns"** and **"expect one row for each sample"** can be checked by reading.
- **Note for screen readers:** it has a heading of its own on the site, so it is found by heading. It gives the words for a running and for a failed item, and says how a finished one begins. In the chapter it follows a line of text, "If you use a screen reader:", as the other parts of "Before you start" do there.
- **Page:** every link within the page and the chapter leads somewhere.

## Must fix

None.

## Should fix

None.

## Next time

- **Table of messages on a phone, in the site's code:** the column Message is the widest and holds the least text, so the two others hold only one to three words in a line, and the table is nearly 1,000 pixels high. The cause is the rule in `rehype-scrollable-tables.mjs` that cells of up to 24 characters don't wrap: "Failed to find any URI" has 24 with its quotation marks.
- **OTTR chapter at 320 pixels:** the table "Your column holds" makes the page scroll sideways. A frame that scrolls, as on the site, would prevent it.

## Rubric

A1 to A5 met.
