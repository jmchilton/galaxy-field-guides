#!/usr/bin/env node
/**
 * pnpm fingerprint <slug>                  prints the fingerprints of the page as it is now
 * pnpm fingerprint <slug> --run <run-id>   writes the one of the steps into run.yml, from the commit in page_commit
 * pnpm fingerprint <slug> --review <kind>  writes the one of the page into the newest review of that kind
 * pnpm fingerprint <slug> --approval       writes the one of the release into the approval. Only a person approves
 * pnpm fingerprint --pathway <slug>        the same for a pathway's approval, printed only
 *
 * It never replaces a fingerprint. Evidence about an older version stays about that version.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parseDocument } from 'yaml';
import { fingerprints, pathwayFingerprint } from '../src/lib/fingerprint.mjs';
import { GUIDES_DIR, PATHWAYS_DIR, ROOT } from '../src/lib/paths.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    run: { type: 'string' },
    review: { type: 'string' },
    approval: { type: 'boolean' },
    pathway: { type: 'boolean' },
  },
});
const [slug] = positionals;
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!slug) fail('Usage: pnpm fingerprint <slug> [--run <run-id> | --review <kind> | --approval]');
if (values.pathway) {
  console.log(pathwayFingerprint(path.join(PATHWAYS_DIR, slug, 'index.md')));
  process.exit();
}
const dir = path.join(GUIDES_DIR, slug);
if (!fs.existsSync(dir)) fail(`There is no guide ${slug}`);

/** The guide as it was when a reader followed it, which may not be how it is now. */
function fingerprintsAt(commit) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guide-'));
  try {
    const archive = execFileSync('git', ['-C', ROOT, 'archive', commit, 'content'], { maxBuffer: 1e9 });
    execFileSync('tar', ['-x', '-C', folder], { input: archive });
    const script = path.resolve('src/lib/fingerprint.mjs');
    const code = `import(${JSON.stringify(script)}).then((m) => console.log(JSON.stringify(m.fingerprints(process.argv[1]))))`;
    // A new process, because the folder of the FAQs is fixed when the modules load
    return JSON.parse(
      execFileSync('node', ['-e', code, path.join(folder, 'content/guides', slug)], {
        env: { ...process.env, FIELD_GUIDES_ROOT: folder },
        encoding: 'utf8',
      })
    );
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
}

function write(file, find, value) {
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  const entry = find(document);
  const old = entry.get('fingerprint');
  if (old === value) return console.log(`${path.relative('.', file)} already has ${value}`);
  if (old) fail(`It already has ${old}, so it was about another version. Add a new entry instead of changing this one`);
  entry.set('fingerprint', value);
  fs.writeFileSync(file, document.toString({ lineWidth: 0, flowCollectionPadding: false }));
  console.log(`Wrote ${value} to ${path.relative('.', file)}`);
}

if (values.run) {
  const file = path.join(ROOT, 'runs', slug, values.run, 'run.yml');
  if (!fs.existsSync(file)) fail(`${file} doesn't exist`);
  const commit = parseDocument(fs.readFileSync(file, 'utf8')).get('page_commit');
  if (!commit) fail('Set page_commit in run.yml to the commit of the page that was followed');
  write(file, (document) => document.contents, fingerprintsAt(String(commit)).steps);
} else if (values.review || values.approval) {
  const { page, release } = fingerprints(dir);
  const file = path.join(dir, 'provenance.yml');
  if (values.approval) {
    write(
      file,
      (document) => document.get('approval') || fail('Add the approval first: by, date and version'),
      release
    );
  } else {
    const newest = (document) =>
      document
        .get('reviews')
        .items.filter((review) => review.get('kind') === values.review)
        .sort(
          (a, b) => String(b.get('date')).localeCompare(String(a.get('date'))) || (a.has('fingerprint') ? 1 : -1)
        )[0];
    write(file, (document) => newest(document) ?? fail(`Add the ${values.review} review first`), page);
  }
} else {
  for (const value of Object.values(fingerprints(dir))) console.log(value);
}
