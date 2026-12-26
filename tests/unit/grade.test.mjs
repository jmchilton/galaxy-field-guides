import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { parse } from 'yaml';

const RUN = '2026-12-02-literal-2';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-test-'));
afterAll(() => fs.rmSync(root, { recursive: true }));
beforeEach(() => fs.cpSync('tests/fixtures', root, { recursive: true }));

const grade = (...args) => {
  const env = { ...process.env, FIELD_GUIDES_ROOT: root };
  const { status, stdout, stderr } = spawnSync('node', ['scripts/grade.mjs', ...args], { env, encoding: 'utf8' });
  return { status, output: stdout + stderr };
};
const file = (name) => path.join(root, 'runs/sample-guide', RUN, name);
const recorded = () => parse(fs.readFileSync(file('run.yml'), 'utf8'));
const rewrite = (from, to) =>
  fs.writeFileSync(file('run.yml'), fs.readFileSync(file('run.yml'), 'utf8').replace(from, to));

test('grades the saved state again', () => {
  expect(grade()).toEqual({ status: 0, output: 'Graded 1 run(s) again\n' });
});

test('notices a check that somebody typed', () => {
  rewrite('all five fruits are there', 'the history exists');
  const { status, output } = grade();
  expect(status).toBe(1);
  expect(output).toContain('the checker finds something else than run.yml says');
  expect(output).toContain(`pnpm grade sample-guide ${RUN}`);
});

test('notices a state that no longer passes', () => {
  fs.writeFileSync(file('state.json'), '{"sorted": ["mango"]}');
  expect(grade().output).toContain('fails now: all five fruits are there');
  const { status, output } = grade('sample-guide', RUN);
  expect(status).toBe(1);
  expect(output).toContain('But result says that the run passed');
  expect(recorded().checks[1].passed).toBe(false);
});

test('writes what the checker found, and with which arguments', () => {
  grade('sample-guide', RUN, '--stage', 'sorting');
  expect(recorded()).toMatchObject({ graded_with: ['--stage', 'sorting'], checks: [{ passed: true }] });
  // A literal run has to be graded on everything
  expect(grade().output).toContain('also the final task');
  grade('sample-guide', RUN);
  expect(recorded().checks).toHaveLength(2);
  expect(recorded().graded_with).toBeUndefined();
});

test('refuses a checker that finds nothing', () => {
  fs.writeFileSync(path.join(root, 'evals/sample-guide/checks.py'), 'print("ok")\n');
  expect(grade().output).toContain('gave no results');
});
