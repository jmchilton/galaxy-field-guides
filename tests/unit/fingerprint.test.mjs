import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { parse } from 'yaml';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guides-'));
afterAll(() => fs.rmSync(root, { recursive: true }));
fs.cpSync('tests/fixtures', root, { recursive: true });

const fingerprint = (...args) =>
  execFileSync('node', ['scripts/fingerprint.mjs', 'sample-guide', ...args], {
    env: { ...process.env, FIELD_GUIDES_ROOT: root },
    encoding: 'utf8',
    stdio: 'pipe',
  });
const git = (...args) =>
  execFileSync('git', ['-C', root, '-c', 'user.name=Test', '-c', 'user.email=test@example.org', ...args], {
    encoding: 'utf8',
  }).trim();
const commit = (message) => {
  git('add', '.');
  git('commit', '--quiet', '--no-gpg-sign', '-m', message);
  return git('rev-parse', 'HEAD');
};
const change = (file, from, to) => {
  const target = path.join(root, file);
  const before = fs.readFileSync(target, 'utf8');
  const after = before.replace(from, to);
  if (after === before) throw new Error(`Nothing to change in ${file}`);
  fs.writeFileSync(target, after);
};
const page = 'content/guides/sample-guide/index.md';
const RUN = 'runs/sample-guide/2026-12-02-literal-2/run.yml';
const recorded = () => parse(fs.readFileSync(path.join(root, RUN), 'utf8')).fingerprint;

test('a run gets the fingerprint of the page it followed, not of the page as it is now', () => {
  git('init', '--quiet');
  commit('The page that was followed');
  const [followed] = fingerprint().split('\n');
  change(RUN, /page_commit: .*/, `page_commit: "${git('rev-parse', '--short=10', 'HEAD')}"`);
  change(RUN, /fingerprint: .*\n/, '');
  change(page, 'choose `2`', 'choose `1`');
  expect(fingerprint().split('\n')[0]).not.toBe(followed);

  fingerprint('--run', '2026-12-02-literal-2');
  expect(recorded()).toBe(followed);
});

test('evidence about another version is never moved to this one', () => {
  commit('The page has changed');
  expect(() => fingerprint('--review', 'science')).toThrow('Add a new entry instead');
  expect(() => fingerprint('--approval')).toThrow('Ask for a new approval');
});

test('a new review gets the fingerprint of the page as it is', () => {
  const file = 'content/guides/sample-guide/provenance.yml';
  change(file, / +fingerprint: page-[0-9a-f]+\n/, '');
  const current = fingerprint().split('\n')[1];
  fingerprint('--review', 'science');
  expect(parse(fs.readFileSync(path.join(root, file), 'utf8')).reviews[0].fingerprint).toBe(current);
});

test('an approval covers the literal run and the needed reviews, and nobody can swap them later', () => {
  const file = 'content/guides/sample-guide/provenance.yml';
  const release = () => fingerprint().split('\n')[2];
  change(file, /, fingerprint: release-[0-9a-f]+/, '');
  commit('The evidence, and an approval that is not signed yet');
  const approved = release();
  fingerprint('--approval');
  const { approval } = parse(fs.readFileSync(path.join(root, file), 'utf8'));
  expect(approval.fingerprint).toMatch(/^release-/);
  expect(approval.fingerprint).toBe(release());
  expect(approved).not.toBe(release()); // Without a fingerprint the record can't be read, so no evidence was covered

  // The newest literal run here is of an earlier version of the steps, and is still what the approval rests on
  change('runs/sample-guide/2026-12-02-literal-2/state.json', 'mango', 'melon');
  expect(release()).not.toBe(approval.fingerprint);
  change('runs/sample-guide/2026-12-02-literal-2/state.json', 'melon', 'mango');
  expect(release()).toBe(approval.fingerprint);
  change('runs/sample-guide/reviews/2026-12-02-science.md', /$/, '\nAdded later.');
  expect(release()).not.toBe(approval.fingerprint);
});

test('a review records the version of the skill it followed', () => {
  const file = 'content/guides/sample-guide/provenance.yml';
  change(file, / {4}skill_version: \S+\n {4}fingerprint: page-\S+\n/, ''); // The science review is the first
  fingerprint('--review', 'science');
  const { reviews } = parse(fs.readFileSync(path.join(root, file), 'utf8'));
  expect(reviews[0].skill_version).toMatch(/^[0-9a-f]{12}$/);
  expect(reviews[1].skill_version).toBeUndefined();
});

describe('signing', () => {
  const guide = 'content/guides/sample-guide';
  const file = `${guide}/provenance.yml`;
  const read = () => fs.readFileSync(path.join(root, file), 'utf8');
  const state = 'runs/sample-guide/2026-12-02-literal-2/state.json';
  // The science review is the first
  const unsign = () => change(file, / {4}fingerprint: page-\S+\n/, '');
  const review = () => parse(read()).reviews[0].fingerprint;
  const refusal = (...args) => {
    const before = read();
    try {
      fingerprint(...args);
    } catch (error) {
      expect(read(), 'nothing was written').toBe(before);
      return error.stderr;
    }
    throw new Error('It was signed');
  };
  /** The files that a refusal names. */
  const named = (message) => [...message.matchAll(/^ {2}(\S+)$/gm)].map((match) => match[1]);
  let old;

  beforeAll(() => {
    git('checkout', '--quiet', '--', '.');
    old = git('rev-parse', 'HEAD'); // Its approval isn't signed yet
  });
  // The reviewer's new entry, which nobody has committed yet
  beforeEach(() => {
    git('reset', '--quiet', '--hard', old);
    unsign();
  });

  test('stops at an edit that nobody has committed, and names the file', () => {
    change(page, 'choose `1`', 'choose `3`');
    const message = refusal('--review', 'science');
    expect(named(message)).toEqual([page]);
    expect(message).toContain('--review science --at <commit>');
    git('checkout', '--quiet', '--', file);
    expect(named(refusal('--approval'))).toEqual([page]);
  });

  test.each([
    ['a download', () => fs.appendFileSync(path.join(root, guide, 'files/fruit.tsv'), 'fig\t9\n'), 'files/fruit.tsv'],
    [
      'a picture that is gone',
      () => fs.rmSync(path.join(root, guide, 'images/s1.2-history.png')),
      'images/s1.2-history.png',
    ],
    ['a record', () => change(`${guide}/steps.yml`, /expected: One green.*/, 'expected: Something else'), 'steps.yml'],
    ['a source', () => change(file, /title: .*/, 'title: Another study'), 'provenance.yml'],
    ['a file in the middle of an edit', () => change(`${guide}/depends.yml`, /^/, 'a: [\n'), 'depends.yml'],
    ['an embedded FAQ', () => change('content/gtn-faqs/sample_faq.md', /$/, '\nMore.'), '../../gtn-faqs/sample_faq.md'],
  ])('stops at %s', (_, edit, name) => {
    edit();
    expect(named(refusal('--review', 'science'))).toEqual([path.join(guide, name)]);
  });

  test("a reviewer's own entry, comments and other guides are no reason to stop", () => {
    change(file, /^reviews:\n/m, '# A comment\nreviews:\n');
    change(file, /result: approved/, 'result: changes-requested');
    change('content/guides/draft-guide/index.md', 'Nothing yet.', 'Something.');
    fingerprint('--review', 'science');
    expect(review()).toBe(fingerprint('--at', old).split('\n')[1]);
  });

  test('--at signs the version that was read, whatever has happened since', () => {
    const [, readPage, readRelease] = fingerprint('--at', old).split('\n');
    change(page, 'choose `1`', 'choose `3`');
    commit('Somebody else changed the page');
    change(page, 'choose `3`', 'choose `4`');
    const now = fs.readFileSync(path.join(root, page), 'utf8');
    expect(fingerprint('--review', 'science', '--at', old.slice(0, 8))).toContain(`commit ${old.slice(0, 12)}`);
    expect(review()).toBe(readPage);
    fingerprint('--approval', '--at', old);
    expect(parse(read()).approval.fingerprint).toBe(readRelease);
    expect(fs.readFileSync(path.join(root, page), 'utf8')).toBe(now);
  });

  test('an approval also needs its evidence committed, a review does not', () => {
    change(state, 'mango', 'melon');
    fingerprint('--review', 'science');
    expect(named(refusal('--approval'))).toEqual([state]);
    commit('The state');
    fingerprint('--approval');
    expect(parse(read()).approval.fingerprint).toBe(fingerprint().split('\n')[2]);
  });

  test('says so if the commit is wrong or a run is signed with --at', () => {
    expect(refusal('--review', 'science', '--at', 'nothing')).toContain('There is no commit nothing');
    expect(refusal('--run', '2026-12-02-literal-2', '--at', old)).toContain('page_commit');
  });
});
