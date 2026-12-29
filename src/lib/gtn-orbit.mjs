/** The local Orbit pages that go with GTN tutorials. Their route keys are gtn/<topic>/<name>. */
import path from 'node:path';
import { GTN_SEGMENT } from '../../schemas/guide.mjs';
import { sitePath } from '../site.config.mjs';
import { readGtnOrbitRoute } from './gtn-orbit-route.mjs';
import { folders } from './guides.mjs';
import { ORBIT_DIR } from './orbit.mjs';
import { ROOT } from './paths.mjs';

const GTN_ORBIT_DIR = path.join(ORBIT_DIR, 'gtn');

export const gtnOrbitKey = (topic, name) => `gtn/${topic}/${name}`;

export const gtnOrbitUrl = (key) => sitePath(`/orbit/${key}/`);

export const gtnOrbitTargets = () =>
  folders(GTN_ORBIT_DIR).flatMap((topic) =>
    folders(path.join(GTN_ORBIT_DIR, topic))
      .filter((name) => GTN_SEGMENT.test(topic) && GTN_SEGMENT.test(name))
      .map((name) => ({ topic, name }))
  );

/**
 * The same page and route a pathway points to and the site renders.
 * @param {string} topic
 * @param {string} name
 * @param {import('./guides.mjs').Report} report
 */
export function loadGtnOrbitPage(topic, name, report) {
  const key = gtnOrbitKey(topic, name);
  const folder = path.join(ORBIT_DIR, key);
  const { page, route, problems } = readGtnOrbitRoute(ROOT, key);
  for (const problem of problems) report(folder, problem);
  if (!page && !problems.length) report(folder, 'guided.md: missing file');
  return page && route && !problems.length ? { ...page, route } : null;
}
