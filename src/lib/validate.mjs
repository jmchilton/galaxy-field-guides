/** Every rule on every guide and pathway. `pnpm validate` prints the problems, and the site refuses to build with them. */
import path from 'node:path';
import { checkApproval, checkGuide, personProblem } from './check-guide.mjs';
import { loadGtnOrbitPage } from './gtn-orbit.mjs';
import { approvalProblems } from './status.mjs';
import { listGuides, loadGtn, loadGuide, loadPathways, loadTopics } from './guides.mjs';

/**
 * level: error (always wrong), warning, or gap (a draft may have it, a published page may not).
 * @typedef {{ level: 'error' | 'warning' | 'gap', file: string, message: string, line?: number, draft?: boolean }} Problem
 */

function checkPathway({ data, file, fingerprint }, { slugs, gtn, add }) {
  const gap = (message) =>
    add(data.draft ? 'gap' : 'error', file, data.draft ? message : `can't be published: ${message}`);
  checkApproval(data.maintainers, approvalProblems({ ...data, fingerprint }), gap);
  for (const id of data.maintainers) {
    const problem = personProblem(id, gtn, 'A maintainer');
    if (problem) add('error', file, problem);
  }
  for (const entry of data.pathway.flatMap((section) => section.tutorials)) {
    if ('guide' in entry && !slugs.includes(entry.guide)) gap(`there is no guide ${entry.guide}`);
    if ('topic' in entry) {
      const { topic, name, orbit } = entry;
      if (!Object.hasOwn(gtn.tutorials, `${topic}/${name}`))
        gap(`GTN tutorial ${topic}/${name} is missing from data/gtn.json. Run pnpm sync:gtn`);
      if (!orbit) continue;
      if (!data.draft) gap(`the Orbit page for ${topic}/${name} is a draft`);
      loadGtnOrbitPage(topic, name, (target, message) =>
        add('error', file, `GTN Orbit stop ${topic}/${name}: ${path.relative('.', target)}: ${message}`)
      );
    }
  }
}

/** @param {string[]} [wanted] Guides to check. Default: all, and the pathways */
export function findProblems(wanted) {
  /** @type {Problem[]} */
  const problems = [];
  const reporter = (draft) => (level, file, message, line) => void problems.push({ level, file, message, line, draft });
  const slugs = listGuides();
  const gtn = loadGtn();
  const topics = loadTopics((file, message) => reporter()('error', file, message));
  const owners = new Map();
  const claim = (value, slug, dir, draft) => {
    if (owners.has(value)) reporter(draft)('error', dir, `${value} is also used by ${owners.get(value)}`);
    owners.set(value, slug);
  };
  for (const slug of slugs) {
    const found = [];
    const guide = loadGuide(slug, (file, message, line) => found.push(['error', file, message, line]));
    const { data, dir, url } = guide;
    const add = reporter(data?.draft);
    if (data) {
      for (const address of [url, ...data.redirect_from]) claim(address, slug, dir, data.draft);
      claim(`guide_id ${data.guide_id}`, slug, dir, data.draft);
    }
    if (wanted && !wanted.includes(slug)) continue;
    for (const problem of found) add(...problem);
    checkGuide(guide, { topics, gtn }, add);
  }
  if (!wanted) {
    const pathways = loadPathways((file, message, line) => reporter()('error', file, message, line));
    for (const pathway of pathways) checkPathway(pathway, { slugs, gtn, add: reporter(pathway.data.draft) });
  }
  return problems;
}

export const describe = ({ level, file, message, line }) =>
  `${level.toUpperCase()} ${path.relative('.', file)}${line ? `:${line}` : ''}\n  ${message}`;
