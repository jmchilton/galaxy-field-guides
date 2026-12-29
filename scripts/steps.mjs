#!/usr/bin/env node
/** pnpm steps <slug> [--write]: the steps.yml that the page implies. Keeps which labels are icons, and `runs`. */
import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';
import { stepRecords } from '../src/lib/check-guide.mjs';
import { loadGuide } from '../src/lib/guides.mjs';

const slug = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
if (!slug) throw new Error('usage: pnpm steps <slug> [--write]');
const guide = loadGuide(slug, (file, message) => {
  // A missing or broken steps.yml is what this command repairs; other files aren't its concern
  if (file.endsWith('index.md')) console.error(`${file}: ${message}`);
});
if (!guide.page) process.exit(1);
const file = path.join(guide.dir, 'steps.yml');
if (!guide.steps && fs.existsSync(file) && /^ +runs:/m.test(fs.readFileSync(file, 'utf8'))) {
  console.error(`${file} can't be read, and a new one would lose what the steps run. Repair it: pnpm validate ${slug}`);
  process.exit(1);
}
const kept = new Set(guide.page.steps.map(({ id }) => id));
for (const { id, runs } of guide.steps?.steps ?? []) {
  if (runs && !kept.has(id)) console.error(`${id} isn't on the page any more. Lost: runs ${JSON.stringify(runs)}`);
}
// Quotes yes, no, on and off, which older readers of YAML take for true and false
const yaml = stringify(
  { guide: slug, steps: stepRecords(guide.page, guide.steps) },
  { lineWidth: 0, compat: 'yaml-1.1' }
);
if (process.argv.includes('--write')) {
  fs.writeFileSync(file, yaml);
  console.log(`Wrote ${guide.page.steps.length} steps to ${path.relative('.', file)}`);
} else {
  process.stdout.write(yaml);
}
