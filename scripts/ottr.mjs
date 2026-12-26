#!/usr/bin/env node
/**
 * pnpm ottr <slug> [folder]: converts a guide to a chapter for an OTTR Quarto book, renders it in the real OTTR
 * template and checks that nothing was lost. Needs Quarto: on the PATH, or QUARTO=/path/to/quarto.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { inlineFaqs } from '../src/lib/guide-markdown.mjs';
import { allGuides, absolute, formatDuration, guideFiles, personName, relatedLinks } from '../src/lib/site-data.ts';
import { SITE } from '../src/site.config.mjs';
import { compareContent } from './lib/compare-content.mjs';
import { bodyToQuarto } from './lib/to-quarto.mjs';

const TEMPLATE = { repo: 'ottrproject/OTTR_Quarto', commit: '2fcb376175db522f69457d6e8262be038829275a' };
const quarto = process.env.QUARTO ?? 'quarto';

const [slug, out = `.cache/ottr/${slug}`] = process.argv.slice(2);
const guides = allGuides();
const guide = guides.find((entry) => entry.slug === slug);
if (!guide) {
  console.error(`Usage: pnpm ottr <slug> [folder]. Guides: ${guides.map((entry) => entry.slug).join(', ')}`);
  process.exit(1);
}
const { data } = guide;
const body = inlineFaqs(guide.body).trim();
const list = (items) => items.map((item) => `- ${item}`).join('\n');
const link = ({ title, href, from }) => (href ? `[${title}](${absolute(href)})` : title) + (from ? ` (${from})` : '');

const needs = [`Galaxy ${guide.depends.galaxy.minimum} or later`, ...relatedLinks(data.requirements, guides).map(link)];
const files = guideFiles(guide).map(
  (file) => `[${file.name}](resources/files/${slug}/${file.name}) (${file.size}): ${file.description}`
);
const version = data.version_history[0]?.version;
const people = (data.contributions.authorship ?? []).map(personName);
const DRAFT =
  '::: {.warning}\n**This is a draft.** Nobody has approved it, and parts may be wrong or missing.\n:::\n\n';

const chapter = `# ${data.title}

${data.draft ? DRAFT : ''}${data.tease}

## Learning Objectives

${list(data.objectives)}

This chapter takes about ${formatDuration(data.time_estimation)} and answers:

${list(data.questions)}

You need:

${list(needs)}
${files.length ? `\nFiles:\n\n${list(files)}\n` : ''}
<!-- guide starts -->

${bodyToQuarto(body, { slug, siteUrl: SITE.url })}

<!-- guide ends -->

## Key Points

${list(data.key_points)}

## About This Chapter

This is a converted copy of [${data.title}](${absolute(guide.url)})${version ? `, version ${version}` : ''}, from ${SITE.name}. ${
  people.length ? `By ${people.join(', ')}. ` : ''
}AI agents wrote it, and [the original page](${absolute(guide.url)}#about-this-guide) says how it was checked. Change the original, not this copy. License: ${data.license}.
`;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, `${slug}.qmd`), chapter);
for (const kind of ['images', 'files']) {
  const source = path.join(guide.dir, kind);
  if (fs.existsSync(source)) fs.cpSync(source, path.join(out, 'resources', kind, slug), { recursive: true });
}

// Render the chapter inside the real template, so its settings and styles apply
const template = `.cache/ottr-template-${TEMPLATE.commit.slice(0, 7)}`;
if (!fs.existsSync(template)) {
  const response = await fetch(`https://codeload.github.com/${TEMPLATE.repo}/tar.gz/${TEMPLATE.commit}`);
  if (!response.ok) throw new Error(`Downloading ${TEMPLATE.repo} returned ${response.status}`);
  fs.mkdirSync(`${template}.part`, { recursive: true });
  execFileSync('tar', ['xz', '--strip-components=1', '-C', `${template}.part`], {
    input: Buffer.from(await response.arrayBuffer()),
  });
  fs.renameSync(`${template}.part`, template);
}
const book = `.cache/ottr-book/${slug}`;
fs.rmSync(book, { recursive: true, force: true });
fs.cpSync(template, book, { recursive: true, filter: (file) => !file.startsWith(path.join(template, 'docs')) });
fs.cpSync(out, book, { recursive: true });
const settings = path.join(book, '_quarto.yml');
// The template's own chapters run R code, which says nothing about our chapter
const chapters = /( {2}chapters:\n)(?: {4,}.*\n)+/;
fs.writeFileSync(
  settings,
  fs.readFileSync(settings, 'utf8').replace(chapters, `$1    - index.qmd\n    - ${slug}.qmd\n`)
);
try {
  execFileSync(quarto, ['render', book, '--to', 'html'], { stdio: 'pipe' });
} catch (error) {
  console.error(error.code === 'ENOENT' ? 'Quarto is not installed. See docs/OTTR.md' : String(error.stderr));
  process.exit(1);
}

const html = fs.readFileSync(path.join(book, 'docs', `${slug}.html`), 'utf8');
const [, rendered] = html.split(/<!-- guide (?:starts|ends) -->/);
const problems = compareContent(body, rendered ?? '', {
  skip: (node) => (node.properties.className ?? []).includes('header-section-number'),
});
for (const file of guide.depends.files) {
  const copy = path.join(book, 'docs/resources/files', slug, path.basename(file.path));
  if (!fs.existsSync(copy)) problems.push(`the download ${file.path} is not in the rendered book`);
}
for (const problem of problems) console.log(`ERROR ${problem}`);
console.log(problems.length ? `${problems.length} problem(s)` : `ok: nothing was lost`);
console.log(`Chapter: ${out}/${slug}.qmd. Rendered: ${book}/docs/${slug}.html`);
process.exitCode = problems.length ? 1 : 0;
