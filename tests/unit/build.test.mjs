import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';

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
