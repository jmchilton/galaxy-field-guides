# Working with galaxy-hub

This site is separate for now and should be easy to move into [galaxy-hub](https://github.com/galaxyproject/galaxy-hub) later. A guide is a folder with an `index.md`, like a hub article, and uses only Markdown and HTML that the hub already accepts.

## Checking a guide in the hub

```sh
pnpm check:hub ../galaxy-hub                   # the sample guide
pnpm check:hub ../galaxy-hub workbook-import   # a real one
```

This copies the guide into the checkout, runs the hub's own production build, and compares the pages with the guide: every word, step ID, picture, link, table and folding section. It tries each guide as `.md` and as `.mdx` (`components: true`). Afterwards it removes the guide. It doesn't change the hub's code.

A full hub checkout is large. This one is about 60 MB, plus 800 MB of npm packages, and builds in about 30 seconds:

```sh
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/galaxyproject/galaxy-hub
cd galaxy-hub
git sparse-checkout set --no-cone '/astro/' '!/astro/public/' '/*.md' '/.nvmrc' '/content/*.yaml' \
  '/content/projects/' '/content/people/people.yaml' '/content/usegalaxy/designations.csv'
git checkout
cd astro && npm ci
```

Last run: 26 December 2026, hub commit `9c7e9fd`, sample guide, no losses apart from the gap below.

## What a move needs

1. **Content.** Copy `content/guides/<slug>/` to a folder under the hub's `content/`. FAQs go to `content/gtn-faqs/`. Without any other change the page is complete and readable, with boxes shown as quotations and steps numbered 1, 2, 3.
2. **Downloads.** The hub copies pictures, PDFs and videos next to an article but not other files, so links to `files/*.xlsx` break. `copyAssets` in `astro/src/build/preprocess.mjs` needs more file types, and the links need the same rewriting as pictures. Until then, host downloads elsewhere.
3. **Look.** Copy `src/markdown/guide-syntax.mjs`, `src/markdown/remark-field-guide.mjs` and `src/styles/guide.css`. Add the plugin to `astro/src/build/markdown-config.mjs` and import the stylesheet. We tried this on the same commit: tick boxes, step numbers, boxes and captions look as they do here.
4. **Page furniture.** The progress bar (`GuideProgress.vue`), "Before you start" and "About this guide" need a guide layout in the hub. We haven't tried that.

## What comes from the hub

`vendored.yml` lists the two files copied from the hub: the color roles and the plugin for wide tables. `pnpm vendored` checks them. The versions of Astro, Tailwind, Vue and Reka UI follow the hub's `astro/package.json`. The hub uses npm and this repository uses pnpm.
