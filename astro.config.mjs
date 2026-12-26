// @ts-check
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeSlug from 'rehype-slug';
import { listGuides, loadGuide } from './src/lib/guides.mjs';
import { FAQ_DIR } from './src/lib/paths.mjs';
import rehypeScrollableTables from './src/markdown/rehype-scrollable-tables.mjs';
import remarkFieldGuide from './src/markdown/remark-field-guide.mjs';
import { SITE, reportUrl } from './src/site.config.mjs';

const guides = listGuides().map((slug) => loadGuide(slug, () => {}));
const draftUrls = guides.filter((guide) => guide.data?.draft).map((guide) => guide.url);
const redirects = Object.fromEntries(
  guides.flatMap((guide) => (guide.data?.redirect_from ?? []).map((from) => [from, guide.url]))
);

export default defineConfig({
  site: SITE.url,
  trailingSlash: 'always',
  // As on the hub: keeps the spaces between inline elements
  compressHTML: true,
  outDir: process.env.OUT_DIR ?? './dist',
  redirects,
  integrations: [vue(), sitemap({ filter: (page) => !draftUrls.includes(new URL(page).pathname) })],
  // The hub's processor and rehype plugins, plus our one remark plugin
  markdown: {
    processor: unified({
      remarkPlugins: [[remarkFieldGuide, { faqDir: FAQ_DIR, reportUrl }]],
      rehypePlugins: [
        rehypeSlug,
        [
          rehypeAutolinkHeadings,
          { behavior: 'append', properties: { class: 'heading-anchor', ariaLabel: 'Link to this section' } },
        ],
        rehypeScrollableTables,
      ],
    }),
  },
  vite: { plugins: [tailwindcss()] },
});
