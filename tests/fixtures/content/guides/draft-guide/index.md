---
title: "Draft fixture: a how-to with nothing finished"
tease: A made-up draft. It has a missing screenshot and no runs, so the tests can check how drafts look.
date: 2026-12-05
draft: true
guide_id: draft-guide
guide_type: how-to
topic: transcriptomics
tags: [tables]
level: Intermediate
time_estimation: 1H30M
questions: [What does a draft look like?]
objectives: [See a draft]
key_points: [Drafts are marked]
requirements:
  - type: field_guide
    guides: [sample-guide]
follow_up_training: []
edam_ontology: [topic_3170]
contributions: {}
maintainers: []
---

## 1. Do one thing

1. <a id="s1.1"></a>Click the disk icon (**Save**).

   > **Expected result:** A green message says the page was saved.

   ![The disk icon at the top right of the page editor](images/s1.1-save.png)

## 2. Survive awkward Markdown

Prices such as $5 and $6, an account like @galaxyproject, about ~3 minutes, 10^6^ reads and snake_case_names stay as they are. So does "a quotation" -- with dashes... and *emphasis*, ~~deletions~~ and 2 * 3 * 4.
- A list straight after a paragraph
- With `c4<0` and `{"json": true}` in code
    - And a nested item

1. <a id="s2.1"></a>Paste this into **Rules**:

   ```json
   {"rules": [{"type": "add_column_metadata", "value": "$1 < 2"}]}
   ```

   > **Expected result:** Three things appear:
   > 1. A list
   > 2. A table
   > 3. Nothing else
   >
   > | Name | Reads<br />(million) | Note |
   > |:--|--:|---|
   > | `a_1` | 1.5 | 5% of \| all |
   > | b | 20 | |

   Then look at [the numbers](https://example.org/a_b?c=1&d=2#e) again.
   > **Tip:** This box follows a paragraph with no blank line.
2. <a id="s2.7"></a>Press <kbd>Ctrl</kbd> and click **Rules** again. H<sub>2</sub>O is not involved.

   - One

     A second paragraph in the item.
   - Two

> **Question:** Is 3 less than 5?
>
> <details>
> <summary>Solution</summary>
>
> Yes:
>
> - 3 is smaller
> - see [step 2.1](#s2.1)
>
> ```text
> 3 < 5
> name	group		1
>   https://example.org/records/1234567/files/a-very-long-file-name-without-any-space_that-goes-on_and-on_and-on_and-on_and-on_until-it-is-wider-than-a-page.tsv
>
> A sentence with many words, which has to go over several lines on a phone and on paper, because nobody wants to scroll sideways to read it.
> ```
>
> </details>

## What you can and can't conclude

Nothing yet.

## Use your own data

Nothing changes. Start with [sorting the table](/guides/sample-guide/#s2.1).
