# Writing for bench scientists

Our readers know their biology and their data. Many are new to Galaxy, and many read English as a second language. They have the guide in one window and Galaxy in another.

`prose-rules.md` in this folder comes from [Galaxy Foundry](https://github.com/galaxyproject/foundry) and applies here, with these changes. `pnpm validate` warns about its banned words and about semicolons.

- "Harness" is fine for the software that runs an agent.
- Prefer a period or a comma to a dash.
- Text copied from the GTN is exempt. Don't edit it.

## Sentences

- Short, one idea each. Around 20 words is plenty for an instruction.
- Use the word on the screen. If Galaxy says "history item", don't say "dataset" in the same step.
- Explain a Galaxy or statistics word the first time it matters, by what it does for the reader.
- "You" is the reader. "We" is the project. Don't write "simply", "just", "easy" or "obviously".
- Say what happened, not how well it went. No exclamation marks.

## Steps

- Start with where to look, then the action: "In the Activity Bar, click **Upload**."
- Name a button by its label or its looks, and don't rely on its place alone. On a phone, the same button is somewhere else (`docs/PHONE.md`).
- One action per step. A step the reader can't check needs an **Expected result**, or belongs with the next one.
- Put a warning before the click it is about, never after.
- Give the value to type and why it is that value. "Type `4`, because the fold change is in column 4."
- Name an icon by its looks and its place, then its hidden name: "Click the arrow icon (**Upload Completed Workbook**) at the top right."
- Describe a waiting time the reader will notice: "This takes about four minutes."

## Results and claims

- Give a number, name or shape the reader can compare. "It worked" can't be checked. "The list holds 7 pairs" can.
- Every number comes from a run or a named source. Don't round in a way that changes a comparison.
- Separate what the data show, what the authors of the study say, and what we think.
- Say what the result can't show, next to where a reader might assume it does.
- If two numbers on the page seem to disagree, explain the difference where the second one appears.
- "Slightly", "most" and "similar" need a number beside them, for each group they describe.
- Leave the finding to the reader where you can. Captions and expected results describe the screen, not the conclusion.

## Before you hand over

Read the page from the top as someone who has never opened Galaxy. At each step ask: where do I look, what do I click, how do I know it worked, and what do I do if it didn't?
