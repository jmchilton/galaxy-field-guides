#!/usr/bin/env node
/**
 * pnpm fingerprint <slug>                  prints the fingerprints of the page as it is now
 * pnpm fingerprint <slug> --run <run-id>   writes the one of the steps into run.yml, from the commit in page_commit
 * pnpm fingerprint <slug> --recalculate    does that again for every run, after we changed what fingerprints cover
 * pnpm fingerprint <slug> --review <kind> --at <commit>
 *                                          writes the one of the page into the newest review of that kind
 * pnpm fingerprint <slug> --approval --at <commit>
 *                                          writes the one of the release into the approval. Only a person approves
 * pnpm fingerprint --pathway <slug>        the same for a pathway's approval, printed only
 *
 * --at names the commit that was read. Without it, the newest commit counts, and changes that aren't committed stop the
 * command. In a shared checkout they may be somebody else's, and nobody has reviewed them.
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
import { byNewestReview } from '../src/lib/status.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    run: { type: 'string' },
    recalculate: { type: 'boolean' },
    review: { type: 'string' },
    approval: { type: 'boolean' },
    pathway: { type: 'boolean' },
    at: { type: 'string' },
  },
});
const [slug] = positionals;
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!slug) fail('Usage: pnpm fingerprint <slug> [--run <run-id> | --review <kind> | --approval] [--at <commit>]');
if (values.at && (values.run || values.recalculate || values.pathway))
  fail('--at is for a review or an approval. A run names its commit in page_commit');
if (values.pathway) {
  console.log(pathwayFingerprint(path.join(PATHWAYS_DIR, slug, 'index.md')));
  process.exit();
}
const dir = path.join(GUIDES_DIR, slug);
if (!fs.existsSync(dir)) fail(`There is no guide ${slug}`);

const PROVENANCE = `content/guides/${slug}/provenance.yml`;
const temporary = [];
process.on('exit', () => temporary.forEach((folder) => fs.rmSync(folder, { recursive: true, force: true })));

/** A copy of the guide with its evidence, without the approval, which can't be read before it is signed. */
function copy(fill) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guide-'));
  temporary.push(root);
  fill(root);
  const file = path.join(root, PROVENANCE);
  if (fs.existsSync(file)) {
    const document = parseDocument(fs.readFileSync(file, 'utf8'));
    if (!document.errors.length && document.get('approval')) {
      document.set('approval', null);
      fs.writeFileSync(file, document.toString({ lineWidth: 0 }));
    }
  }
  return root;
}
const git = (...args) =>
  execFileSync('git', ['-C', ROOT, ...args], { maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] });
const PARTS = [`content/guides/${slug}`, 'content/gtn-faqs', `runs/${slug}`];

function resolve(commit) {
  try {
    return String(git('rev-parse', '--verify', '--short=12', `${commit}^{commit}`)).trim();
  } catch {
    return fail(`There is no commit ${commit}`);
  }
}

const copyOfCommit = (commit) =>
  copy((root) => {
    const parts = PARTS.filter((part) => String(git('ls-tree', '--name-only', commit, part)).trim());
    if (!parts.includes(PARTS[0])) fail(`The guide ${slug} isn't in commit ${commit}`);
    execFileSync('tar', ['-x', '-C', root], { input: git('archive', commit, ...parts) });
  });
const copyOfWorkingFiles = () =>
  copy((root) => {
    for (const part of PARTS)
      if (fs.existsSync(path.join(ROOT, part)))
        fs.cpSync(path.join(ROOT, part), path.join(root, part), { recursive: true });
  });

/** In a new process, because the folder of the content is fixed when the modules load. */
function load(root) {
  const code = `import(${JSON.stringify(path.resolve('src/lib/guides.mjs'))}).then(({ loadGuide }) => {
    const problems = [];
    const { fingerprints } = loadGuide(${JSON.stringify(slug)}, (file, message) => problems.push(file + ': ' + message));
    console.log(JSON.stringify({ problems, fingerprints }));
  })`;
  const env = { ...process.env, FIELD_GUIDES_ROOT: root };
  const { problems, fingerprints } = JSON.parse(execFileSync('node', ['-e', code], { env, encoding: 'utf8' }));
  return {
    problems: problems.map((problem) => problem.replaceAll(path.relative('.', root) + path.sep, '')),
    fingerprints,
  };
}

/** The guide as it was when somebody read or followed it, which may not be how it is now. */
function fingerprintsAt(commit) {
  const { fingerprints, problems } = load(copyOfCommit(resolve(commit)));
  return fingerprints ?? fail(`The guide can't be read at commit ${commit}:\n${problems.join('\n')}`);
}

/** Files that differ between two copies and change this fingerprint. */
function differences(committed, working, name, value) {
  const files = (root) =>
    PARTS.filter((part) => fs.existsSync(path.join(root, part))).flatMap((part) =>
      fs
        .readdirSync(path.join(root, part), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
    );
  const read = (root, file) => (fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file)) : null);
  const put = (file, content) => {
    const target = path.join(committed, file);
    if (!content) return fs.rmSync(target, { force: true });
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };
  const changed = [...new Set([...files(committed), ...files(working)])]
    .sort()
    .filter((file) => !(name === 'page' && file.startsWith('runs/')))
    .map((file) => [file, read(committed, file), read(working, file)])
    .filter(([, before, after]) => !before || !after || !before.equals(after));
  const counting = changed.filter(([file, before, after]) => {
    put(file, after);
    const counts = load(committed).fingerprints?.[name] !== value;
    put(file, before);
    return counts;
  });
  // Some count only together, such as a new run and its line in provenance.yml
  return (counting.length ? counting : changed).map(([file]) => file);
}

function write(file, find, value, replace = false) {
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  const entry = find(document);
  const old = entry.get('fingerprint');
  if (old === value) return console.log(`${path.relative('.', file)} already has ${value}`);
  if (old && !replace)
    fail(
      `It already has ${old}, so it was about another version. ${values.approval ? 'Ask for a new approval' : 'Add a new entry instead of changing this one'}`
    );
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
  const file = path.join(ROOT, PROVENANCE);
  const newest = (document) =>
    document
      .get('reviews')
      .items.filter((review) => review.get('kind') === values.review)
      .sort((a, b) => byNewestReview(a.toJSON(), b.toJSON()))[0];
  const find = (document) =>
    values.approval
      ? document.get('approval') || fail('Add the approval first: by, date and version')
      : (newest(document) ?? fail(`Add the ${values.review} review first`));
  const signed = Boolean(find(parseDocument(fs.readFileSync(file, 'utf8'))).get('fingerprint'));

  const name = values.approval ? 'release' : 'page';
  const commit = resolve(values.at ?? 'HEAD');
  const committed = copyOfCommit(commit);
  const { problems, fingerprints } = load(committed);
  // The literal run and the reviews have to be readable, because the approval covers them too
  if (!fingerprints || (values.approval && problems.length))
    fail(`The guide can't be signed at commit ${commit}:\n${problems.join('\n')}`);
  const value = fingerprints[name];
  if (!signed && !values.at) {
    const working = copyOfWorkingFiles();
    if (load(working).fingerprints?.[name] !== value) {
      const option = values.approval ? '--approval' : `--review ${values.review}`;
      fail(
        `These files have changes that aren't committed, so the page here isn't the one at ${commit}:\n` +
          differences(committed, working, name, value)
            .map((changed) => `  ${changed}\n`)
            .join('') +
          `Nothing was signed. Name the commit that you read: pnpm fingerprint ${slug} ${option} --at <commit>`
      );
    }
  }
  write(
    file,
    (document) => {
      const entry = find(document);
      // The skill as it is now is the one that was followed, so it belongs to a review that has no fingerprint yet
      const skill = [
        'log',
        '-1',
        '--format=%h',
        '--abbrev=12',
        '--',
        `skills/review-${values.review}`,
        'skills/shared',
      ];
      const version = values.approval ? '' : execFileSync('git', skill, { encoding: 'utf8' }).trim();
      if (version && !signed && values.review !== 'expert') entry.set('skill_version', version);
      return entry;
    },
    value
  );
  console.log(`That is the version at commit ${commit}${values.at ? '' : ', the newest'}`);
} else {
  // A review that has no fingerprint yet is no reason to stop
  const found = values.at ? fingerprintsAt(values.at) : loadGuide(slug, () => {}).fingerprints;
  for (const value of Object.values(found)) console.log(value);
}
