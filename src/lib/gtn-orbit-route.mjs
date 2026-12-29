/** Shared GTN Orbit route files and evidence used by the site and the CLI. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { GTN_SEGMENT } from '../../schemas/guide.mjs';
import { orbitPageSchema, routeSchema } from '../../schemas/orbit.mjs';
import { loadMarkdown, loadYaml } from './guides.mjs';
import { pageProblems } from './orbit.mjs';

export function gtnOrbitFolder(key) {
  if (typeof key !== 'string') return null;
  const [prefix, topic, name, ...extra] = key.split('/');
  if (prefix !== 'gtn' || !topic || !name || extra.length) return null;
  return GTN_SEGMENT.test(topic) && GTN_SEGMENT.test(name) ? path.join('orbit', prefix, topic, name) : null;
}

/** The guided route has to teach every source objective or say why it can't. */
export function objectiveProblems(route, objectives, complete) {
  const taught = route.turns.flatMap(({ teaches }) => teaches);
  const excused = route.not_taught.map(({ objective }) => objective);
  const unknown = [...taught, ...excused].filter((name) => !objectives.includes(name));
  const missing = objectives.filter((name) => !taught.includes(name) && !excused.includes(name));
  return [
    ...[...new Set(unknown)].map((name) => `the guide has no objective "${name}"`),
    ...(complete ? missing.map((name) => `no turn teaches the objective "${name}"`) : []),
    ...excused.filter((name) => taught.includes(name)).map((name) => `"${name}" is taught and not taught`),
  ];
}

export function duplicateTurnProblems(route) {
  const ids = route.turns.map(({ id }) => id);
  return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].map((id) => `turns: ${id} is there twice`);
}

function isFile(file) {
  return fs.statSync(file, { throwIfNoEntry: false })?.isFile();
}

/** @param {string} root @param {string} input */
function routeInput(root, input) {
  if (path.isAbsolute(input) || input.includes('\\') || input.split('/').includes('..')) return null;
  const file = path.join(root, input);
  if (!isFile(file)) return null;
  const relative = path.relative(fs.realpathSync(root), fs.realpathSync(file));
  return relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) ? null : file;
}

/** A reader page is optional while drafting the route. The site also requires a page and an upstream tutorial. */
export function readGtnOrbitRoute(root, key) {
  const folder = gtnOrbitFolder(key);
  if (!folder) return { route: null, page: null, problems: ['use gtn/<topic>/<name>'] };
  const file = (name) => path.join(root, folder, name);
  const problems = [];
  const report = (source, message) => problems.push(`${path.basename(source)}: ${message}`);
  const route = loadYaml(routeSchema, file('guided.yml'), report);
  if (!route) return { route, page: null, problems };

  if (route.guide !== key) problems.push(`guide: is ${route.guide}, but the folder is ${key}`);
  problems.push(...duplicateTurnProblems(route));
  for (const input of route.files) {
    if (!routeInput(root, input)) problems.push(`files: no ${input} inside the repository`);
  }

  const objectivesFile = file('objectives.yml');
  if (!isFile(objectivesFile)) {
    problems.push('objectives.yml: file is missing');
  } else {
    try {
      const objectives = parse(fs.readFileSync(objectivesFile, 'utf8'));
      if (
        Array.isArray(objectives) &&
        objectives.length &&
        objectives.every((s) => typeof s === 'string' && s.trim())
      ) {
        problems.push(...objectiveProblems(route, objectives, true));
      } else {
        problems.push('objectives.yml: give a nonempty list of objective strings');
      }
    } catch (error) {
      report(objectivesFile, error.message.split('\n')[0]);
    }
  }

  if (!route.galaxy.grade) problems.push('galaxy.grade must be true for a GTN route');
  if (!isFile(file('checks.py'))) problems.push(`there is no checker at ${path.join(folder, 'checks.py')}`);

  const pageFile = file('guided.md');
  const page = isFile(pageFile) ? loadMarkdown(orbitPageSchema, pageFile, report) : null;
  if (page) problems.push(...pageProblems(page.body, route));
  return { route, page, problems };
}

/** Hash the bytes of the source files before running, including absence of an optional file. */
export function gtnOrbitFingerprint(root, key, route) {
  const folder = gtnOrbitFolder(key);
  if (!folder || route.guide !== key) throw new Error('The GTN route key does not match its source.');
  const hash = createHash('sha256');
  hash.update(JSON.stringify(['gtn-orbit-v1', key]));
  function add(label, file) {
    const digest = file ? createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null;
    hash.update(JSON.stringify([label, digest]));
  }
  for (const name of ['guided.yml', 'guided.md', 'objectives.yml', 'depends.yml', 'checks.py']) {
    const file = path.join(root, folder, name);
    add(name, isFile(file) ? file : null);
  }
  for (const input of route.files) add(`input:${input}`, routeInput(root, input));
  for (const helper of ['capture.py', 'state.py']) {
    const local = path.join('scripts', 'galaxy', helper);
    add(local, isFile(local) ? local : new URL(`../../scripts/galaxy/${helper}`, import.meta.url));
  }
  return hash.digest('hex');
}
