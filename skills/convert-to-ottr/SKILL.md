---
name: convert-to-ottr
description: Convert a guide to a chapter for an OTTR Quarto course and check it against the guide. Use when someone wants to reuse a guide in OTTR, or after a guide that has a converted copy changes.
---

# Convert to OTTR

`docs/OTTR.md` describes the command and what it changes.

1. Run `pnpm validate <slug>`, then `pnpm ottr <slug>`. It needs Quarto.
2. If it reports a difference, fix the converter (`scripts/lib/to-quarto.mjs`) and add a test. Never fix the converted copy by hand. If the guide uses Markdown that Quarto can't show, change the guide so that both work.
3. Open the rendered chapter it names and read it. `docs/OTTR.md` says what the check covers. It can't judge looks. Look at the step numbers, boxes inside steps, tables, pictures with captions, and fold-out solutions.
4. Think about what the course needs that the guide can't know: links to other chapters, the course's own data, a graded quiz. Put these in the course's other chapters, not in the converted one.
5. Set `SITE_URL` to the real address of this site, or the links to the original won't work. The command warns about this.
6. Hand over the folder with the checklist in `docs/OTTR.md`. The chapter names the version it came from. When the guide changes, convert again.
