# Converting a guide to OTTR

[OTTR](https://www.ottrproject.org/) publishes courses as Quarto books. We convert guides to chapters that work in its [Quarto template](https://github.com/ottrproject/OTTR_Quarto). The guide here stays the only source: change it and convert again, and never edit a converted copy.

```sh
pnpm ottr workbook-import                         # writes .cache/ottr/workbook-import/
pnpm ottr workbook-import ../workbook-chapter     # also copies the checked chapter to a new folder
```

The command never writes into a folder with other people's files in it, so don't name your course. The folder holds `<slug>.qmd` and `resources/`. Copy both into an OTTR course and add the chapter to `_quarto.yml`:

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
| Title, summary, draft notice, opening paragraphs | The same, in the same order |
| Objectives | "Learning Objectives". OTTR expects this heading |
| Time, level, questions, requirements, files, servers, the notes for screen readers and on trouble in Galaxy | "Before You Start" |
| Section and step numbers | The same: sections 1, 2, 3 and steps 2.1, 2.2. Quarto's own numbers are turned off for them |
| Expected result, Tip, Background | OTTR's `notice` box |
| Question, Your turn | OTTR's `reflection` box |
| Likely mistake, Warning | OTTR's `warning` box |
| Step IDs, pictures with captions and alt text | The same, in Quarto's syntax. A click enlarges a picture |
| Pictures and files | `resources/images/<slug>/` and `resources/files/<slug>/` |
| Links to other guides | Links to this site |
| What to remember, where to go next | "Key Points" and "Where to Go Next" |
| Sources, and the data with its owner and license | "Sources" |
| Who wrote it, how it was checked, citation, license, version | "About This Chapter", with the date of the conversion and the fingerprint of the page |
| Summary, tags and, once published, the date | The YAML header |
| Tables | The same, in a frame. A wide table scrolls in it, also with the arrow keys, so the page doesn't scroll sideways on a phone. Screen readers read the table's headers as the name of the frame |
| Tabs in code | The same, because the header says `preserve-tabs: true`. Without it, Pandoc writes spaces, and Galaxy can't read a pasted table |

**Left out on purpose.** The chapter links to the original page for these: the list of runs, which agent did what, the maintainers, the version history and BibTeX. Tick boxes and the "Didn't work?" links don't work in a book. One link for reporting a problem takes their place.

The chapter names no authors in its header, because agents aren't people and nobody may have agreed to be named. It turns off the template's "Edit this page" and "Report an issue" links, which lead to the course and not to the guide.

## What the check covers

The command renders the chapter with Quarto inside the real OTTR template, at a pinned commit. Then it compares the result with the guide. A difference in any of these is an error:

- **Words:** every word of the guide's text, in the same order, with the number of each step.
- **Where each word is:** in which section heading, step or list item (and its number), kind of box, fold-out, table row and cell, or header cell.
- **How it is written:** bold, italic, code, and links with their full address.
- **Code boxes:** every character, with tabs, spaces and line breaks, because readers copy them. Only a line break at the very end doesn't count.
- **Pictures:** the file, its alt text, its caption and its place in the text.
- **Step IDs:** each at its own step. Links within the page must lead somewhere.
- **Around the text:** title, draft notice, summary, objectives, questions, requirements, time, files and servers with what we say of them. Key points, follow-up tutorials, sources, data with licenses, the statement that agents wrote it, how it was checked, version, license, and the links to the original and for reports.
- **Downloads:** each file is in the rendered book.

**What it doesn't cover.** Looks, such as whether a style loads. Spaces, line breaks and paragraph breaks outside code boxes. Text that the chapter has around the guide's text and the guide doesn't. Which heading a part around the text stands under. The content of pictures and files. Whether links to other sites work. So read the chapter too.

The header's `preserve-tabs` also holds in a course that sets it to `false`, for the whole book or for HTML. We tried both, and the second render without a table of contents that OTTR's own workflow makes. Keep the line if you edit the chapter.

## What a course owner does by hand

1. Copy the chapter and `resources/` into the course, and add the chapter to `_quarto.yml`.
2. Add credits to `About.qmd`. Name the guide as the source and say that agents wrote it. Don't list agents as people.
3. Add names that a spelling check doesn't know, such as MultiQC and FastQC, to `resources/dictionary.txt`. The template's check allows no errors.
4. Turn off `render-leanpub` and `render-coursera` in `config_automation.yml`, or test them. Both are on in the template.
5. Set the course's own title, logo, footer and issue address.
6. Copy the chapter again when the guide changes.

OTTR checks addresses in pull requests and allows no errors either. `pnpm ottr` warns if this site's address is still a placeholder, because the links to the original would fail there.

## What isn't covered

- Leanpub and Coursera copies, which OTTR makes with its own tools. We haven't tried them.
- OTTR's graded quizzes. Our questions have written solutions, not choices.
- The step numbers in outputs other than HTML. There the list's own number may stand before ours, as in "1. 2.1".
- Long lines of code. They wrap on our pages, but scroll sideways in the chapter. `code-overflow: wrap` in the course's `_quarto.yml` should wrap them. We haven't tried it.
- The template's own accessibility. A reviewer found light blue links with too little contrast.
