/** Saved outcomes for a GTN Orbit page, with its execution scope and freshness. */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';

const id = z.string().regex(/^[a-z][a-z0-9-]*$/);
const checks = z.array(z.object({ passed: z.boolean() }));
const resultSchema = z.object({
  guide: z.string(),
  route: z.literal('guided'),
  date: z.iso.date(),
  orbit: z.string().min(1),
  models: z.array(z.string()),
  server: z.object({ version: z.string() }).optional(),
  turns: z.array(z.object({ id, errors: z.array(z.string()) })),
  learning: checks,
  galaxy: checks,
  execution: z
    .object({
      status: z.enum(['complete', 'partial', 'interrupted']),
      requested_stop: id.nullable(),
      expected: id.array().min(1),
      completed: id.array(),
      galaxy_checked: z.boolean(),
      fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
    })
    .optional(),
});

const sameIds = (left, right) => left.join(',') === right.join(',');
const isPrefix = (list, prefix) => sameIds(list.slice(0, prefix.length), prefix);

function validExecution(run) {
  const { execution, turns, galaxy } = run;
  if (!execution) return turns.length > 0;
  const { status, requested_stop, expected, completed, galaxy_checked } = execution;
  const observed = turns.map((turn) => turn.id);
  const successful = turns.filter(({ errors }) => !errors.length).map((turn) => turn.id);
  const limit = requested_stop === null ? expected.length : expected.indexOf(requested_stop) + 1;
  if (
    !limit ||
    observed.length > limit ||
    observed.length > completed.length + 1 ||
    new Set(expected).size !== expected.length ||
    !isPrefix(expected, observed) ||
    !isPrefix(expected, completed) ||
    !sameIds(completed, successful) ||
    galaxy_checked !== Boolean(galaxy.length)
  )
    return false;
  if (status === 'complete') return requested_stop === null && sameIds(expected, completed);
  if (galaxy_checked) return false;
  if (status === 'partial') return requested_stop === completed.at(-1) && sameIds(completed, observed);
  return completed.length < limit;
}

/**
 * Prefer a current complete run, then an older complete run. A limited or legacy run can't check the whole page.
 * @param {string} root
 * @param {string} key
 * @param {string} fingerprint
 * @param {string[]} expected
 * @param {import('./guides.mjs').Report} report
 */
export function gtnOrbitEvidence(root, key, fingerprint, expected, report) {
  const folder = path.join(root, 'orbit', key, 'runs');
  const directory = fs.statSync(folder, { throwIfNoEntry: false });
  if (!directory) return null;
  if (!directory.isDirectory()) {
    report(folder, 'expected a directory of GTN Orbit results');
    return null;
  }
  const runs = [];
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(folder, entry.name, 'result.json');
    let candidate;
    try {
      candidate = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      report(file, 'could not read a saved GTN Orbit result');
      continue;
    }
    const result = resultSchema.safeParse(candidate);
    if (!result.success || result.data.guide !== key || !validExecution(result.data)) {
      report(file, 'invalid or unrelated GTN Orbit result');
      continue;
    }
    const run = result.data;
    const transcript = path.join(folder, entry.name, 'transcript.md');
    const hasTranscript = fs.statSync(transcript, { throwIfNoEntry: false })?.isFile() ?? false;
    if (!hasTranscript) report(transcript, 'missing GTN Orbit transcript');
    runs.push({
      ...run,
      id: entry.name,
      hasTranscript,
      current: run.execution?.fingerprint === fingerprint && sameIds(run.execution.expected, expected),
    });
  }
  runs.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const complete = runs.filter(({ execution }) => execution?.status === 'complete');
  return (
    complete.find(({ current, execution }) => current && execution?.galaxy_checked) ??
    complete.find(({ current }) => current) ??
    complete[0] ??
    runs.find(({ current }) => current) ??
    runs.find(({ execution }) => execution) ??
    runs[0] ??
    null
  );
}
