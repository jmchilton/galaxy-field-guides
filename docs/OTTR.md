# Converting a guide to OTTR

[OTTR](https://www.ottrproject.org/) publishes courses as Quarto books. We convert guides to chapters that work in its [Quarto template](https://github.com/ottrproject/OTTR_Quarto). The guide here stays the only source: change it and convert again, and never edit a converted copy.

```sh
pnpm ottr workbook-import            # writes .cache/ottr/workbook-import/
pnpm ottr workbook-import ../course  # writes to another folder, which is emptied first
```

The folder holds `<slug>.qmd` and `resources/`. Copy both into an OTTR course and add the chapter to `_quarto.yml`:

```yaml
book:
  chapters:
    - index.qmd
    - workbook-import.qmd
```

You need [Quarto](https://quarto.org/docs/download/). Set `QUARTO=/path/to/quarto` if it isn't on the PATH. R isn't needed, because our chapters run no code.

## What changes

| In the guide | In the chapter |
| --- | --- |
| Title, objectives, questions, requirements, files | A title, "Learning Objectives" (OTTR expects this heading) and short lists |
| Expected result, Tip, Background | OTTR's `notice` box |
| Question, Your turn | OTTR's `reflection` box |
| Likely mistake, Warning | OTTR's `warning` box |
| Step IDs, pictures with captions and alt text | The same, in Quarto's syntax |
| Pictures and files | `resources/images/<slug>/` and `resources/files/<slug>/` |
| Links to other guides | Links to this site |
| Key points, version, license, link to the original | Two closing sections |

Tick boxes and the "Didn't work?" links aren't content, so they are left out.

## How we know nothing was lost

The command renders the chapter with Quarto inside the real OTTR template, at a pinned commit, and compares the page with the guide. Every word must be there in the same order. It also checks each step ID, picture with its alt text, link, table, list item, folding section and download. Any difference is an error.

## What isn't covered

- Leanpub and Coursera copies, which OTTR makes with its own tools. We haven't tried them.
- OTTR's graded quizzes. Our questions have written solutions, not choices.
