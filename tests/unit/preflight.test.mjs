import { expect, test } from 'vitest';
import { missing, nodeFits } from '../../scripts/lib/preflight.mjs';

const ENGINES = '^22.23.4 || ^24.16.0 || >=26.3.0';
const ready = {
  ...{ node: '24.16.0', engines: ENGINES, platform: 'linux', pnpm: '10', git: '2', python: '3', uv: '1', docker: '28' },
  ...{ mamba: true, quarto: '1.9', setUp: false, memory: 16, disk: 100 },
};

test.each([
  ['22.23.4', true],
  ['22.23.3', false],
  ['23.9.0', false],
  ['24.17.0', true],
  ['26.2.9', false],
  ['27.0.0', true],
])('Node %s fits: %s', (version, fits) => expect(nodeFits(version, ENGINES)).toBe(fits));

test('names each thing a clean machine lacks', () => {
  expect(missing(ready)).toEqual([]);
  const clean = missing({ ...ready, pnpm: null, uv: null, docker: null, mamba: false, quarto: null, disk: 9 });
  expect(clean.filter(({ optional }) => !optional).map(({ name }) => name)).toEqual([
    'pnpm',
    'uv',
    'Docker',
    'mamba, micromamba or conda',
    '15 GB of free disk',
  ]);
  expect(clean.at(-1)).toMatchObject({ name: 'Quarto', optional: true });
  expect(clean.every(({ why, fix }) => why && fix)).toBe(true);
});

test('asks for less once Galaxy is set up', () => {
  expect(missing({ ...ready, setUp: true, mamba: false, disk: 9 })).toEqual([]);
});
