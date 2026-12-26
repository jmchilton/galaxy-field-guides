/**
 * node tests/refresh-fixtures.mjs: after changing a fixture, makes its evidence about the new version.
 * For fixtures only. On a real guide this would claim runs and reviews that nobody did.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.FIELD_GUIDES_ROOT ??= 'tests/fixtures';
const { fingerprints, pathwayFingerprint } = await import('../src/lib/fingerprint.mjs');
const print = `import('./src/lib/guides.mjs').then((m) => console.log(m.loadGuide('sample-guide', () => {}).fingerprints.release))`;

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
    // The release covers the evidence too, so it comes last. The root is fixed when the modules load
    const env = { ...process.env, FIELD_GUIDES_ROOT: path.resolve(root) };
    const value =
      name === 'release' ? execFileSync('node', ['-e', print], { env, encoding: 'utf8' }).trim() : current[name];
    replace(file, name, value);
  }
  replace(pathway, 'release', pathwayFingerprint(path.join(root, pathway)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) refresh('tests/fixtures');
