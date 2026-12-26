#!/usr/bin/env node
/** pnpm check:site [folder]: checks every internal link, anchor and picture in a built site, and that drafts stay hidden. */
import fs from 'node:fs';
import path from 'node:path';
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { SITE } from '../src/site.config.mjs';

const root = process.argv[2] ?? 'dist';
const parser = unified().use(rehypeParse);
const problems = [];
const pages = new Map();

for (const file of fs.readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.html'))) {
  const page = { ids: new Set(), links: [], draft: false };
  visit(parser.parse(fs.readFileSync(path.join(root, file), 'utf8')), 'element', ({ tagName, properties }) => {
    if (properties.id) {
      if (page.ids.has(properties.id)) problems.push(`${file}: the id "${properties.id}" is used twice`);
      page.ids.add(String(properties.id));
    }
    for (const url of [properties.href, properties.src]) if (url) page.links.push(String(url));
    if (tagName === 'img' && properties.alt === undefined) problems.push(`${file}: ${properties.src} has no alt text`);
    if (tagName === 'meta' && properties.name === 'robots') page.draft = String(properties.content).includes('noindex');
  });
  pages.set(`/${file.replace(/index\.html$/, '')}`, page);
}

for (const [address, page] of pages) {
  for (const link of new Set(page.links)) {
    const url = new URL(link, new URL(address, SITE.url));
    if (url.origin !== SITE.url || link.startsWith(SITE.repository) || !/^https?:$/.test(url.protocol)) continue;
    const target = decodeURIComponent(url.pathname);
    const anchor = decodeURIComponent(url.hash.slice(1));
    if (pages.has(target)) {
      if (anchor && !pages.get(target).ids.has(anchor)) problems.push(`${address}: ${link} has no such anchor`);
    } else if (!fs.statSync(path.join(root, target), { throwIfNoEntry: false })?.isFile()) {
      problems.push(`${address}: ${link} doesn't exist`);
    }
  }
}

const drafts = [...pages].filter(([address, page]) => page.draft && address.startsWith('/guides/')).map(([a]) => a);
const isPublic = (name) => /(feed\.(atom|rss|json)|catalog\.json|llms\.txt|sitemap.*\.xml)$/.test(name);
for (const file of fs.readdirSync(root, { recursive: true }).filter(isPublic)) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  for (const draft of drafts) if (text.includes(draft)) problems.push(`${file} lists the draft ${draft}`);
}

for (const problem of problems) console.log(`ERROR ${problem}`);
console.log(`${pages.size} pages checked: ${problems.length} error(s)`);
process.exitCode = problems.length ? 1 : 0;
