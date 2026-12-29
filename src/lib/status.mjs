/**
 * Decides what evidence counts, and what a page may say about it. The validator uses the same rules for publishing.
 * Nothing here is written by hand, so a page can't claim too much. The newest evidence always wins.
 */
import { atLeast, isBeforeFirstRelease } from './versions.mjs';

const runNumber = (run) => Number(/-(\d+)$/.exec(run.id)?.[1]);
export const passed = (run) => run.result.startsWith('pass');

/** @typedef {import('./site-data').Guide} Guide */

/** Whether a run was on a Galaxy that readers can have and that is new enough. */
export const isEligible = ({ depends }, { galaxy: { version, patches } }) =>
  !patches.length && !isBeforeFirstRelease(version) && atLeast(version, depends?.galaxy.minimum ?? '0');

/** Whether somebody did the analysis there and kept what Galaxy held. Other experiments don't count. */
export const isExplored = (guide) =>
  guide.runs.some((run) => run.kind === 'exploratory' && passed(run) && run.saved_state && isEligible(guide, run));

export const byNewestRun = (a, b) => b.date.localeCompare(a.date) || runNumber(b) - runNumber(a);

function newestRun(guide, kind) {
  return guide.runs.filter((run) => run.kind === kind && isEligible(guide, run)).sort(byNewestRun)[0];
}

/** Whether a run was about the steps as they are now. */
export const isCurrent = (guide, run) => run.fingerprint === guide.fingerprints?.steps;

/**
 * What the newest literal run shows, on any server or on the one given.
 * - passed: the page was enough
 * - departures: the reader finished, but the page or Galaxy was wrong somewhere
 * - failed: the reader didn't finish
 * - earlier: the steps have changed since
 */
export function literalRun(guide, server) {
  const same = (run) => run.galaxy.server.replace(/\/$/, '') === server.replace(/\/$/, '');
  const run = newestRun(server ? { ...guide, runs: guide.runs.filter(same) } : guide, 'literal');
  if (!run) return { run: null, verdict: 'none' };
  if (!isCurrent(guide, run)) return { run, verdict: 'earlier' };
  if (!passed(run)) return { run, verdict: 'failed' };
  const excused = run.departures.every((d) => ['agent', 'environment'].includes(d.class) && d.resolved);
  return { run, verdict: excused ? 'passed' : 'departures' };
}

/**
 * What the newest literal run of the current steps showed there. Otherwise what depends.yml says.
 * @returns {'passed' | 'failed' | 'expected' | 'unavailable' | 'unknown'}
 */
export function serverStatus(guide, server) {
  const { verdict } = literalRun(guide, server.url);
  return server.status !== 'unavailable' && ['passed', 'failed'].includes(verdict) ? verdict : server.status;
}

/** The replay of the current steps that failed after they last worked, or null. A stop by our own computer says nothing. */
export function failedReplay(guide) {
  const run = newestRun(guide, 'replay');
  if (!run || !isCurrent(guide, run) || run.result === 'pass') return null;
  if (run.departures.length && run.departures.every(({ class: cause }) => cause === 'environment')) return null;
  const literal = literalRun(guide);
  return literal.verdict === 'passed' && literal.run.date > run.date ? null : run;
}

/**
 * Splits the runs for the page. `now` says something about the current steps: the newest run of each kind, and every
 * run that failed or had departures. `others` is the rest, worst result first, so failures aren't lost in a long list.
 * @param {Guide} guide
 * @returns {{ now: Guide['runs'], others: Guide['runs'] }}
 */
export function runsForPage(guide) {
  const seen = new Set();
  const now = [];
  const others = [];
  const kinds = ['literal', 'replay', 'exploratory'];
  for (const run of [...guide.runs].sort(
    (a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || byNewestRun(a, b)
  )) {
    // A run on a Galaxy that readers can't have doesn't replace one that they can
    const kind = `${run.kind} ${isEligible(guide, run)}`;
    if (isCurrent(guide, run) && (run.result !== 'pass' || !seen.has(kind))) now.push(run);
    else others.push(run);
    if (isCurrent(guide, run)) seen.add(kind);
  }
  const results = ['fail', 'blocked', 'pass-with-departures', 'pass'];
  others.sort((a, b) => results.indexOf(a.result) - results.indexOf(b.result) || b.date.localeCompare(a.date));
  return { now, others };
}

/**
 * "20 other runs: 7 failed, 13 passed", so a closed list says what is in it.
 * @template T
 * @param {string} name
 * @param {T[]} items
 * @param {(item: T) => string} wordOf
 */
export function tally(name, items, wordOf) {
  const counts = new Map();
  for (const item of items) counts.set(wordOf(item), (counts.get(wordOf(item)) ?? 0) + 1);
  const total = `${items.length} ${name}${items.length === 1 ? '' : 's'}`;
  if (counts.size === 1) return `${total}, ${items.length > 1 ? 'all ' : ''}${[...counts.keys()][0]}`;
  return `${total}: ${[...counts].map(([word, count]) => `${count} ${word}`).join(', ')}`;
}

/** What the name of a report says: <date>-<kind>-<number>.md. The first of a day may leave out the number. */
export function reportName(report) {
  const [, date, kind, number = 1] = /\/(\d{4}-\d\d-\d\d)-([a-z]+)(?:-(\d+))?\.md$/.exec(report) ?? [];
  return date ? { date, kind, number: Number(number) } : null;
}

/** Later reviews first. On one day, the number of the report decides. */
export const byNewestReview = (a, b) =>
  b.date.localeCompare(a.date) || (reportName(b.report)?.number ?? 0) - (reportName(a.report)?.number ?? 0);

export function newestReview({ provenance, fingerprints }, kind) {
  const [review] = (provenance?.reviews ?? []).filter((r) => r.kind === kind).sort(byNewestReview);
  return review ? { review, current: review.fingerprint === fingerprints?.page } : null;
}

/**
 * Reviews that a later one of the same kind replaced, those that asked for changes first.
 * @param {Guide} guide
 * @returns {Guide['provenance']['reviews']}
 */
export function earlierReviews(guide) {
  const reviews = guide.provenance.reviews;
  return reviews
    .filter((review) => newestReview(guide, review.kind).review !== review)
    .sort((a, b) => b.result.localeCompare(a.result) || byNewestReview(a, b));
}

/** Reviews without which a guide can't be published. */
export const NEEDED_REVIEWS = ['science', 'galaxy'];

/** What an approval of a guide rests on: the newest literal run and the needed reviews. */
export const approvalEvidence = (guide) =>
  [literalRun(guide).run, ...NEEDED_REVIEWS.map((kind) => newestReview(guide, kind)?.review)].filter(Boolean);

/**
 * Why an approval doesn't count, or an empty list. Publishing, the page and pathways all ask here.
 * @param {{ maintainers: string[], approval: { by: string, date: string, version?: string, fingerprint: string } | null,
 *   fingerprint?: string | null, version?: string, evidence?: { date: string }[] }} facts
 */
export function approvalProblems({ maintainers, approval, fingerprint, version, evidence = [] }) {
  if (!approval) return ['no maintainer has approved it (approval)'];
  const problems = [];
  if (!maintainers.includes(approval.by)) problems.push(`it was approved by ${approval.by}, who isn't a maintainer`);
  if (approval.fingerprint !== fingerprint) {
    problems.push('it has changed since it was approved, or the literal run or a review has');
  }
  if (version && approval.version !== version) {
    problems.push(`version ${approval.version} was approved, but the newest is ${version}`);
  }
  if (evidence.some(({ date }) => date > approval.date)) {
    problems.push(`it was approved on ${approval.date}, before the newest run or review`);
  }
  return problems;
}

export const guideApprovalProblems = (guide) =>
  approvalProblems({
    maintainers: guide.data?.maintainers ?? [],
    approval: guide.provenance?.approval ?? null,
    fingerprint: guide.fingerprints?.release,
    version: guide.data?.version_history[0]?.version,
    evidence: approvalEvidence(guide),
  });

/** The person who approved exactly this version, or null. */
export const approvedBy = (guide) => (guideApprovalProblems(guide).length ? null : guide.provenance.approval.by);

/**
 * ok: true. info: true, with a limit. problem: something went wrong. missing: not done, or done for an earlier version.
 * @typedef {{ level: 'ok' | 'info' | 'problem' | 'missing', label: string, detail?: string, person?: string,
 *   date?: string, unreviewed?: string, review?: { kind: string, date: string, report: string } }} Status
 */

/** @returns {Status} */
function literalStatus(guide) {
  const { run, verdict } = literalRun(guide);
  if (!run) return { level: 'missing', label: 'No agent has completed this guide from the page alone yet' };
  const on = `on Galaxy ${run.galaxy.version}`;
  const { date } = run;
  if (verdict === 'passed') {
    const detail = 'An agent with a new account completed the guide using only this page.';
    return { level: 'ok', label: `Followed by an agent ${on}`, detail, date };
  }
  if (verdict === 'earlier') {
    const detail = `That was ${on}. The steps, files or tools have changed since, and nobody has followed them again.`;
    return { level: 'missing', label: 'Only an earlier version was followed by an agent', detail, date };
  }
  return verdict === 'failed'
    ? { level: 'problem', label: `The last agent to follow this page didn't finish, ${on}`, detail: run.summary, date }
    : {
        level: 'problem',
        label: `An agent finished ${on}, but the page was wrong in places`,
        detail: run.summary,
        date,
      };
}

/** @returns {Status[]} */
function replayStatus(guide) {
  const run = newestRun(guide, 'replay');
  if (!run) return [];
  const { date } = run;
  const on = `on Galaxy ${run.galaxy.version}`;
  if (!isCurrent(guide, run)) {
    return [{ level: 'missing', label: `Only an earlier version was replayed by a script, ${on}`, date }];
  }
  if (run.result !== 'pass') {
    return [{ level: 'problem', label: `A script couldn't repeat the steps ${on}`, detail: run.summary, date }];
  }
  const detail =
    'A script repeated the steps. This shows that Galaxy still behaves the same, not that the text is clear.';
  return [{ level: 'ok', label: `Replayed by a script ${on}`, detail, date }];
}

const SUBJECTS = { science: 'science', galaxy: 'Galaxy steps', teaching: 'teaching', accessibility: 'accessibility' };
const capital = (text) => text[0].toUpperCase() + text.slice(1);

/** @returns {Status} */
function reviewStatus(guide, kind) {
  const expert = kind === 'expert';
  const subject = expert ? 'science' : SUBJECTS[kind];
  const newest = newestReview(guide, kind);
  const unreviewed = expert ? 'by an expert' : subject;
  if (!newest) {
    const label = expert ? 'No expert has checked the science' : `Nobody has reviewed the ${subject}`;
    return { level: 'missing', label, unreviewed };
  }
  const { review, current } = newest;
  const { date, reviewer, catch_rate: rate } = review;
  const person = 'person' in reviewer ? reviewer.person : undefined;
  if (review.result !== 'approved') {
    const who = expert ? 'An expert' : person ? 'A person' : 'An agent';
    const detail = current ? undefined : 'That was about an earlier version of the page. Nobody has looked again.';
    return { level: 'problem', label: `${who} asked for changes to the ${subject}`, detail, person, date };
  }
  if (!current) {
    const label = expert
      ? 'An expert checked only an earlier version'
      : `${capital(subject)}: only an earlier version was reviewed`;
    return { level: 'missing', label, person, date };
  }
  if (expert) return { level: 'ok', label: 'Checked by an expert', person, date };
  if (person) return { level: 'ok', label: `${capital(subject)} checked by a person`, person, date };
  if (!rate) {
    const detail = "This reviewer hasn't been tested on planted mistakes, so we don't know how many it misses.";
    return { level: 'info', label: `${capital(subject)} read by an agent`, detail, date };
  }
  const label = `${capital(subject)} read by an agent that caught ${rate.caught} of ${rate.planted} planted mistakes`;
  return { level: 'info', label, date };
}

/** Everything a page says about its checks, in the order shown. */
export const statuses = (guide) => [
  literalStatus(guide),
  ...replayStatus(guide),
  ...[...Object.keys(SUBJECTS), 'expert'].map((kind) => {
    const status = reviewStatus(guide, kind);
    const newest = newestReview(guide, kind);
    if (!newest) return status;
    const { date, report } = newest.review;
    return { ...status, review: { kind, date, report } };
  }),
];

/** The same for the top of the page, with the reviews nobody did on one line. */
export function briefStatuses(guide) {
  const all = statuses(guide);
  const unreviewed = all.flatMap((status) => status.unreviewed ?? []);
  /** @type {Status[]} */
  const missing = unreviewed.length ? [{ level: 'missing', label: `Not reviewed: ${unreviewed.join(', ')}` }] : [];
  return [...all.filter((status) => !status.unreviewed), ...missing];
}
