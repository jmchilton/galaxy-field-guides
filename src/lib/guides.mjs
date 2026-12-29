/** Loads guides with their records. Used by the site, the validator and the converters. */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parse as parseYaml } from 'yaml';
import {
  dependsSchema,
  formatIssues,
  frontmatterSchema,
  pathwaySchema,
  provenanceSchema,
  runSchema,
  stepsSchema,
  topicsSchema,
} from '../../schemas/guide.mjs';
import { fingerprints, pathwayFingerprint, withEvidence } from './fingerprint.mjs';
import { readGuide } from '../markdown/guide-syntax.mjs';
import { GUIDES_DIR, PATHWAYS_DIR, ROOT } from './paths.mjs';
import { approvalEvidence } from './status.mjs';
import { sitePath } from '../site.config.mjs';

export const folders = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
        .map((entry) => entry.name)
        .sort()
    : [];

export const listGuides = () => folders(GUIDES_DIR);

/**
 * Receives each problem found.
 * @callback Report
 * @param {string} file
 * @param {string} message
 * @param {number} [line]
 * @returns {void}
 */

/**
 * Checks `data` and returns the parsed value, or null after reporting each problem.
 * @template {import('astro/zod').ZodType} S
 * @param {S} schema
 * @param {unknown} data
 * @param {string} file
 * @param {Report} report
 * @returns {import('astro/zod').infer<S> | null}
 */
function check(schema, data, file, report) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const message of formatIssues(result.error)) report(file, message);
  return null;
}

/**
 * @template {import('astro/zod').ZodType} S
 * @param {S} schema
 * @param {string} file
 * @param {Report} report
 * @returns {import('astro/zod').infer<S> | null}
 */
export function loadYaml(schema, file, report) {
  if (!fs.existsSync(file)) {
    report(file, 'missing file. See docs/CONTENT.md for its fields');
    return null;
  }
  let data;
  try {
    data = parseYaml(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    report(file, `not valid YAML: ${error.message.split('\n')[0]}`);
    return null;
  }
  // Not in the try, because `report` may throw to stop a build
  return check(schema, data, file, report);
}

/**
 * @template {import('astro/zod').ZodType} S
 * @param {S} schema
 * @param {string} file
 * @param {Report} report
 * @returns {{ data: import('astro/zod').infer<S>, body: string, offset: number } | null}
 */
export function loadMarkdown(schema, file, report) {
  if (!fs.existsSync(file)) {
    report(file, 'missing file');
    return null;
  }
  const source = fs.readFileSync(file, 'utf8');
  let page;
  try {
    // The default parser turns the impossible date 2026-13-01 into 2027-01-01
    page = matter(source, { engines: { yaml: parseYaml } });
  } catch (error) {
    report(file, `the frontmatter is not valid YAML: ${error.message.split('\n')[0]}`);
    return null;
  }
  const { data, content } = page;
  const parsed = check(schema, data, file, report);
  // Lines counted from the start of the file, so messages match an editor
  const offset = source.slice(0, source.length - content.length).split('\n').length - 1;
  return parsed && { data: parsed, body: content, offset };
}

/** @param {string} slug @param {string} id @param {Report} report */
export function loadRun(slug, id, report) {
  const file = path.join(ROOT, 'runs', slug, id, 'run.yml');
  const run = loadYaml(runSchema, file, report);
  if (!run) return null;
  if (run.id === id) return { ...run, saved_state: fs.existsSync(path.join(path.dirname(file), 'state.json')) };
  report(file, `id is ${run.id}, but the folder is ${id}`);
  return null;
}

function tryFingerprints(dir) {
  try {
    return fingerprints(dir);
  } catch {
    // The file at fault is reported when it is loaded
    return null;
  }
}

/**
 * Parts that can't be read are null.
 * @param {string} slug
 * @param {Report} report
 */
export function loadGuide(slug, report) {
  const dir = path.join(GUIDES_DIR, slug);
  const index = loadMarkdown(frontmatterSchema, path.join(dir, 'index.md'), report);
  const provenance = loadYaml(provenanceSchema, path.join(dir, 'provenance.yml'), report);
  const guide = {
    slug,
    dir,
    url: sitePath(`/guides/${slug}/`),
    data: index?.data ?? null,
    body: index?.body ?? null,
    offset: index?.offset ?? 0,
    page: index && readGuide(index.body),
    steps: loadYaml(stepsSchema, path.join(dir, 'steps.yml'), report),
    depends: loadYaml(dependsSchema, path.join(dir, 'depends.yml'), report),
    provenance,
    fingerprints: tryFingerprints(dir),
    runs: (provenance?.runs ?? []).map((id) => loadRun(slug, id, report)).filter((run) => run !== null),
  };
  if (guide.fingerprints) {
    const evidence = approvalEvidence(guide);
    guide.fingerprints.release = withEvidence(guide.fingerprints.release, { root: ROOT, slug, evidence });
  }
  return guide;
}

/** @param {Report} report */
export function loadTopics(report) {
  return loadYaml(topicsSchema, path.join(ROOT, 'content/topics.yml'), report) ?? [];
}

/** @param {Report} report */
export function loadPathways(report) {
  return folders(PATHWAYS_DIR).flatMap((slug) => {
    const file = path.join(PATHWAYS_DIR, slug, 'index.md');
    const loaded = loadMarkdown(pathwaySchema, file, report);
    return loaded
      ? [{ slug, file, url: sitePath(`/pathways/${slug}/`), fingerprint: pathwayFingerprint(file), ...loaded }]
      : [];
  });
}

/**
 * Names and titles copied from the GTN by `pnpm sync:gtn`.
 * @returns {{ people: Record<string, { name: string, kind: string, orcid?: string, url?: string, grant?: string }>,
 *   topics: Record<string, string>, tutorials: Record<string, string> }}
 */
export function loadGtn() {
  const file = path.join(ROOT, 'data/gtn.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { people: {}, topics: {}, tutorials: {} };
}
