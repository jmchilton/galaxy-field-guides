import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { expect, test } from 'vitest';

const plant = (...args) =>
  execFileSync('node', ['scripts/plant.mjs', ...args], {
    env: { ...process.env, FIELD_GUIDES_ROOT: 'tests/fixtures' },
    encoding: 'utf8',
    stdio: 'pipe',
  });

test('plants mistakes in a copy and keeps the answers out of it', () => {
  expect(plant('sample-guide', 'wrong-column')).toContain('1 mistake(s) planted');
  const copy = '.cache/planted/sample-guide';
  const page = fs.readFileSync(`${copy}/content/guides/sample-guide/index.md`, 'utf8');
  expect(page).toContain('**on column**, choose `1`');
  expect(page).toContain('nothing about mangoes in general');
  expect(fs.existsSync(`${copy}/evals`)).toBe(false);
  expect(fs.readFileSync(`${copy}/content/guides/sample-guide/steps.yml`, 'utf8')).not.toContain('runs:');
  expect(fs.readFileSync('tests/fixtures/content/guides/sample-guide/index.md', 'utf8')).toContain('choose `2`');
});

test('stops on a mistake that is not listed', () => {
  expect(() => plant('sample-guide', 'nothing')).toThrow('There is no fault nothing');
});
