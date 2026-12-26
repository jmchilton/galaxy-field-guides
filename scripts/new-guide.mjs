#!/usr/bin/env node
/** pnpm new <slug> <topic> [tutorial|how-to]: starts a draft guide from templates/guide/. */
import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';
import { stepRecords } from '../src/lib/check-guide.mjs';
import { loadTopics } from '../src/lib/guides.mjs';
import { GUIDES_DIR } from '../src/lib/paths.mjs';
import { readGuide } from '../src/markdown/guide-syntax.mjs';

const [slug, topic, type = 'tutorial'] = process.argv.slice(2);
const topics = loadTopics((file, message) => console.error(`${file}: ${message}`)).map((entry) => entry.slug);
const dir = path.join(GUIDES_DIR, slug ?? '');
const problem =
  !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '') || !['tutorial', 'how-to'].includes(type)
    ? 'Usage: pnpm new <slug> <topic> [tutorial|how-to]'
    : !topics.includes(topic)
      ? `Topics: ${topics.join(', ')}. Add new ones to content/topics.yml`
      : fs.existsSync(path.join(dir, 'index.md')) && `${dir}/index.md already exists`;
if (problem) {
  console.error(problem);
  process.exit(1);
}

const template = (file) => fs.readFileSync(path.join('templates/guide', file), 'utf8');
const values = {
  '@SLUG@': slug,
  '@TYPE@': type,
  '@TOPIC@': topic,
  '@DATE@': new Date().toISOString().slice(0, 10),
  '@TASK@\n': type === 'tutorial' ? template('your-turn.md') : '',
};
const fill = (text) => Object.entries(values).reduce((result, [name, value]) => result.replaceAll(name, value), text);

fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
for (const file of ['index.md', 'depends.yml', 'provenance.yml']) {
  if (!fs.existsSync(path.join(dir, file))) fs.writeFileSync(path.join(dir, file), fill(template(file)));
}
const page = readGuide(fill(template('index.md')).split(/^---$/m).slice(2).join('---'));
fs.writeFileSync(path.join(dir, 'steps.yml'), stringify({ guide: slug, steps: stepRecords(page) }));
console.log(`Started ${dir}. Replace every TODO, run pnpm sync:gtn, then: pnpm validate ${slug}`);
