import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, expect, it } from 'vitest';
import { deliver, refusal } from '../../scripts/lib/output-folder.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'output-'));
afterAll(() => fs.rmSync(root, { recursive: true }));
const write = (file, text = 'x') => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
};
const [source, out] = ['source', 'out'].map((name) => path.join(root, name));
beforeEach(() => {
  for (const name of ['source', 'out']) fs.rmSync(path.join(root, name), { recursive: true, force: true });
  write('source/a.qmd');
  write('source/images/old.png');
});

it('writes to a new folder, and replaces its own files later', () => {
  deliver(source, out);
  fs.rmSync(path.join(source, 'images/old.png'));
  write('source/images/new.png');
  deliver(source, out);
  expect(fs.readdirSync(path.join(out, 'images'))).toEqual(['new.png']);
});

it('leaves a folder alone that it didn’t make', () => {
  write('out/index.qmd', 'a course');
  expect(refusal(out)).toContain("we didn't make it");
  expect(() => deliver(source, out)).toThrow();
  expect(fs.readdirSync(out)).toEqual(['index.qmd']);
});

it('leaves its own folder alone once somebody added a file', () => {
  deliver(source, out);
  write('out/notes/mine.txt');
  expect(() => deliver(source, out)).toThrow('notes/mine.txt');
  expect(fs.existsSync(path.join(out, 'notes/mine.txt'))).toBe(true);
});

it('stops `pnpm ottr` before it does anything', () => {
  write('out/index.qmd', 'a course');
  const env = { ...process.env, FIELD_GUIDES_ROOT: 'tests/fixtures', QUARTO: '/nowhere/quarto' };
  const { status, stderr } = spawnSync('node', ['scripts/ottr.mjs', 'sample-guide', out], { env, encoding: 'utf8' });
  expect(status).toBe(1);
  expect(stderr).toContain("we didn't make it");
  expect(fs.readFileSync(path.join(out, 'index.qmd'), 'utf8')).toBe('a course');
});
