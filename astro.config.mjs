// @ts-check
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { toString } from 'mdast-util-to-string';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeSlug from 'rehype-slug';
import { gtnOrbitKey, gtnOrbitTargets, gtnOrbitUrl } from './src/lib/gtn-orbit.mjs';
import { listGuides, loadGuide, loadPathways, loadTopics } from './src/lib/guides.mjs';
import { orbitSlugs, orbitUrl } from './src/lib/orbit.mjs';
import { FAQ_DIR } from './src/lib/paths.mjs';
import { phoneSlugs, phoneUrl } from './src/lib/phone.mjs';
import rehypeScrollableTables from './src/markdown/rehype-scrollable-tables.mjs';
import rehypeTableColumns from './src/markdown/rehype-table-columns.mjs';
import rehypeTableNames from './src/markdown/rehype-table-names.mjs';
import remarkFieldGuide from './src/markdown/remark-field-guide.mjs';
import { describe, findProblems } from './src/lib/validate.mjs';
import { SITE, reportUrl, sitePath } from './src/site.config.mjs';

const guides = listGuides().map((slug) => loadGuide(slug, () => {}));
const published = guides.filter((guide) => guide.data && !guide.data.draft);
/** Drafts, and lists that hold only drafts. These pages have `noindex` too. */
const hidden = new Set([
  // Every page about Orbit is a draft (schemas/orbit.mjs)
  sitePath('/orbit/'),
  ...orbitSlugs().map(orbitUrl),
  ...gtnOrbitTargets().map(({ topic, name }) => gtnOrbitUrl(gtnOrbitKey(topic, name))),
  // So is every page for a phone (schemas/phone.mjs)
  ...phoneSlugs().map(phoneUrl),
  ...[...guides, ...loadPathways(() => {})].filter(({ data }) => data?.draft).map(({ url }) => url),
  ...loadTopics(() => {})
    .filter(({ slug }) => !published.some(({ data }) => data.topic === slug))
    .map(({ slug }) => sitePath(`/topics/${slug}/`)),
  ...guides
    .flatMap(({ data }) => data?.tags ?? [])
    .filter((tag) => !published.some(({ data }) => data.tags.includes(tag)))
    .map((tag) => sitePath(`/tags/${tag}/`)),
]);
const redirects = Object.fromEntries(
  guides.flatMap((guide) => (guide.data?.redirect_from ?? []).map((from) => [from, guide.url]))
);

/** Validation protects readers only if nothing can be built around it. */
const refuseInvalidGuides = {
  name: 'refuse-invalid-guides',
  hooks: {
    'astro:build:start': () => {
      const problems = findProblems().filter(({ level, draft }) => level === 'error' && !draft);
      if (problems.length) throw new Error(`Published pages have problems:\n${problems.map(describe).join('\n')}`);
    },
  },
};

export default defineConfig({
  site: SITE.url,
  base: SITE.base || '/',
  trailingSlash: 'always',
  // As on the hub: keeps the spaces between inline elements
  compressHTML: true,
  outDir: process.env.OUT_DIR ?? './dist',
  // Not in node_modules, which copies of this folder share
  cacheDir: './.cache/astro',
  redirects,
  integrations: [refuseInvalidGuides, vue(), sitemap({ filter: (page) => !hidden.has(new URL(page).pathname) })],
  // The hub's processor and rehype plugins, plus our remark plugin and better names for links and tables
  markdown: {
    // Code wraps, so it never scrolls and needs no stop for the Tab key
    shikiConfig: { transformers: [{ pre: (node) => void delete node.properties.tabindex }] },
    processor: unified({
      remarkPlugins: [[remarkFieldGuide, { faqDir: FAQ_DIR, reportUrl, sitePath, siteUrl: SITE.url }]],
      rehypePlugins: [
        rehypeSlug,
        [
          rehypeAutolinkHeadings,
          {
            // Beside the heading, not in it, so that a list of headings holds only the headings
            behavior: 'after',
            group: () => ({
              type: 'element',
              tagName: 'div',
              properties: { className: ['heading-row'] },
              children: [],
            }),
            properties: (heading) => ({ className: ['heading-anchor'], ariaLabel: `Link to ${toString(heading)}` }),
          },
        ],
        rehypeScrollableTables,
        rehypeTableColumns,
        rehypeTableNames,
      ],
    }),
  },
  vite: { plugins: [tailwindcss()] },
});
