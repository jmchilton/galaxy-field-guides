/** Works out what a page may say about its checks. Nothing here is written by hand, so a page can't claim too much. */

const latest = (items) => items.toSorted((a, b) => b.date.localeCompare(a.date))[0];

/** Runs on a Galaxy with unreleased fixes say nothing about the version a reader will use. */
const onReleasedGalaxy = (runs, kind) => runs.filter((run) => run.kind === kind && run.galaxy.patches.length === 0);

/** The newest literal run on a released Galaxy, if it passed with every departure resolved. */
export function passingLiteralRun(runs) {
  const run = latest(onReleasedGalaxy(runs, 'literal'));
  if (!run?.result.startsWith('pass')) return null;
  return run.departures.every((departure) => departure.resolved) ? run : null;
}

const REVIEW_SUBJECT = {
  science: 'Science',
  galaxy: 'Galaxy steps',
  teaching: 'Teaching',
  accessibility: 'Accessibility',
};

/**
 * @typedef {{ level: 'ok' | 'info' | 'missing', label: string, detail?: string, person?: string, date?: string }} Status
 */

/** Statuses in the order shown. `level`: ok, info (true, with a limit) or missing. */
export function statuses({ runs, provenance }) {
  /** @type {Status[]} */
  const result = [];
  const literal = passingLiteralRun(runs);
  result.push(
    literal
      ? {
          level: 'ok',
          label: `Followed by an agent on Galaxy ${literal.galaxy.version}`,
          detail: 'An agent with a new account completed the guide using only this page.',
          date: literal.date,
        }
      : { level: 'missing', label: 'No agent has completed this guide from the page alone yet' }
  );

  const replay = latest(onReleasedGalaxy(runs, 'replay').filter((run) => run.result === 'pass'));
  if (replay) {
    result.push({
      level: 'ok',
      label: `Replayed by a script on Galaxy ${replay.galaxy.version}`,
      detail: 'A script repeated the steps. This shows that Galaxy still behaves the same, not that the text is clear.',
      date: replay.date,
    });
  }

  for (const [kind, subject] of Object.entries(REVIEW_SUBJECT)) {
    const review = latest(provenance.reviews.filter((r) => r.kind === kind));
    if (review?.result !== 'approved') continue;
    if ('person' in review.reviewer) {
      result.push({
        level: 'ok',
        label: `${subject} checked by a person`,
        person: review.reviewer.person,
        date: review.date,
      });
    } else if (review.catch_rate) {
      const { caught, planted } = review.catch_rate;
      result.push({
        level: 'info',
        label: `${subject} checked by an agent`,
        detail: `In a test with planted mistakes, this reviewer caught ${caught} of ${planted}.`,
        date: review.date,
      });
    } else {
      result.push({
        level: 'info',
        label: `${subject} read by an agent`,
        detail: "This reviewer hasn't been tested on planted mistakes, so we don't know how many it misses.",
        date: review.date,
      });
    }
  }

  const expert = latest(provenance.reviews.filter((r) => r.kind === 'expert' && r.result === 'approved'));
  result.push(
    expert
      ? { level: 'ok', label: 'Checked by an expert', person: expert.reviewer.person, date: expert.date }
      : { level: 'missing', label: 'No expert has checked the science' }
  );
  return result;
}
