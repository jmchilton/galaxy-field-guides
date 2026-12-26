#!/usr/bin/env node
/** pnpm steps <slug> [--write]: the steps.yml that the page implies. Keeps which labels are icons. */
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
const yaml = stringify({ guide: slug, steps: stepRecords(guide.page, guide.steps) }, { lineWidth: 0 });
if (process.argv.includes('--write')) {
  const file = path.join(guide.dir, 'steps.yml');
  fs.writeFileSync(file, yaml);
  console.log(`Wrote ${guide.page.steps.length} steps to ${path.relative('.', file)}`);
} else {
  process.stdout.write(yaml);
}
