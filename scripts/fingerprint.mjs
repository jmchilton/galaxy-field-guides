#!/usr/bin/env node
/**
 * pnpm fingerprint <slug>                  prints the fingerprints of the page as it is now
 * pnpm fingerprint <slug> --run <run-id>   writes the one of the steps into run.yml, from the commit in page_commit
 * pnpm fingerprint <slug> --recalculate    does that again for every run, after we changed what fingerprints cover
 * pnpm fingerprint <slug> --review <kind>  writes the one of the page into the newest review of that kind
 * pnpm fingerprint <slug> --approval       writes the one of the release into the approval. Only a person approves
 * pnpm fingerprint --pathway <slug>        the same for a pathway's approval, printed only
 *
 * Otherwise it never replaces a fingerprint. Evidence about an older version stays about that version.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parseDocument } from 'yaml';
import { pathwayFingerprint } from '../src/lib/fingerprint.mjs';
import { loadGuide } from '../src/lib/guides.mjs';
import { GUIDES_DIR, PATHWAYS_DIR, ROOT } from '../src/lib/paths.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    run: { type: 'string' },
    recalculate: { type: 'boolean' },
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

// A review that has no fingerprint yet is no reason to stop
const current = (report = () => {}) => loadGuide(slug, report).fingerprints;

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

function write(file, find, value, replace = false) {
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  const entry = find(document);
  const old = entry.get('fingerprint');
  if (old === value) return console.log(`${path.relative('.', file)} already has ${value}`);
  if (old && !replace)
    fail(`It already has ${old}, so it was about another version. Add a new entry instead of changing this one`);
  if (old) {
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(old, value));
  } else {
    entry.set('fingerprint', value);
    fs.writeFileSync(file, document.toString({ lineWidth: 0, flowCollectionPadding: false }));
  }
  console.log(`Wrote ${value} to ${path.relative('.', file)}`);
}

if (values.recalculate) {
  // Safe, because the page that was followed is in Git. Reviews don't name a commit, so theirs can't be recalculated
  for (const id of fs.readdirSync(path.join(ROOT, 'runs', slug))) {
    const file = path.join(ROOT, 'runs', slug, id, 'run.yml');
    if (!fs.existsSync(file)) continue;
    const run = parseDocument(fs.readFileSync(file, 'utf8'));
    if (!run.get('page_commit')) continue;
    write(file, (document) => document.contents, fingerprintsAt(String(run.get('page_commit'))).steps, true);
  }
} else if (values.run) {
  const file = path.join(ROOT, 'runs', slug, values.run, 'run.yml');
  if (!fs.existsSync(file)) fail(`${file} doesn't exist`);
  const commit = parseDocument(fs.readFileSync(file, 'utf8')).get('page_commit');
  if (!commit) fail('Set page_commit in run.yml to the commit of the page that was followed');
  write(file, (document) => document.contents, fingerprintsAt(String(commit)).steps);
} else if (values.review || values.approval) {
  const file = path.join(dir, 'provenance.yml');
  if (values.approval) {
    const before = fs.readFileSync(file, 'utf8');
    const approval = (document) => document.get('approval') || fail('Add the approval first: by, date and version');
    if (!approval(parseDocument(before)).get('fingerprint')) write(file, approval, `release-${'0'.repeat(16)}`);
    // The literal run and the reviews have to be readable, because the approval covers them too
    const { release } = current((where, message) => {
      fs.writeFileSync(file, before);
      fail(`${where}: ${message}`);
    });
    const old = parseDocument(before).getIn(['approval', 'fingerprint']);
    if (old && old !== release) fail(`It already has ${old}, so it was about another version. Ask for a new approval`);
    write(file, approval, release, true);
  } else {
    const newest = (document) =>
      document
        .get('reviews')
        .items.filter((review) => review.get('kind') === values.review)
        .sort(
          (a, b) => String(b.get('date')).localeCompare(String(a.get('date'))) || (a.has('fingerprint') ? 1 : -1)
        )[0];
    // The skill as it is now is the one that was followed, so it belongs to a review that has no fingerprint yet
    const skill = ['log', '-1', '--format=%h', '--abbrev=12', '--', `skills/review-${values.review}`, 'skills/shared'];
    const find = (document) => {
      const review = newest(document) ?? fail(`Add the ${values.review} review first`);
      const version = execFileSync('git', skill, { encoding: 'utf8' }).trim();
      if (version && !review.get('fingerprint') && values.review !== 'expert') review.set('skill_version', version);
      return review;
    };
    write(file, find, current().page);
  }
} else {
  for (const value of Object.values(current())) console.log(value);
}
