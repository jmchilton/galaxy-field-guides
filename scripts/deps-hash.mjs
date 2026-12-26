#!/usr/bin/env node
/** pnpm deps:hash <slug>: updates the sha256 of each file listed in depends.yml. Keeps comments. */
import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { sha256 } from '../src/lib/fingerprint.mjs';
import { GUIDES_DIR } from '../src/lib/paths.mjs';

const slug = process.argv[2];
if (!slug) throw new Error('usage: pnpm deps:hash <slug>');
const dir = path.join(GUIDES_DIR, slug);
const file = path.join(dir, 'depends.yml');
const document = parseDocument(fs.readFileSync(file, 'utf8'));
for (const item of document.get('files')?.items ?? []) {
  const hash = sha256(path.join(dir, item.get('path')));
  if (item.get('sha256') !== hash) console.log(`${item.get('path')} ${hash}`);
  item.set('sha256', hash);
}
fs.writeFileSync(file, document.toString({ lineWidth: 0 }));
