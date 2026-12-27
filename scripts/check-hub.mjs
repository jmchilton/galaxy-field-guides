#!/usr/bin/env node
/**
 * pnpm check:hub <galaxy-hub checkout> [slug...]: builds guides inside the real hub, unchanged, as .md and as .mdx,
 * and checks that nothing is lost. Without a slug it uses the sample guide in tests/fixtures.
 * docs/HUB.md explains how to get a small checkout. The guides are removed from the checkout afterwards.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { datasetProblems, hubYaml, placeGuide } from './lib/hub-layout.mjs';

const [hub, ...wanted] = process.argv.slice(2);
if (!hub || !fs.existsSync(path.join(hub, 'astro/package.json'))) {
  console.error('Usage: pnpm check:hub <galaxy-hub checkout> [slug...]. See docs/HUB.md');
  process.exit(1);
}
if (!wanted.length) process.env.FIELD_GUIDES_ROOT = path.resolve('tests/fixtures');
// These read FIELD_GUIDES_ROOT when they load
const { inlineFaqs } = await import('../src/lib/guide-markdown.mjs');
const { loadGuide } = await import('../src/lib/guides.mjs');
const { FAQ_DIR } = await import('../src/lib/paths.mjs');
const { compareContent } = await import('./lib/compare-content.mjs');

const guides = (wanted.length ? wanted : ['sample-guide']).map((slug) =>
  loadGuide(slug, (file, message) => {
    throw new Error(`${file}: ${message}`);
  })
);

// A folder of its own, so that removing it can't remove anything else
const SECTION = `field-guides-check-${Date.now().toString(36)}`;
const section = path.join(hub, 'content', SECTION);
fs.mkdirSync(section);
const records = path.join(hub, 'astro/src/data', SECTION);
const faqs = path.join(hub, 'content/gtn-faqs');
const hadFaqs = fs.existsSync(faqs);
const problems = [];
const needed = new Set(); // For a real move. These don't fail the check, because only the hub can solve them
try {
  for (const guide of guides) {
    for (const variant of ['md', 'mdx']) {
      const target = path.join(section, `${guide.slug}-${variant}`);
      placeGuide(guide.dir, { page: target, records: path.join(records, guide.slug) });
      if (variant === 'mdx') {
        const page = path.join(target, 'index.md');
        fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(/^---\n/, '---\ncomponents: true\n'));
      }
    }
  }
  if (fs.existsSync(FAQ_DIR) && !hadFaqs) fs.cpSync(FAQ_DIR, faqs, { recursive: true });

  const own = hubYaml(hub);
  const misplaced = datasetProblems(path.join(hub, 'content'), SECTION, own);
  if (misplaced.length) throw new Error(misplaced.join('\n'));

  const { status, stdout, stderr } = spawnSync('npm', ['run', 'build'], {
    cwd: path.join(hub, 'astro'),
    encoding: 'utf8',
    maxBuffer: 1e9,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  if (status !== 0) {
    console.error(`${stdout}\n${stderr}`.split('\n').slice(-40).join('\n'));
    throw new Error('the hub build failed');
  }

  // What the hub really did, in case it collects files differently one day
  const ownNames = new Set(own.map((file) => path.basename(file)));
  for (const name of fs.readdirSync(path.join(hub, 'astro/src/content/datasets')))
    if (!ownNames.has(name)) problems.push(`the hub made a dataset of our ${name}`);

  const dist = path.join(hub, 'astro/dist');
  for (const guide of guides) {
    for (const variant of ['md', 'mdx']) {
      const name = `${SECTION}/${guide.slug}-${variant}`;
      const html = fs.readFileSync(path.join(dist, name, 'index.html'), 'utf8');
      const found = compareContent(inlineFaqs(guide.body), html, {
        isBody: (node) => (node.properties.className ?? []).includes('prose-galaxy'),
      });
      for (const image of guide.page.images) {
        const drawn = fs.existsSync(path.join(guide.dir, image.url));
        if (drawn && !fs.existsSync(path.join(dist, 'images', name, image.url)))
          found.push(`${image.url} was not copied`);
      }
      problems.push(...found.map((problem) => `${name}: ${problem}`));
      const lost = guide.depends.files.filter((file) => !fs.existsSync(path.join(dist, name, file.path)));
      if (lost.length) needed.add(`copy ${lost.map((file) => file.path).join(', ')} beside the page`);
      const { data } = guide;
      const facts = {
        questions: data.questions[0],
        objectives: data.objectives[0],
        'key points': data.key_points[0],
        'the minimum Galaxy version': `Galaxy ${guide.depends.galaxy.minimum}`,
        servers: guide.depends.servers[0]?.url,
        license: data.license,
        'the draft notice': data.draft ? 'This is a draft' : null,
        'who checked it': 'by an agent',
      };
      const words = html.replace(/<[^>]*>/g, '');
      const hidden = Object.keys(facts).filter((what) => facts[what] && !words.includes(facts[what]));
      if (hidden.length) needed.add(`show ${hidden.join(', ')}`);
    }
  }
} finally {
  fs.rmSync(section, { recursive: true, force: true });
  fs.rmSync(records, { recursive: true, force: true });
  if (!hadFaqs) fs.rmSync(faqs, { recursive: true, force: true });
}
for (const problem of problems) console.log(`ERROR ${problem}`);
console.log(problems.length ? `${problems.length} problem(s)` : "ok: the hub renders the guide's text without a loss");
if (needed.size) {
  console.log('This is not a finished move. The hub would still have to (docs/HUB.md):');
  for (const task of needed) console.log(`- ${task}`);
}
process.exitCode = problems.length ? 1 : 0;
