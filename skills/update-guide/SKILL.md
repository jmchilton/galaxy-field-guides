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
- When a Galaxy fix is merged, record the first release that has it in `fixed_in`. When every reader has it, remove the advice that worked around it and set `workaround: null`.
- Keep step IDs. A new step gets a new ID. A removed ID is never used again.
- If you change a file readers download, raise its `version`, then run `pnpm deps:hash <slug>`.
- Run `pnpm steps <slug> --write` and take new screenshots for steps that look different.

## 3. Check it again

`pnpm validate <slug>` says which evidence no longer covers the page. In full:

| What changed | What to repeat |
|---|---|
| A step, a downloaded file, or a data, tool or workflow version | Literal run, then science and Galaxy reviews, then approval |
| Anything else on the page or in its records | Science and Galaxy reviews, then approval |
| Wording or a picture | Also the teaching or the accessibility review |
| A step, a setting, the data, an expected result or an objective, if the guide has a page in `orbit/<slug>/` | Also `skills/orbit-page`: change the messages and the page, and run them again |
| Only what `pnpm check:online` reported about a server or a bug | `pnpm validate` |

A second review can be short, but it must be a new one. Collect small fixes and make them together.

## 4. Record it

Add to the top of `version_history`: `minor` for small fixes, `major` when someone who did the guide before should look again. Major updates appear in the feeds. Update `provenance.yml`. A maintainer must approve the new version before it is published. Then name the commit that they read, and sign that: `pnpm fingerprint <slug> --approval --at <commit>`. Never run it for an approval that nobody gave.

If a page is broken and can't be fixed soon, say so at the top in a **Warning** box and tell the maintainer. A page that stays broken is retired: replace it with a pointer to something better, and keep its address.
