/**
 * Ties evidence to content. Each run, review and approval holds the fingerprint of what it was about, and stops counting
 * when that content changes. Written by `pnpm fingerprint`.
 *
 * - steps: what a reader does. The steps with their boxes and FAQs, the final task with its answer, downloads, data,
 *   tools, workflows and the oldest Galaxy.
 * - page: everything a reviewer judges. The whole page with its pictures and records, without `runs` in steps.yml.
 * - release: what a maintainer approves. The page, plus who is named on it and its versions, the literal run and the
 *   needed reviews. `loadGuide` adds these two.
 *
 * Line breaks, Markdown style and YAML comments don't matter.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { visit } from 'unist-util-visit';
import { parse as parseYaml } from 'yaml';
import { boxLabel, readGuide, stepId } from '../markdown/guide-syntax.mjs';
import { inlineFaqs } from './guide-markdown.mjs';

/** Added while publishing, after the reviews. */
const RELEASE_FIELDS = ['guide_id', 'date', 'contributions', 'maintainers', 'version_history', 'redirect_from'];

const hash = (content) => crypto.createHash('sha256').update(content).digest('hex');
export const sha256 = (file) => hash(fs.readFileSync(file));

const sortKeys = (_, value) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
    : value;
const fingerprint = (name, content) => `${name}-${hash(JSON.stringify(content, sortKeys)).slice(0, 16)}`;

const without = (object, keys) => Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));

/** A Markdown tree without positions or style. */
function outline(node, { pictures = true } = {}) {
  if (node.type === 'image' && !pictures) return null;
  const children = node.children?.map((child) => outline(child, { pictures })).filter(Boolean);
  if (node.type === 'paragraph' && !children.some((child) => child.type !== 'text' || child.value.trim())) return null;
  const { type, url, title, alt, depth, ordered, lang, align, identifier } = node;
  const value = type === 'text' ? node.value.replace(/\s+/g, ' ') : node.value;
  return { type, value, url, title, alt, depth, ordered, lang, align, identifier, children };
}

function stepsOf(tree) {
  const steps = [];
  visit(tree, 'listItem', (item) => {
    // Screenshots are often taken after the run. The page fingerprint covers them
    if (stepId(item)) steps.push(outline(item, { pictures: false }));
  });
  return steps;
}

/** The final task and its answer, which stand outside the steps. A reader does it too, and the checker grades it. */
function tasksOf(tree) {
  const tasks = [];
  visit(tree, 'blockquote', (quote) => {
    if (boxLabel(quote) === 'Your turn') tasks.push(outline(quote, { pictures: false }));
  });
  return tasks;
}

/** @param {string} dir The guide's folder. Throws if a file is missing or can't be read. */
export function fingerprints(dir) {
  const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
  const { data, content } = matter(read('index.md'), { engines: { yaml: parseYaml } });
  const [steps, depends, provenance] = ['steps.yml', 'depends.yml', 'provenance.yml'].map((name) =>
    parseYaml(read(name))
  );
  const { tree, images } = readGuide(inlineFaqs(content));
  const contents = (names) =>
    names.map((name) => [name, fs.existsSync(path.join(dir, name)) ? sha256(path.join(dir, name)) : null]);
  const files = contents(depends.files.map((file) => file.path));

  const page = {
    frontmatter: without(data, [...RELEASE_FIELDS, 'draft']),
    body: outline(tree),
    pictures: contents(images.map((image) => image.url)),
    files,
    // Programs read `runs`, and the validator compares it with the page and with a saved run
    steps: { ...steps, steps: steps.steps.map((step) => without(step, ['runs'])) },
    // What `pnpm check:online` finds out may be updated without a new review
    depends: {
      ...depends,
      servers: depends.servers.map((server) => without(server, ['status', 'galaxy_version', 'checked'])),
      upstream: depends.upstream.map((item) => without(item, ['status', 'fixed_in', 'checked'])),
    },
    provenance: without(provenance, ['agents', 'runs', 'reviews', 'approval']),
  };
  return {
    steps: fingerprint('steps', {
      steps: stepsOf(tree),
      tasks: tasksOf(tree),
      files,
      data: depends.datasets.map(({ url, version, files: parts = [] }) => [
        url,
        version,
        parts.map(({ name, md5 }) => [name, md5]),
      ]),
      tools: depends.tools.map(({ id, version, revision }) => [id, version, revision]),
      workflows: depends.workflows.map(({ name, version, url, path: file }) => [name, version, url ?? file]),
      galaxy: depends.galaxy.minimum,
    }),
    page: fingerprint('page', page),
    release: fingerprint('release', { page, ...Object.fromEntries(RELEASE_FIELDS.map((key) => [key, data[key]])) }),
  };
}

/** Ties an approval to the evidence that a person looked at, so that nobody can swap it afterwards. */
export function withEvidence(release, { root, slug, evidence }) {
  const read = (file) => (fs.existsSync(path.join(root, file)) ? sha256(path.join(root, file)) : null);
  const files = (item) => (item.report ? [item.report] : [`runs/${slug}/${item.id}/state.json`]);
  return fingerprint('release', { release, evidence: evidence.map((item) => [item, files(item).map(read)]) });
}

/** A pathway has only a page to approve. */
export function pathwayFingerprint(file) {
  const { data, content } = matter(fs.readFileSync(file, 'utf8'), { engines: { yaml: parseYaml } });
  return fingerprint('release', { data: without(data, ['draft', 'approval']), body: outline(readGuide(content).tree) });
}
