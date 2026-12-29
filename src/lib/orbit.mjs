/** The guides in Orbit: the messages of a route, the page that shows them, and what its runs showed. See docs/ORBIT.md. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { routeSchema } from '../../schemas/orbit.mjs';
import { sitePath } from '../site.config.mjs';
import { folders } from './guides.mjs';
import { ROOT } from './paths.mjs';

export const ORBIT_DIR = path.join(ROOT, 'orbit');

/** The route that teaches, or null. `pnpm orbit check` gives the full list of problems, and here the first one throws. */
export function loadRoute(slug, dir = ORBIT_DIR) {
  const file = path.join(dir, slug, 'guided.yml');
  return fs.existsSync(file) ? routeSchema.parse(parse(fs.readFileSync(file, 'utf8'))) : null;
}

export const orbitPageFile = (slug) => path.join(ORBIT_DIR, slug, 'guided.md');

/** Guides that have a page for readers who use Orbit. */
export const orbitSlugs = () => folders(ORBIT_DIR).filter((slug) => fs.existsSync(orbitPageFile(slug)));

export const orbitUrl = (slug) => sitePath(`/guides/${slug}/orbit/`);

/** Ties a run to the wording it used. */
export const wording = ({ turns }) =>
  createHash('sha256')
    .update(JSON.stringify(turns.map(({ says }) => says.trim())))
    .digest('hex')
    .slice(0, 16);

const MESSAGE = /^([> ]*)```orbit\n\1(\S+)\n\1```$/gm;

/** The first rows of tables in which a cell is empty. A screen reader says these names with each value. */
function namelessColumns(markdown) {
  const lines = markdown.split('\n').map((line) => line.replace(/^[> ]*/, '').trim());
  const isRule = (line = '') => /^\|[-:| ]+\|$/.test(line);
  return lines.filter((line, i) => isRule(lines[i + 1]) && /\| *\|/.test(line));
}

/**
 * What is wrong with a page: every message has to be there once, in the order in which it was tested, and every column
 * of a table needs a name.
 */
export function pageProblems(markdown, route) {
  const nameless = namelessColumns(markdown).map((row) => `a column has no name in the table ${row}`);
  const shown = [...markdown.matchAll(MESSAGE)].map((match) => match[2]);
  const wanted = route.turns.map(({ id }) => id);
  if (shown.join() === wanted.join()) return nameless;
  return [
    ...nameless,
    `the page shows the messages ${shown.join(', ') || '(none)'}, but the route has ${wanted.join(', ')}`,
  ];
}

/** Puts the learner's messages in the page, so that readers get the very words that were tested. */
export function withMessages(markdown, route) {
  return markdown.replace(MESSAGE, (_, indent, id) => {
    const index = route.turns.findIndex((candidate) => candidate.id === id);
    const turn = route.turns[index];
    if (!turn) throw new Error(`The route of ${route.guide} has no message ${id}`);
    // A message may hold a fence of its own
    const context = `Orbit message ${index + 1}, ${id.replaceAll('-', ' ')}`;
    const lines = [
      `<p class="fg-say" data-copy-context="${context}">Say to Orbit</p>`,
      '',
      '````text',
      ...turn.says.trim().split('\n'),
      '````',
    ];
    return lines.map((line) => (indent + line).trimEnd()).join('\n');
  });
}

/** The saved runs of the route that teaches, newest first. `current` is false if the messages have changed since. */
export function orbitRuns(slug, route, dir = ORBIT_DIR) {
  const folder = path.join(dir, slug, 'runs');
  if (!fs.existsSync(folder)) return [];
  const passed = (checks) => ({ passed: checks.filter((check) => check.passed).length, all: checks.length });
  return fs
    .readdirSync(folder)
    .sort()
    .reverse()
    .map((id) => ({ id, ...JSON.parse(fs.readFileSync(path.join(folder, id, 'result.json'), 'utf8')) }))
    .filter((run) => run.route === 'guided')
    .map(({ id, date, orbit, models, server, turns, learning, galaxy, wording: used, galaxy_source }) => ({
      ...{ id, date, orbit, models, current: used === wording(route) },
      server: server?.version ?? null,
      savedState: galaxy_source === 'saved-state',
      minutes: Math.round(turns.reduce((sum, { seconds }) => sum + seconds, 0) / 60),
      tokens: turns.reduce((sum, { tokens }) => sum + tokens, 0),
      answers: passed(learning),
      results: passed(galaxy),
    }));
}
