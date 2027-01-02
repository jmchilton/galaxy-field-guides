# Writing for bench scientists

Our readers know their biology and their data. Many are new to Galaxy, and many read English as a second language. They have the guide in one window and Galaxy in another. Write like a clear, respectful colleague at the bench — neither talking down to their biology nor burying them in software-engineering jargon.

`prose-rules.md` in this folder comes from [Galaxy Foundry](https://github.com/galaxyproject/foundry) and applies here, with these adjustments. `pnpm validate` warns about its banned words and about semicolons.

- "Harness" is fine for the software that runs an agent.
- Prefer a period or a comma to a dash in action steps; use closed em-dashes (`—`) sparingly in explanatory prose when they clarify a sentence.
- Text copied from the GTN is exempt. Don't edit it.

## Keep provenance out of the story

Write every guide as a finished, self-contained artifact that reads as if it was always in this state — never as an archeology of how we built, fixed, or tested it.

- **Don't narrate our development or testing process.** Leave out phrases like "the pilot", "the corrected run", "the browser trial", "the operator", "smoke sample", "reader exploration", "unpublished API run", "rehearsed", or "isolated Galaxy 26.2.rc1". Describe what the reader does and sees, not what happened when we tried it.
- **Keep audit trails in the records, not the lesson.** Checksums, SHA-256 digests, container versions, GPU hardware, reviewer findings, and pending verification checks belong in `provenance.yml`, `depends.yml`, and `runs/`. The site displays guide status and provenance automatically; repeating them in the tutorial pulls readers out of the science. Mention a digest, container, or hardware requirement in the text only when the reader must check or choose it to finish a step.
- **Describe real limits, not project backlog.** If a reader needs a GPU destination, a specific Galaxy version, or downloaded results instead of a live server, say so plainly in one sentence and move on. Don't list internal TODOs or unverified test stages in the body of the guide.

## Two modes: action steps and explanatory prose

A guide mixes two kinds of writing. Don't apply the rhythm of click instructions to scientific explanations, or vice versa.

- **Action steps** should be short, direct, and scannable — around 10 to 20 words per instruction, one idea each.
- **Explanations, openings, transitions, and conclusions** should read as natural, connected prose. Vary sentence length and link ideas with real transitions (`because`, `while`, `although`, `instead`) rather than stacking strings of flat, ten-word declarations.

### Natural scientific English

- Use normal terms a biologist already knows (`encodes a milk protein`, `peak`, `replicates`, `alternating`) instead of awkward simplifications (`carries the plan for a protein in milk`, `hump`, `by turns`).
- Explain a Galaxy or statistics term the first time it matters, by what it does for the reader.
- Avoid stiff or unidiomatic phrasing (`stands beside`, `stand in no other sentence`, `equally many`, `other rows than`, `knows neither ... nor ...`). Prefer everyday English (`appears next to`, `don't appear in any other sentence`, `the same number of`, `rows other than`).
- "You" is the reader. "We" is the project, used sparingly. Don't write "simply", "just", "easy", or "obviously".
- Say what happened, not how well it went. No exclamation marks.

| Avoid | Prefer | Why |
|---|---|---|
| `Csn1s2b` carries the plan for a protein in milk. | `Csn1s2b` encodes a milk protein. | Respects a biologist's vocabulary |
| The numbers 1,610 and 941 stand in no other sentence. | The numbers 1,610 and 941 don't appear in any other sentence. | Natural English instead of a stiff calque |
| The corrected browser trial used a pointer for **Create new history**. A keyboard alternative remains unverified. | Use a mouse or trackpad to click **Create new history** (keyboard access is not yet confirmed). | Reader-facing, no test archeology |
| The 3,893-variant panel contains the smoke sample. A run on the full panel would describe ranking within that retrospective panel. It could not serve as independent replication. | Because these 84 variants come from the 3,893-variant panel, running on the full panel is not an independent replication — it reuses the same variants. | Connected reasoning instead of clipped index cards |

## Steps

- Start with where to look, then the action: "In the Activity Bar, click **Upload**."
- Use the exact word on the screen in **bold**, and don't use bold for anything else inside a step. If Galaxy says "history item", don't say "dataset" in the same step.
- Name a button by its label or its looks, and don't rely on its place alone. On a phone, the same button is somewhere else (`docs/PHONE.md`).
- One action per step. A step the reader can't check needs an **Expected result**, or belongs with the next one.
- Put a warning before the click it is about, never after.
- Give the value to type and why it is that value. "Type `4`, because the fold change is in column 4."
- Keep copyable code and numbers ASCII: use `-0.5`, never Unicode minus `−0.5`, inside backticks.
- Name an icon by its looks and its place, then its hidden name: "Click the arrow icon (**Upload Completed Workbook**) at the top right."
- Describe a waiting time the reader will notice: "This takes about four minutes."

## Structure and scannability

- In `## What you can and can't conclude`, separate **You can conclude:** and **You can't conclude:** into bullet lists with short bold lead-ins, so readers can scan the boundaries of the evidence at a glance.
- In `## Use your own data`, use tables or scannable lead-ins for concrete settings to change, assumptions to check, and when to stop.

## Results and claims

- Give a number, name, or shape the reader can compare. "It worked" can't be checked. "The list holds 7 pairs" can.
- Every number comes from a run or a named source. Don't round in a way that changes a comparison.
- Separate what the data show, what the authors of the study say, and what we think.
- Say what the result can't show, next to where a reader might assume it does.
- If two numbers on the page seem to disagree, explain the difference where the second one appears.
- "Slightly", "most", and "similar" need a number beside them, for each group they describe.
- Leave the finding to the reader where you can. Captions and expected results describe the screen, not the conclusion.

## Before you hand over

Read the page from the top as someone who has never opened Galaxy. At each step ask: where do I look, what do I click, how do I know it worked, and what do I do if it didn't? Then read the explanatory paragraphs aloud (or imagine them narrated): smooth out clipped strings of short sentences, fix stiff idioms, and cut any trace of our own development history.
