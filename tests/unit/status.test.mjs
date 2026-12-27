import { describe, expect, test } from 'vitest';
import {
  approvedBy,
  briefStatuses,
  earlierReviews,
  failedReplay,
  literalRun,
  newestReview,
  runsForPage,
  serverStatus,
  statuses,
  tally,
} from '../../src/lib/status.mjs';
import { atLeast, isBeforeFirstRelease } from '../../src/lib/versions.mjs';

const NOW = { steps: 'steps-now', page: 'page-now', release: 'release-now' };
const URL = 'https://galaxy.example.org';
const run = (overrides = {}) => ({
  id: '2026-12-02-literal-1',
  kind: 'literal',
  date: '2026-12-02',
  result: 'pass',
  fingerprint: 'steps-now',
  galaxy: { version: '26.2.0', server: URL, patches: [] },
  summary: 'What happened.',
  departures: [],
  ...overrides,
});
const review = ({ number = 1, ...overrides } = {}) => ({
  kind: 'science',
  date: '2026-12-02',
  report: `runs/a/reviews/${overrides.date ?? '2026-12-02'}-${overrides.kind ?? 'science'}-${number}.md`,
  result: 'approved',
  fingerprint: 'page-now',
  reviewer: { model: 'm', tool: 't' },
  catch_rate: null,
  ...overrides,
});
const guide = (runs = [], reviews = []) => ({
  runs,
  fingerprints: NOW,
  depends: { galaxy: { minimum: '26.2' } },
  provenance: { reviews },
});
const labels = (runs, reviews) => statuses(guide(runs, reviews)).map((status) => status.label);
const replay = (overrides) => run({ id: '2026-12-02-replay-1', kind: 'replay', ...overrides });

describe('the lists on the page', () => {
  const old = { fingerprint: 'steps-old' };
  const [literal, replayed] = ['literal', 'replay'].map(
    (kind) => (number, overrides) => run({ id: `2026-12-02-${kind}-${number}`, kind, ...overrides })
  );
  const ids = (runs) => runs.map(({ id }) => id.slice(11));

  test('show what says something about the current steps, and keep the rest, failures first', () => {
    const runs = [
      run({ id: '2026-12-02-explore-1', kind: 'exploratory', fingerprint: null }),
      replayed(1, old),
      replayed(2, { ...old, result: 'fail' }),
      replayed(3, { result: 'fail' }),
      replayed(9),
      replayed(10),
      literal(1, { ...old, result: 'pass-with-departures' }),
      literal(2, { result: 'pass-with-departures' }),
      literal(3),
    ];
    const { now, others } = runsForPage(guide(runs));
    expect(ids(now)).toEqual(['literal-3', 'literal-2', 'replay-10', 'replay-3']);
    expect(ids(others)).toEqual(['replay-2', 'literal-1', 'replay-9', 'replay-1', 'explore-1']);
    expect(now.length + others.length).toBe(runs.length);
  });

  test("a run with unreleased fixes doesn't push out one that readers can repeat", () => {
    const patched = replayed(2, { galaxy: { version: '26.2.0', server: URL, patches: ['x'] } });
    expect(ids(runsForPage(guide([replayed(1), patched])).now)).toEqual(['replay-2', 'replay-1']);
  });

  test('count what is folded away', () => {
    const word = (item) => item;
    expect(tally('other run', ['failed', 'passed', 'passed'], word)).toBe('3 other runs: 1 failed, 2 passed');
    expect(tally('other run', ['passed', 'passed'], word)).toBe('2 other runs, all passed');
    expect(tally('other run', ['failed'], word)).toBe('1 other run, failed');
  });

  test('keep each review that a later one replaced', () => {
    const first = review({ number: 1 });
    const refused = review({ number: 2, result: 'changes-requested' });
    const newest = review({ number: 3 });
    const teaching = review({ kind: 'teaching', result: 'changes-requested' });
    expect(earlierReviews(guide([], [first, refused, newest, teaching]))).toEqual([refused, first]);
  });
});

describe('runs', () => {
  test('a clean literal run counts, and a release candidate is named exactly', () => {
    expect(labels([run()])).toContain('Followed by an agent on Galaxy 26.2.0');
    const candidate = run({ galaxy: { version: '26.2.rc1', server: 'local', patches: [] } });
    expect(labels([candidate])).toContain('Followed by an agent on Galaxy 26.2.rc1');
  });

  test('a run of earlier steps stays visible and does not count', () => {
    expect(labels([run({ fingerprint: 'steps-old' })])).toContain('Only an earlier version was followed by an agent');
    expect(labels([replay({ fingerprint: 'steps-old' })]).join()).toContain('Only an earlier version was replayed');
  });

  test('the newest run wins, however the runs are listed', () => {
    const failed = run({ id: '2026-12-02-literal-10', result: 'fail' });
    const second = run({ id: '2026-12-02-literal-2' });
    for (const runs of [
      [second, failed],
      [failed, second],
    ]) {
      expect(literalRun(guide(runs)).verdict).toBe('failed');
      expect(labels(runs)).toContain("The last agent to follow this page didn't finish, on Galaxy 26.2.0");
    }
  });

  test('a failed replay replaces an older one that passed', () => {
    const failed = replay({
      id: '2026-12-20-replay-1',
      date: '2026-12-20',
      result: 'fail',
      galaxy: { version: '26.3.0', server: URL, patches: [] },
    });
    const shown = labels([replay(), failed]);
    expect(shown).toContain("A script couldn't repeat the steps on Galaxy 26.3.0");
    expect(shown.join()).not.toContain('Replayed by a script');
  });

  test('a failed replay is worth a notice, unless a reader has finished since or our computer stopped it', () => {
    const failed = replay({ id: '2026-12-20-replay-1', date: '2026-12-20', result: 'fail' });
    expect(failedReplay(guide([run(), replay(), failed]))).toBe(failed);
    expect(failedReplay(guide([failed, replay({ id: '2026-12-21-replay-1', date: '2026-12-21' })]))).toBeNull();
    expect(failedReplay(guide([failed, run({ id: '2026-12-21-literal-1', date: '2026-12-21' })]))).toBeNull();
    expect(failedReplay(guide([{ ...failed, fingerprint: 'steps-old' }]))).toBeNull();
    expect(failedReplay(guide([{ ...failed, departures: [{ class: 'environment', resolved: true }] }]))).toBeNull();
  });

  test('a replay is not a literal run', () => {
    const shown = labels([replay()]);
    expect(shown).toContain('No agent has completed this guide from the page alone yet');
    expect(shown).toContain('Replayed by a script on Galaxy 26.2.0');
  });

  test('only mistakes by the agent or its surroundings are excused, and only if explained', () => {
    const verdict = (departure) => literalRun(guide([run({ departures: [departure] })])).verdict;
    expect(verdict({ class: 'agent', resolved: true })).toBe('passed');
    expect(verdict({ class: 'agent', resolved: false })).toBe('departures');
    expect(verdict({ class: 'guide', resolved: true })).toBe('departures');
    expect(verdict({ class: 'galaxy', resolved: true })).toBe('departures');
  });

  test('an agent finished on a server only if a literal run without fixes passed there', () => {
    const server = { url: `${URL}/`, status: 'expected' };
    const patched = run({ galaxy: { version: '26.2.0', server: URL, patches: [{}] } });
    expect(serverStatus(guide([run()]), server)).toBe('passed');
    expect(serverStatus(guide([run()]), { ...server, status: 'unavailable' })).toBe('unavailable');
    expect(serverStatus(guide([run({ result: 'fail' })]), server)).toBe('failed');
    expect(serverStatus(guide([run({ result: 'fail', fingerprint: 'steps-old' })]), server)).toBe('expected');
    for (const other of [
      replay(),
      run({ kind: 'exploratory' }),
      patched,
      run({ galaxy: { ...patched.galaxy, server: 'local', patches: [] } }),
    ]) {
      expect(serverStatus(guide([other]), server)).toBe('expected');
    }
  });
});

describe('reviews', () => {
  test('the page gives the plain counts of a tested reviewer', () => {
    const rate = (caught) => labels([], [review({ catch_rate: { planted: 10, caught } })]);
    expect(labels([], [review()])).toContain('Science read by an agent');
    expect(rate(7)).toContain('Science read by an agent that caught 7 of 10 planted mistakes');
    expect(rate(0)).toContain('Science read by an agent that caught 0 of 10 planted mistakes');
  });

  test('an objection shows, also from an expert who approved before', () => {
    const expert = { kind: 'expert', reviewer: { person: 'someone' } };
    const later = { date: '2026-12-03', result: 'changes-requested' };
    const shown = labels([], [review(later), review(), review(expert), review({ ...expert, ...later })]);
    expect(shown).toContain('An agent asked for changes to the science');
    expect(shown).toContain('An expert asked for changes to the science');
    expect(shown.join()).not.toMatch(/Science read|Checked by an expert/);
  });

  test('on one day the number of the report decides, whatever the order, the result or later changes to the page', () => {
    const pick = (first, second) => {
      const both = [review({ number: 2, ...first }), review({ number: 10, ...second })];
      const [one, other] = [both, both.toReversed()].map((reviews) => newestReview(guide([], reviews), 'science'));
      expect(one).toEqual(other);
      return one.review.result;
    };
    const objection = { result: 'changes-requested' };
    const old = { fingerprint: 'page-old' };
    expect(pick(objection, {})).toBe('approved');
    expect(pick({}, objection)).toBe('changes-requested');
    expect(pick({ ...objection, ...old }, old)).toBe('approved');
    expect(pick({}, { ...objection, ...old })).toBe('changes-requested');
    // The first report of a day may have no number
    const first = { ...review(objection), report: 'runs/a/reviews/2026-12-02-science.md' };
    expect(newestReview(guide([], [first, review({ number: 2 })]), 'science').review.result).toBe('approved');
  });

  test('a review of an earlier version says so', () => {
    expect(labels([], [review({ fingerprint: 'page-old' })])).toContain(
      'Science: only an earlier version was reviewed'
    );
  });

  test('what nobody reviewed is stated, on one line at the top', () => {
    expect(labels([run()])).toContain('No expert has checked the science');
    expect(labels([run()])).toContain('Nobody has reviewed the teaching');
    expect(briefStatuses(guide([run()], [review()])).map((status) => status.label)).toEqual([
      'Followed by an agent on Galaxy 26.2.0',
      'Science read by an agent',
      'Not reviewed: Galaxy steps, teaching, accessibility, by an expert',
    ]);
  });
});

test('an approval is for one version, by a maintainer, and not older than its evidence', () => {
  const approval = { by: 'someone', date: '2026-12-03', version: '1.0', fingerprint: 'release-now' };
  const data = { maintainers: ['someone'], version_history: [{ version: '1.0' }] };
  const by = (change = {}, runs = [run()]) =>
    approvedBy({ ...guide(runs), data, provenance: { reviews: [review()], approval: { ...approval, ...change } } });
  expect(by()).toBe('someone');
  expect(by({ fingerprint: 'release-old' })).toBeNull();
  expect(by({ version: '0.9' })).toBeNull();
  expect(by({ by: 'other' })).toBeNull();
  expect(by({}, [run({ date: '2026-12-04', id: '2026-12-04-literal-1' })])).toBeNull();
  expect(approvedBy({ ...guide(), data, provenance: { reviews: [], approval: null } })).toBeNull();
});

test('compares Galaxy versions', () => {
  expect(atLeast('26.2.rc1', '26.2')).toBe(true);
  expect(atLeast('26.10', '26.2')).toBe(true);
  expect(atLeast('27.0', '26.2')).toBe(true);
  expect(atLeast('26.1.3.dev0', '26.2')).toBe(false);
  expect(atLeast('26.2', '26.2.1')).toBe(false);
  // Fixes on the way to 26.2.1 may not all be there yet
  expect(atLeast('26.2.1.dev0', '26.2')).toBe(true);
  expect(atLeast('26.2.1.dev0', '26.2.1')).toBe(false);
  expect(atLeast('26.2.2.dev0', '26.2.1')).toBe(true);
});

test.each(['26.3.dev0', '26.3.0.dev0'])('%s comes before a first release and never counts', (version) => {
  expect(isBeforeFirstRelease(version)).toBe(true);
  const early = run({ galaxy: { version, server: URL, patches: [] } });
  expect(literalRun(guide([early])).verdict).toBe('none');
});

test.each(['26.2.1.dev0', '26.2.0', '26.2.rc1'])('%s counts and is shown exactly', (version) => {
  expect(isBeforeFirstRelease(version)).toBe(false);
  const later = run({ galaxy: { version, server: URL, patches: [] } });
  expect(labels([later])).toContain(`Followed by an agent on Galaxy ${version}`);
});
