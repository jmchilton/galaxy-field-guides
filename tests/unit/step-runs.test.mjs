/** Compares what steps say they run with a small made-up state, in the shape of scripts/galaxy/capture.py. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { parse } from 'yaml';
import { compareWithState, readState } from '../../src/lib/step-runs.mjs';

const hda = (id) => ({ src: 'hda', id });
const hdca = (id) => ({ src: 'hdca', id });
const COUNT = 'toolshed.g2.bx.psu.edu/repos/example/count_fruit/count_fruit';

const STATE = {
  histories: [
    {
      datasets: [
        { id: '1', name: 'apples.txt' },
        { id: '2', name: 'pears.txt' },
        { id: '3', name: 'Count on dataset 1' },
        { id: '4', name: 'Count on dataset 2' },
        { id: '5', name: 'Counts' },
      ],
      // Galaxy numbers datasets and collections separately, so an ID can appear twice
      collections: [{ id: '1', name: 'Fruit', elements: [{ dataset: '1' }, { dataset: '2' }] }],
    },
  ],
  jobs: {
    ...Object.fromEntries(
      ['1', '2'].map((file) => [
        `count${file}`,
        {
          tool: `${COUNT}/0.1.0+galaxy1`,
          state: 'ok',
          parameters: { minimum: '10', rows: { header: 'true', skip: null }, repeats: [{ by: 'kind', __index__: 0 }] },
          inputs: { input: hda(file) },
          outputs: { table: hda(`${Number(file) + 2}`), log: hda(`log${file}`) },
        },
      ])
    ),
    join: {
      tool: 'join1',
      state: 'ok',
      parameters: { note: '1.0' },
      inputs: { files1: hda('3'), files2: hda('4') },
      outputs: { out: hda('5') },
    },
    broken: { tool: 'sort1', state: 'error', parameters: {}, inputs: {}, outputs: {} },
  },
  workflows: { w: { name: 'Weigh fruit (imported from uploaded file)' } },
  invocations: {
    i: {
      workflow: 'w',
      parameters: { Unit: 'g', Note: null },
      inputs: [{ label: 'Fruit', ...hdca('1') }],
      outputs: {},
    },
  },
};

const count = {
  tool: COUNT,
  inputs: { input: 'Fruit' },
  settings: { minimum: 10, rows: { header: true }, repeats: [{ by: 'kind' }] },
};
const join = { tool: 'join1', inputs: { files: { step: 's1.1', output: 'table' } }, output: 'Counts' };
const weigh = { workflow: 'Weigh fruit', inputs: { Fruit: 'Fruit' }, settings: { Unit: 'g', Note: '' } };
const compare = (...all) =>
  compareWithState(
    all.map((runs, i) => ({ id: `s1.${i + 1}`, runs })),
    readState(STATE)
  );

test('finds nothing wrong with what was run', () => {
  expect(compare(count, join, weigh, undefined)).toEqual([]);
});

test.each([
  ['a number', { ...count, settings: { minimum: 11 } }, 'minimum was "10", not 11'],
  ['a switch', { ...count, settings: { rows: { header: false } } }, 'rows was'],
  ['a repeated part too many', { ...count, settings: { repeats: [{ by: 'kind' }, { by: 'color' }] } }, 'repeats was'],
  ['a setting that does not exist', { ...count, settings: { maximum: 3 } }, 'maximum was nothing, not 3'],
  ['a value where the box stayed empty', { ...weigh, settings: { Note: 'x' } }, 'Note was nothing, not "x"'],
  ['another file', { ...count, inputs: { input: 'Counts' } }, 'the input input was "apples.txt", not "Counts"'],
  [
    'another name for the result',
    { ...join, inputs: {}, output: 'Sums' },
    'the result was called "Counts", not "Sums"',
  ],
  ['a tool whose only job failed', { tool: 'sort1' }, 'sort1 never ran'],
  ['a workflow with a similar name', { workflow: 'Weigh' }, 'Weigh never ran'],
])('finds %s', (_, runs, problem) => {
  const [found, ...others] = compare(runs);
  expect(others).toEqual([]);
  expect(found.problem).toContain(problem);
});

test('finds a result that came from another output or another step', () => {
  const from = (input) => compare(count, { ...join, inputs: { files: input } }).map(({ problem }) => problem);
  expect(from({ step: 's1.1', output: 'log' })).toEqual(["the input files wasn't the output log of s1.1"]);
  expect(from({ step: 's1.9' })).toEqual(["the input files wasn't a result of s1.9"]);
});

test('a state without jobs shows nothing', () => {
  expect(readState({ history: 'Phage libraries', datasets: [] })).toBeNull();
});

describe('pnpm steps --write', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'step-runs-'));
  afterAll(() => fs.rmSync(root, { recursive: true }));
  fs.cpSync('tests/fixtures', root, { recursive: true });
  const guide = path.join(root, 'content/guides/sample-guide');
  const file = path.join(guide, 'steps.yml');
  const write = () =>
    execFileSync('node', ['scripts/steps.mjs', 'sample-guide', '--write'], {
      env: { ...process.env, FIELD_GUIDES_ROOT: root },
      encoding: 'utf8',
      stdio: 'pipe',
    });
  const last = () => parse(fs.readFileSync(file, 'utf8')).steps.at(-1);

  test('keeps what the steps run', () => {
    const { runs } = last();
    expect(runs.tool).toBe('sort1');
    write();
    expect(last().runs).toEqual(runs);
  });

  test("doesn't replace a file that it can't read", () => {
    const broken = fs.readFileSync(file, 'utf8').replace('tool: sort1', 'tol: sort1');
    fs.writeFileSync(file, broken);
    expect(write).toThrow('would lose what the steps run');
    expect(fs.readFileSync(file, 'utf8')).toBe(broken);
  });
});
