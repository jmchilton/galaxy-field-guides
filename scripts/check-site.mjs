#!/usr/bin/env node
/**
 * pnpm check:site [folder]: checks every internal link, anchor, picture and download in a built site, that all of them
 * stay inside the site's own path, and that drafts stay out of what search engines and feed readers get.
 */
import fs from 'node:fs';
import path from 'node:path';
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { SITE, sitePath } from '../src/site.config.mjs';

const root = process.argv[2] ?? 'dist';
const { origin } = new URL(SITE.url);
const parser = unified().use(rehypeParse);
const problems = [];
/** Pages by address, and the addresses in each file that isn't a page */
const pages = new Map();
const others = new Map();

const names = fs.readdirSync(root, { recursive: true }).sort();
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
/** Full addresses of this site anywhere in a text, such as a feed or JSON-LD. */
const ownAddresses = (text) =>
  [...text.matchAll(/https?:\/\/[^\s"'<>`(){}\\,;]+/g)]
    .map(([url]) => url.replace(/[.:]$/, ''))
    .filter((url) => url === origin || url.startsWith(`${origin}/`));
/** Attributes with an address. The last two load the code of a Vue component. */
const ADDRESS = ['href', 'src', 'poster', 'dataAddress', 'component-url', 'renderer-url'];

for (const name of names.filter((name) => name.endsWith('.html'))) {
  const text = read(name);
  const page = { ids: new Set(), links: ownAddresses(text), noindex: false };
  visit(parser.parse(text), 'element', ({ tagName, properties }) => {
    if (properties.id) {
      if (page.ids.has(properties.id)) problems.push(`${name}: the id "${properties.id}" is used twice`);
      page.ids.add(String(properties.id));
    }
    for (const key of ADDRESS) if (properties[key]) page.links.push(String(properties[key]));
    for (const source of [properties.srcSet ?? []].flat().join(',').split(','))
      if (source.trim()) page.links.push(source.trim().split(/\s/)[0]);
    if (tagName === 'img' && properties.alt === undefined) problems.push(`${name}: ${properties.src} has no alt text`);
    if (tagName !== 'meta') return;
    const content = String(properties.content);
    if (properties.name === 'robots') page.noindex = content.includes('noindex');
    const redirect = /^\d+;\s*url=(.*)$/i.exec(content);
    if (redirect) page.links.push(redirect[1]);
  });
  pages.set(sitePath(`/${name.replace(/index\.html$/, '')}`), page);
}
for (const name of names.filter((name) => /\.(css|xml|json|txt|md|atom|rss)$/.test(name))) {
  const text = read(name);
  const links = ownAddresses(text);
  if (name.endsWith('.css')) links.push(...[...text.matchAll(/url\(["']?([^"')]+)/g)].map((match) => match[1]));
  if (name.endsWith('.md')) links.push(...[...text.matchAll(/\]\((\/[^)\s]*)/g)].map((match) => match[1]));
  others.set(sitePath(`/${name}`), { links });
}

for (const [address, { links }] of [...pages, ...others]) {
  for (const link of new Set(links)) {
    const url = new URL(link, new URL(address, SITE.url));
    if (url.origin !== origin || !/^https?:$/.test(url.protocol) || url.href === SITE.url) continue;
    if (!url.pathname.startsWith(sitePath('/'))) {
      problems.push(`${address}: ${link} leads outside ${sitePath('/')}`);
      continue;
    }
    const target = decodeURIComponent(url.pathname);
    const anchor = decodeURIComponent(url.hash.slice(1));
    if (pages.has(target)) {
      if (anchor && !pages.get(target).ids.has(anchor)) problems.push(`${address}: ${link} has no such anchor`);
    } else if (!fs.statSync(path.join(root, target.slice(SITE.base.length)), { throwIfNoEntry: false })?.isFile()) {
      problems.push(`${address}: ${link} doesn't exist`);
    }
  }
}

const hidden = [...pages].filter(([, page]) => page.noindex).map(([address]) => address);
const drafts = hidden.filter((address) => /^\/(guides|pathways|orbit\/gtn)\/./.test(address.slice(SITE.base.length)));
for (const name of names.filter((name) =>
  /(feed\.(atom|rss|json)|catalog\.json|llms\.txt|sitemap.*\.xml)$/.test(name)
)) {
  const text = read(name);
  for (const draft of name.includes('sitemap') ? hidden : drafts)
    if (text.includes(origin + draft)) problems.push(`${name} lists ${draft}, which is hidden from search engines`);
}

for (const problem of problems) console.log(`ERROR ${problem}`);
console.log(`${pages.size} pages and ${others.size} other files checked: ${problems.length} error(s)`);
process.exitCode = problems.length ? 1 : 0;
