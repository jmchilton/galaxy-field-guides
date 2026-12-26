---
name: update-guide
description: Bring a published or draft guide up to date after a Galaxy release, a tool update, a fixed bug, a reader's report or a failed check. Use for any change to an existing guide.
---

# Update a guide

Change as little as the reason needs. A correct page can be left alone, and "no change" is a good result.

## 1. Find out what changed

```sh
pnpm check:online <slug>    # servers, tools, upstream bugs and pull requests, links
pnpm validate <slug>
```

Run the replay on the new Galaxy version (`skills/replay-and-screenshots`). For a reader's report, repeat the step yourself before you change the text. The report may be about another server or version.

## 2. Change it

- Fix the steps that `affects` names in `depends.yml`, then look for the same thing elsewhere on the page.
- When a Galaxy fix is in a release that readers have, remove the advice that worked around it and set `workaround: null`.
- Keep step IDs. A new step gets a new ID. A removed ID is never used again.
- If you change a file readers download, raise its `version`, then run `pnpm deps:hash <slug>`.
- Run `pnpm steps <slug> --write` and take new screenshots for steps that look different.

## 3. Check it again

| What changed | What to repeat |
|---|---|
| Wording that doesn't change an action | Teaching review of that part |
| A step, label, setting or expected result | Literal run, Galaxy review |
| A result, number or conclusion | Science review |
| A picture | Accessibility review of that picture |
| Only `depends.yml` facts, such as a server's version | `pnpm validate` |

## 4. Record it

Add to the top of `version_history`: `minor` for small fixes, `major` when someone who did the guide before should look again. Major updates appear in the feeds. Update `provenance.yml`. A maintainer must approve the new version before it is published.

If a page is broken and can't be fixed soon, say so at the top in a **Warning** box and tell the maintainer. A page that stays broken is retired: replace it with a pointer to something better, and keep its address.
