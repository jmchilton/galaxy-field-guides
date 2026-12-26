#!/usr/bin/env node
/** pnpm validate [slug...]: checks guides against docs/CONTENT.md. Exits 1 if there are errors. */
import path from 'node:path';
import { checkGuide } from '../src/lib/check-guide.mjs';
import { listGuides, loadGuide, loadPathways, loadPeople, loadTopics } from '../src/lib/guides.mjs';

const counts = { error: 0, warning: 0, gap: 0 };
const gaps = new Map();
const print = (level, file, message, line) => {
  counts[level]++;
  const where = path.relative('.', file) + (line ? `:${line}` : '');
  if (level === 'gap') gaps.set(where, [...(gaps.get(where) ?? []), message]);
  else console.log(`${level.toUpperCase()} ${where}\n  ${message}`);
};
const error = (file, message, line) => print('error', file, message, line);

const wanted = process.argv.slice(2);
const all = listGuides();
for (const slug of wanted.filter((slug) => !all.includes(slug))) error(`content/guides/${slug}`, 'no such guide');
const slugs = wanted.length ? all.filter((slug) => wanted.includes(slug)) : all;

const context = { topics: loadTopics(error), people: loadPeople() };
const addresses = new Map();
for (const slug of slugs) {
  const guide = loadGuide(slug, error);
  checkGuide(guide, context, print);
  for (const address of [guide.url, ...(guide.data?.redirect_from ?? [])]) {
    if (addresses.has(address)) error(guide.dir, `${address} is also used by ${addresses.get(address)}`);
    addresses.set(address, slug);
  }
}
for (const pathway of loadPathways(error)) {
  for (const entry of pathway.data.pathway.flatMap((section) => section.tutorials)) {
    if ('guide' in entry && !all.includes(entry.guide)) {
      const level = pathway.data.draft ? 'warning' : 'error';
      print(level, `content/pathways/${pathway.slug}/index.md`, `there is no guide ${entry.guide}`);
    }
  }
}

for (const [where, messages] of gaps) {
  console.log(`DRAFT ${where}\n  Before publishing:`);
  for (const message of new Set(messages)) console.log(`  - ${message}`);
}
console.log(`${slugs.length} guide(s) checked: ${counts.error} error(s), ${counts.warning} warning(s)`);
process.exitCode = counts.error ? 1 : 0;
