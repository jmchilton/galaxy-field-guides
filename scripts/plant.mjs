#!/usr/bin/env node
/**
 * pnpm plant <slug> [id,id...]: makes a copy of a guide with known mistakes, to test a reviewer or a literal reader.
 * The mistakes come from evals/<slug>/faults.yml. The copy goes to .cache/planted/<slug>/, without the list of mistakes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse, parseDocument } from 'yaml';
import { z } from 'astro/zod';
import { formatIssues } from '../schemas/guide.mjs';
import { GUIDES_DIR, ROOT } from '../src/lib/paths.mjs';

const text = z.string().min(1);
const schema = z
  .array(
    z.strictObject({
      id: z.string().regex(/^[a-z0-9-]+$/),
      kind: z.enum(['omission', 'wrong-value', 'wrong-label', 'swap', 'overclaim', 'inaccessible']),
      reviewer: z.enum(['science', 'galaxy', 'teaching', 'accessibility', 'literal']),
      find: text,
      replace: z.string(),
      why: text,
    })
  )
  .min(1);

const [slug, only] = process.argv.slice(2);
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const file = path.join(ROOT, 'evals', slug ?? '', 'faults.yml');
if (!slug || !fs.existsSync(file)) fail(`Usage: pnpm plant <slug> [id,id...]. Needs ${file}. See docs/EVALS.md`);
const parsed = schema.safeParse(parse(fs.readFileSync(file, 'utf8')));
if (!parsed.success) fail(formatIssues(parsed.error).join('\n'));

const wanted = only?.split(',');
const unknown = wanted?.find((id) => !parsed.data.some((fault) => fault.id === id));
if (unknown) fail(`There is no fault ${unknown} in ${file}`);
const faults = parsed.data.filter((fault) => !wanted || wanted.includes(fault.id));

let page = fs.readFileSync(path.join(GUIDES_DIR, slug, 'index.md'), 'utf8').replace(/^draft: false$/m, 'draft: true');
for (const { id, find, replace } of faults) {
  const parts = page.split(find);
  if (parts.length !== 2) fail(`${id}: the text to change appears ${parts.length - 1} times in the page, not once`);
  page = parts.join(replace);
}

const root = path.join('.cache/planted', slug);
fs.rmSync(root, { recursive: true, force: true });
const guide = path.join(root, 'content/guides', slug);
fs.cpSync(path.join(GUIDES_DIR, slug), guide, { recursive: true });
fs.writeFileSync(path.join(guide, 'index.md'), page);
// The evidence is about the page without mistakes, and an earlier review would give answers away
const provenance = path.join(guide, 'provenance.yml');
const record = parseDocument(fs.readFileSync(provenance, 'utf8'));
for (const [key, empty] of [
  ['runs', []],
  ['reviews', []],
  ['approval', null],
])
  record.set(key, record.createNode(empty));
fs.writeFileSync(provenance, record.toString({ lineWidth: 0 }));
// So would the settings of each step
const steps = path.join(guide, 'steps.yml');
const records = parseDocument(fs.readFileSync(steps, 'utf8'));
for (const step of records.get('steps').items) step.delete('runs');
fs.writeFileSync(steps, records.toString({ lineWidth: 0 }));
for (const shared of ['content/topics.yml', 'content/gtn-faqs', 'data']) {
  const source = path.join(ROOT, shared);
  if (fs.existsSync(source)) fs.cpSync(source, path.join(root, shared), { recursive: true });
}
console.log(`${faults.length} mistake(s) planted in ${guide}/index.md`);
console.log(`To build the page: FIELD_GUIDES_ROOT=${root} OUT_DIR=.cache/planted-site pnpm build`);
