# Working with galaxy-hub

This site is separate for now and should be easy to move into [galaxy-hub](https://github.com/galaxyproject/galaxy-hub) later. A guide is a folder with an `index.md`, like a hub article, and uses only Markdown and HTML that the hub already accepts.

## Checking a guide in the hub

```sh
pnpm check:hub ../galaxy-hub                   # the sample guide
pnpm check:hub ../galaxy-hub workbook-import   # a real one
```

This copies the guide into the checkout, runs the hub's own production build, and compares the pages with the guide, as `docs/OTTR.md` describes: every word, where it stands and how it is written, step IDs, pictures, links, and every character of code boxes. It tries each guide as `.md` and as `.mdx` (`components: true`). Afterwards it removes the guide. It doesn't change the hub's code.

A full hub checkout is large. This script fetches only what the build needs, about 60 MB, and 800 MB of npm packages. The build takes about 20 seconds:

```sh
scripts/clone-hub.sh ../galaxy-hub
```

CI does this for the sample guide and for all real guides together, on every change and once a week.

Last run: 27 December 2026, hub commit `9c7e9fd`, the sample guide and all three real guides, no losses in the text, and all tabs in code boxes kept.

A passing check means that the text is whole, not that the guide can move today. Below its result, it lists what the hub would still have to do, such as copying downloads and showing the objectives.

## What a move needs

1. **Content.** Copy `content/guides/<slug>/` without its YAML files to `content/field-guides/<slug>/` in the hub. FAQs go to `content/gtn-faqs/`. Without any other change the page is complete and readable, with boxes shown as quotations and steps numbered 1, 2, 3.
2. **Records.** Copy the YAML files (`depends.yml`, `provenance.yml`, `steps.yml`) to `astro/src/data/field-guides/<slug>/`. They must not be in `content/`. The next section says why.
3. **Downloads.** The hub copies pictures, PDFs and videos next to an article but not other files, so links to `files/*.xlsx` break. `copyAssets` in `astro/src/build/preprocess.mjs` needs more file types, and the links need the same rewriting as pictures. Until then, host downloads elsewhere.
4. **Look.** Copy `src/markdown/guide-syntax.mjs`, `src/markdown/remark-field-guide.mjs` and `src/styles/guide.css`. Add the plugin to `astro/src/build/markdown-config.mjs` and import the stylesheet. We tried this on the same commit: tick boxes, step numbers, boxes and captions look as they do here.
5. **Old addresses.** The hub has no `redirect_from`. Copy those lines to its `content/redirects.yaml`.
6. **Page furniture.** The progress bar (`GuideProgress.vue`), "Before you start" and "About this guide" need a guide layout in the hub, which can read the records from `astro/src/data/`. We haven't tried that.

## Why the records aren't beside the page

The hub makes a dataset of every `.yml` and `.yaml` file in `content/`, at any depth. `processDataset` in `astro/src/build/preprocess.mjs` copies each one to `astro/src/content/datasets/` under its bare name. So the `steps.yml` of every guide goes to the same file, and so do the other two records. The hub's own names have the same problem, and its `astro/DESIGN.md` tells authors to put a prefix before each.

The hub copies 50 files at a time. Usually the last one wins and nobody notices. Sometimes two copies mix, and the build stops with an error about YAML that is correct in every guide. We saw both with the same three guides.

`astro/src/data/` is where the hub keeps data for its own pages. No collection reads it, so this needs no change in the hub. `pnpm check:hub` puts the records there. It stops before the build if a YAML file of ours is in `content/`, and names the files that would overwrite each other. After the build it checks that the hub made no dataset of ours.

The hub could also keep a guide in one folder. Then `CONTENT_IGNORE` in `preprocess.mjs` needs `'field-guides/**/*.yml'` and `'field-guides/**/*.yaml'`, as it already has for `use/`. We haven't tried that.

## What comes from the hub

`vendored.yml` lists the two files copied from the hub: the color roles and the plugin for wide tables. `pnpm vendored` checks them. The versions of Astro, Tailwind, Vue and Reka UI follow the hub's `astro/package.json`. The hub uses npm and this repository uses pnpm.
