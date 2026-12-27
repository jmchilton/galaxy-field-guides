import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, vi } from 'vitest';

test('the site refuses to build with a published guide that validation refuses', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guides-'));
  fs.cpSync('tests/fixtures', root, { recursive: true });
  const file = path.join(root, 'content/guides/sample-guide/provenance.yml');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^approval: .*$/m, 'approval: null'));
  const { status, stdout, stderr } = spawnSync('npx', ['astro', 'build'], {
    env: { ...process.env, FIELD_GUIDES_ROOT: root, OUT_DIR: path.join(root, 'site'), ASTRO_TELEMETRY_DISABLED: '1' },
    encoding: 'utf8',
  });
  expect(status).not.toBe(0);
  expect(stdout + stderr).toContain('no maintainer has approved it');
  expect(fs.existsSync(path.join(root, 'site/catalog.json'))).toBe(false);
  fs.rmSync(root, { recursive: true });
}, 120_000); // A whole build, which is slow on a busy machine

test('a half-written record stops the build with its file and the reason', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guides-'));
  fs.cpSync('tests/fixtures', root, { recursive: true });
  vi.stubEnv('FIELD_GUIDES_ROOT', root);
  const { allGuides } = await import('../../src/lib/site-data.ts');
  const file = path.join(root, 'content/guides/draft-guide/provenance.yml');
  const text = fs.readFileSync(file, 'utf8');
  const message = (reviews) => {
    fs.writeFileSync(file, text.replace(/^reviews: .*$/m, reviews));
    try {
      return allGuides() && '';
    } catch (error) {
      return error.message;
    }
  };
  const name = path.relative('.', file);
  expect(message('reviews: []')).toBe('');
  const unfinished = message('reviews: [{kind: teaching, date: 2026-12-27}]');
  expect(unfinished.startsWith(`${name}: reviews[0].`)).toBe(true);
  expect(unfinished).not.toContain('not valid YAML');
  expect(message('reviews: [{kind: teaching')).toContain(`${name}: not valid YAML: `);
  fs.rmSync(root, { recursive: true });
});
