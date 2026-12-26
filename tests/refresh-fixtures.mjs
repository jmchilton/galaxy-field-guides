/**
 * node tests/refresh-fixtures.mjs: after changing a fixture, makes its evidence about the new version.
 * For fixtures only. On a real guide this would claim runs and reviews that nobody did.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.FIELD_GUIDES_ROOT ??= 'tests/fixtures';
const { fingerprints, pathwayFingerprint } = await import('../src/lib/fingerprint.mjs');

const guide = 'content/guides/sample-guide';
const pathway = 'content/pathways/fruit-basics/index.md';

/** @param {string} root @param {string[]} [names] Which to refresh: steps, page, release */
export function refresh(root, names = ['steps', 'page', 'release']) {
  const replace = (file, name, value) => {
    const target = path.join(root, file);
    fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(new RegExp(`${name}-[0-9a-f]{16}`, 'g'), value));
  };
  const current = fingerprints(path.join(root, guide));
  for (const name of names) {
    const file = name === 'steps' ? 'runs/sample-guide/2026-12-02-literal-2/run.yml' : `${guide}/provenance.yml`;
    replace(file, name, current[name]);
  }
  replace(pathway, 'release', pathwayFingerprint(path.join(root, pathway)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) refresh('tests/fixtures');
