---
name: convert-to-ottr
description: Convert a guide to a chapter for an OTTR Quarto course and check that nothing was lost. Use when someone wants to reuse a guide in OTTR, or after a guide that has a converted copy changes.
---

# Convert to OTTR

`docs/OTTR.md` describes the command and what it changes.

1. Run `pnpm validate <slug>`, then `pnpm ottr <slug>`. It needs Quarto.
2. If it reports a loss, fix the converter (`scripts/lib/to-quarto.mjs`) and add a test. Never fix the converted copy by hand. If the guide uses Markdown that Quarto can't show, change the guide so that both work.
3. Open the rendered chapter it names and read it. The check compares words and parts, not looks. Look at boxes inside steps, tables, pictures with captions, and fold-out solutions.
4. Think about what the course needs that the guide can't know: links to other chapters, the course's own data, a graded quiz. Put these in the course's other chapters, not in the converted one.
5. Hand over the folder with the guide's version. When the guide changes, convert again.
