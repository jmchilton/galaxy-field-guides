import { describe, expect, test } from 'vitest';
import { passingLiteralRun, statuses } from '../../src/lib/status.mjs';

const run = (overrides = {}) => ({
  kind: 'literal',
  date: '2026-12-02',
  result: 'pass',
  galaxy: { version: '26.2.0', patches: [] },
  departures: [],
  ...overrides,
});
const review = (overrides = {}) => ({
  kind: 'science',
  date: '2026-12-02',
  result: 'approved',
  reviewer: { model: 'm', tool: 't' },
  catch_rate: null,
  ...overrides,
});
const labels = (runs, reviews = []) => statuses({ runs, provenance: { reviews } }).map((status) => status.label);

describe('what a page may say about its checks', () => {
  test('a clean literal run counts', () => {
    expect(labels([run()])).toContain('Followed by an agent on Galaxy 26.2.0');
  });

  test('an open departure, a failure or unreleased fixes do not', () => {
    expect(passingLiteralRun([run({ departures: [{ resolved: false }] })])).toBeNull();
    expect(passingLiteralRun([run({ result: 'fail' })])).toBeNull();
    expect(passingLiteralRun([run({ galaxy: { version: '26.2.0', patches: [{}] } })])).toBeNull();
  });

  test('a newer failure replaces an older pass', () => {
    expect(passingLiteralRun([run(), run({ date: '2026-12-05', result: 'fail' })])).toBeNull();
  });

  test('a replay is not a literal run', () => {
    const shown = labels([run({ kind: 'replay' })]);
    expect(shown).toContain('No agent has completed this guide from the page alone yet');
    expect(shown).toContain('Replayed by a script on Galaxy 26.2.0');
  });

  test('an agent reviewer without a catch rate only "read" the page', () => {
    expect(labels([], [review()])).toContain('Science read by an agent');
    expect(labels([], [review({ catch_rate: { planted: 10, caught: 7 } })])).toContain('Science checked by an agent');
  });

  test('a review that asked for changes shows nothing', () => {
    expect(labels([], [review(), review({ date: '2026-12-03', result: 'changes-requested' })]).join()).not.toContain(
      'Science r'
    );
  });

  test('the missing expert is always stated', () => {
    expect(labels([run()], [review()])).toContain('No expert has checked the science');
  });
});
