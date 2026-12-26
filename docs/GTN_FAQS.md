# GTN FAQs

The Galaxy Training Network (GTN) keeps short answers to common questions, such as how to change a datatype. A guide can link to one or embed it.

**Link by default.** Embed a FAQ only when a reader would have to leave the guide in the middle of a step to follow it. No guide embeds one yet, so `content/gtn-faqs/` doesn't exist yet.

## Commands

```sh
pnpm faqs add datasets_change_datatype datatype=xlsx   # fetch, convert and save
pnpm faqs check                                        # each copy still matches its pinned commit
pnpm faqs update                                       # move every copy to the newest GTN commit; review the diff
```

`add` writes `content/gtn-faqs/<name>.md` and prints the line that embeds it. The file holds the authors, license, source link and GTN commit. The credit is also part of the text, so readers see it wherever the FAQ appears. Don't edit these files.

The values after the name are what a GTN tutorial would pass with `{% snippet %}`. One copy of a FAQ has one set of values.

## What the converter handles

GTN FAQs are Markdown with Liquid tags. `scripts/lib/convert-faq.mjs` handles these and stops with a reason on anything else:

| In the FAQ | Becomes |
| --- | --- |
| `{% if include.x %}`, `== "..."`, `!= "..."`, `unless`, `elsif`, `else` | The branch the values choose |
| `{{ include.x }}`, with or without `default: "..."` | The value. A missing value is an error |
| `{% icon galaxy-pencil %}` before a bold or quoted label | Nothing, because the label names the control |
| `{% icon galaxy-pencil %}` elsewhere | Words, such as "pencil icon", from a short list in the converter |
| `{% link path %}`, `{{ site.baseurl }}` | A full link to the GTN |
| `{% tool [Name](id) %}` | **Name** |
| A picture | A link to the picture. A picture without alt text is an error |
| A heading | A bold line, so it stays out of the guide's contents |

At GTN commit `862a5e7`, 126 of 177 FAQs convert without any values given. The other 51 use tags, HTML or icons that aren't covered. To support one more, add the smallest rule that works and a test for it.

## License

We checked this on 26 December 2026, at GTN commit `862a5e7b50e655665e24f43b9245bdecef9192a2`. FAQ text is CC BY 4.0, which allows copying with credit.

- The footer of a [published FAQ page](https://training.galaxyproject.org/training-material/faqs/galaxy/datasets_import_via_link.html) says: "Content licensed under Creative Commons Attribution 4.0 International License". The page also has `<link rel="license" href="https://spdx.org/licenses/CC-BY-4.0">`.
- `README.md` says: "The content of the tutorials and website are licensed under the [Creative Commons Attribution 4.0 International License]".
- `_includes/default-footer.html` shows a different license only if a page sets `license`. `bin/schema-faq.yaml` has no such field.
- One text points elsewhere. `CONTRIBUTING.md` says: `By contributing, you agree that we may redistribute your work under [this repository's license](LICENSE.md)`, and `LICENSE.md` is the MIT License. MIT also allows copying with credit, so both readings permit what we do.

Credit must name the authors, the license, the source and the fact that we changed the format. The converter writes all four.
