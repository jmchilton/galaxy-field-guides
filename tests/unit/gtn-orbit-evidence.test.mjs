import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';
import { gtnOrbitEvidence } from '../../src/lib/gtn-orbit-evidence.mjs';

const key = 'gtn/introduction/galaxy-intro-short';
const expected = ['look', 'count'];
const fingerprint = 'a'.repeat(64);
const temporary = [];
afterEach(() => temporary.splice(0).forEach((root) => fs.rmSync(root, { recursive: true })));

function records() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gtn-orbit-evidence-'));
  temporary.push(root);
  const report = vi.fn();
  const add = (name, result, transcript = true) => {
    const folder = path.join(root, 'orbit', key, 'runs', name);
    fs.mkdirSync(folder, { recursive: true });
    if (result !== undefined) fs.writeFileSync(path.join(folder, 'result.json'), JSON.stringify(result));
    if (transcript) fs.writeFileSync(path.join(folder, 'transcript.md'), 'Fixture transcript');
    return folder;
  };
  return { add, report, evidence: (current = fingerprint) => gtnOrbitEvidence(root, key, current, expected, report) };
}

const turn = (id, errors = []) => ({ id, errors });
const run = {
  guide: key,
  route: 'guided',
  date: '2026-12-29',
  orbit: '0.9.1',
  models: ['fixture-model'],
  turns: [turn('look'), turn('count')],
  learning: [{ passed: true }, { passed: false }],
  galaxy: [{ passed: true }],
  execution: {
    status: 'complete',
    expected,
    completed: expected,
    galaxy_checked: true,
    requested_stop: null,
    fingerprint,
  },
};
const partial = {
  ...run,
  turns: [turn('look')],
  galaxy: [],
  execution: {
    ...run.execution,
    status: 'partial',
    galaxy_checked: false,
    requested_stop: 'look',
    completed: ['look'],
  },
};

test('the current complete run takes precedence over newer partial or complete runs on other content', () => {
  const { add, evidence } = records();
  add('1-complete', run);
  add('2-partial', partial);
  add('3-older-content', { ...run, execution: { ...run.execution, fingerprint: 'b'.repeat(64) } });
  expect(evidence()).toMatchObject({ id: '1-complete', current: true, hasTranscript: true });
  expect(evidence('c'.repeat(64))).toMatchObject({ id: '3-older-content', current: false });
});

test('a current complete run with saved Galaxy checks takes precedence over a newer unchecked conversation', () => {
  const { add, evidence } = records();
  add('1-checked', run);
  add('2-unchecked', { ...run, galaxy: [], execution: { ...run.execution, galaxy_checked: false } });
  expect(evidence()).toMatchObject({ id: '1-checked', current: true });
});

test('a partial run records which turn completed and that no Galaxy checks ran', () => {
  const { add, evidence } = records();
  add('1-partial', partial);
  add('2-legacy', { ...run, execution: undefined });
  expect(evidence()?.execution).toMatchObject({
    status: 'partial',
    completed: ['look'],
    galaxy_checked: false,
  });
});

test('an interrupted run keeps the failed turn out of its completed messages', () => {
  const { add, evidence } = records();
  add('interrupted', {
    ...partial,
    turns: [turn('look'), turn('count', ['no answer'])],
    execution: { ...partial.execution, status: 'interrupted', requested_stop: null },
  });
  expect(evidence()?.execution).toMatchObject({ status: 'interrupted', completed: ['look'] });
});

test('a legacy run is historical and has no transcript link when the file is absent', () => {
  const { add, evidence, report } = records();
  add('legacy', { ...run, execution: undefined }, false);
  expect(evidence()).toMatchObject({ id: 'legacy', current: false, hasTranscript: false });
  expect(report).toHaveBeenCalledWith(expect.stringMatching(/transcript\.md$/), 'missing GTN Orbit transcript');
});

test('foreign, malformed, missing and mislabeled partial results are skipped with diagnostics', () => {
  const { add, evidence, report } = records();
  fs.writeFileSync(path.join(add('malformed', undefined), 'result.json'), '{');
  add('missing', undefined);
  add('foreign', { ...run, guide: 'sample-guide' });
  add('mislabeled', { ...partial, execution: { ...partial.execution, status: 'complete' } });
  expect(evidence()).toBeNull();
  expect(report).toHaveBeenCalledTimes(4);
});
