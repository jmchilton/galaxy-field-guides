# What a good guide looks like

Reviewers score each criterion **met**, **partly**, **not met** or **can't tell**, with a reason that names a step or quotes the page. There is no total score. A "not met" on a criterion marked with a star blocks publication until it is fixed or a maintainer accepts it in writing.

Scores from agents are advice. Nobody has compared them with people's scores yet.

`pnpm validate` already checks the format, step records, links, images, required sections and evidence. Don't score those again.

## Science

| | Criterion |
|---|---|
| S1* | Every conclusion follows from the output, a source or a stated assumption, and the page says which |
| S2* | Numbers, units, directions (up or down, which group is the reference) and sample labels are right. The key ones agree with a separate calculation from the raw data |
| S3* | "What you can and can't conclude" names the limits that matter for this data, not general caution. The page follows its own advice for every sample |
| S4 | The method suits the question and the data. Where a common alternative would change the answer, the page says so |
| S5 | Statistics are explained correctly in plain words: what the cutoff controls, what a P value is about. Numbers that seem to disagree are explained |
| S6 | Sources are primary, read far enough for the claim, and cited where the claim is made |

## Galaxy steps

| | Criterion |
|---|---|
| G1* | Following the words exactly gives the stated result on the stated version |
| G2* | Every label is the text on the screen, and every icon is described by its looks |
| G3 | Each expected result can be compared by eye and would look different if the step went wrong |
| G4 | The likely mistakes are the ones people make, with the real message, and the recovery works |
| G5* | Anything that fails with no message has a warning before it |
| G6 | Datasets have names a reader can tell apart, and settings left at their defaults are said to be so |

## Teaching

| | Criterion |
|---|---|
| T1 | The question is clear in the first paragraph, and each section says why it comes next |
| T2 | The reader can do what the objectives say, and each objective is practised, not only read about |
| T3 | New ideas come when they are needed, a few at a time, in words the reader knows |
| T4 | Questions make the reader use the result, not copy it. Solutions give the reason. No caption or expected result gives the answer away, and neither does the text that is visible around the closed solution |
| T5 | "Use your own data" says what to change, what is assumed and when to stop. The final task can be done with what was taught |
| T6 | The time and level are honest, and nothing needed is missing from the requirements |
| T7 | The writing follows `writing.md` |

## Accessibility

| | Criterion |
|---|---|
| A1* | Nothing depends on color, position or a picture alone. The text says it too |
| A2* | Alt text gives the information the picture is there for |
| A3 | Screenshots are cropped to what matters and readable at the width of the page |
| A4 | Links and headings make sense when read out of context |
| A5 | The page works with a keyboard, on a phone and in print. Galaxy steps that need a mouse are announced before they start |

## Reproducibility

| | Criterion |
|---|---|
| R1* | Tools, versions, data and workflows are listed in `depends.yml` and match what the page uses |
| R2 | The reader can get every file from the page, with a stable address and a license |
| R3 | Results that vary between runs or servers are described that way |
