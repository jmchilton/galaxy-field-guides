import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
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
const change = (file, from, to) => {
  const target = path.join(root, file);
  fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(from, to));
};
const page = 'content/guides/sample-guide/index.md';
const RUN = 'runs/sample-guide/2026-12-02-literal-2/run.yml';
const recorded = () => parse(fs.readFileSync(path.join(root, RUN), 'utf8')).fingerprint;

test('a run gets the fingerprint of the page it followed, not of the page as it is now', () => {
  git('init', '--quiet');
  git('add', '.');
  git('commit', '--quiet', '--no-gpg-sign', '-m', 'The page that was followed');
  const [followed] = fingerprint().split('\n');
  change(RUN, /page_commit: .*/, `page_commit: "${git('rev-parse', '--short=10', 'HEAD')}"`);
  change(RUN, /fingerprint: .*\n/, '');
  change(page, 'choose `2`', 'choose `1`');
  expect(fingerprint().split('\n')[0]).not.toBe(followed);

  fingerprint('--run', '2026-12-02-literal-2');
  expect(recorded()).toBe(followed);
});

test('evidence about another version is never moved to this one', () => {
  expect(() => fingerprint('--review', 'science')).toThrow('Add a new entry instead');
  expect(() => fingerprint('--approval')).toThrow('Add a new entry instead');
});

test('a new review gets the fingerprint of the page as it is', () => {
  const file = 'content/guides/sample-guide/provenance.yml';
  change(file, / +fingerprint: page-[0-9a-f]+\n/, '');
  const current = fingerprint().split('\n')[1];
  fingerprint('--review', 'science');
  expect(parse(fs.readFileSync(path.join(root, file), 'utf8')).reviews[0].fingerprint).toBe(current);
});
