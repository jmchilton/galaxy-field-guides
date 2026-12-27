# Accessibility review of notebook-to-workflow, sixth

Page commit 6d61029. Reviewer: claude-opus-5-6, Claude Code, as in the first five reviews.

Read: the difference to 251a3e3, which I approved, and the built page at 200% zoom of a 1280 pixel window and at 390 pixels. Not checked: Galaxy, so I didn't try the two recoveries. I didn't convert the OTTR chapter again. GitHub's run of af80264 did.

Approved.

```text
Tested in light: /guides/notebook-to-workflow/
Tested in dark: /guides/notebook-to-workflow/
Tested in mobile: /guides/notebook-to-workflow/
Tested in print: /guides/notebook-to-workflow/
4 passed
```

- **Likely mistake in 1.3 and 5.1:** "red" comes with its cause in words, and 1.3 quotes the message. Both boxes have a name for screen readers. The links "step 1.1" and "step 1.2" make sense alone and lead to their steps. Nothing is cut off in either size.
- **"If you still see Paste Links/URLs, start there":** this goes by a word and not by a place, and it spares keyboard users from closing the panel by mistake.
- **Step 2.6:** the setting is named by its label and its value.
- **Step 6.1:** the reason now comes first, in a sentence of its own. That is easier to follow, above all when it is read aloud.
- **"Use your own data":** the changed row makes sense without the other rows.
- **"Before you start":** the notes on failed downloads and on a large zoom are real text in both sizes. The second one answers the wish of my fifth review.
- **Page:** 30 steps, and every link within the page leads somewhere.

## Must fix

None.

## Should fix

None.

## Next time

- **"Before you start", in the site's code:** the two notes stand under the heading "Where it works", after the servers. A heading of their own, such as "If something goes wrong in Galaxy", would let readers who move from heading to heading find them.
- **Step 1.3, recovery:** "the pencil icon" has no name here. Step 1.1 names it (**Edit**).

## Rubric

A1, A2, A4 and A5 met. A3 partly, because the names in the picture of 5.5 are small.
