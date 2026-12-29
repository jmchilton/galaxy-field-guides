/** A guide for readers who have only a phone: the guide's own text, with the changes in phone/<slug>/phone.yml. See docs/PHONE.md. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SKIP, visit } from 'unist-util-visit';
import { parse } from 'yaml';
import { formatIssues } from '../../schemas/guide.mjs';
import { phoneSchema } from '../../schemas/phone.mjs';
import { parseMarkdown, readGuide, stepId } from '../markdown/guide-syntax.mjs';
import { sitePath } from '../site.config.mjs';
import { folders } from './guides.mjs';
import { ROOT } from './paths.mjs';

export const PHONE_DIR = path.join(ROOT, 'phone');

const phoneFile = (slug, dir = PHONE_DIR) => path.join(dir, slug, 'phone.yml');
export const phoneSlugs = () => folders(PHONE_DIR).filter((slug) => fs.existsSync(phoneFile(slug)));
export const phoneUrl = (slug) => sitePath(`/guides/${slug}/phone/`);

export function loadPhone(slug, dir = PHONE_DIR) {
  const result = phoneSchema.safeParse(parse(fs.readFileSync(phoneFile(slug, dir), 'utf8')));
  if (!result.success) throw new Error(`phone/${slug}/phone.yml: ${formatIssues(result.error).join('; ')}`);
  return result.data;
}

const TAPS = { click: 'tap', clicks: 'taps', clicked: 'tapped', clicking: 'tapping' };

/** "Click" becomes "tap", except in labels and code, which are Galaxy's words. */
function tapsIn(tree, body) {
  const edits = [];
  visit(tree, (node) => {
    if (node.type === 'strong') return SKIP;
    if (node.type !== 'text') return undefined;
    const { start, end } = node.position;
    for (const match of body.slice(start.offset, end.offset).matchAll(/\bclick(s|ed|ing)?\b/gi)) {
      const word = TAPS[match[0].toLowerCase()];
      const at = start.offset + match.index;
      const to = /^C/.test(match[0]) ? word[0].toUpperCase() + word.slice(1) : word;
      edits.push({ start: at, end: at + match[0].length, to });
    }
    return undefined;
  });
  return edits;
}

function placesOf(text, body, start = 0, end = body.length) {
  const found = [];
  for (let at = body.indexOf(text, start); at >= 0 && at + text.length <= end; at = body.indexOf(text, at + 1)) {
    found.push(at);
  }
  return found;
}

/**
 * The guide's text for a phone. A change whose words the guide no longer has is a problem, so the two can't drift apart.
 * @returns {{ markdown: string, problems: string[] }}
 */
export function phoneMarkdown(body, phone) {
  const tree = parseMarkdown(body);
  const problems = [];
  const steps = new Map();
  visit(tree, 'listItem', (item) => {
    const id = stepId(item);
    if (id) steps.set(id, [item.position.start.offset, item.position.end.offset]);
  });
  const edits = [];
  const add = (edit, where) => {
    const clash = edits.find((other) => edit.start < other.end && other.start < edit.end);
    if (!clash) edits.push(edit);
    else if (where) problems.push(`${where}: two changes touch the same words, "${edit.from}" and "${clash.from}"`);
  };
  const addChange = ({ from, through, to }, start, limit, where) => {
    const last = through ? body.indexOf(through, start + from.length) : start;
    if (last < 0 || last + (through ?? from).length > limit)
      problems.push(`${where}: "${through}" doesn't follow "${from}"`);
    else add({ start, end: last + (through ?? from).length, from, to }, where);
  };
  const inStep = (at) => [...steps.values()].some(([start, end]) => at >= start && at < end);
  for (const [id, { swap }] of Object.entries(phone.steps)) {
    if (!steps.has(id)) problems.push(`${id}: the guide has no such step`);
    for (const change of steps.has(id) ? swap : []) {
      const found = placesOf(change.from, body, ...steps.get(id));
      if (found.length !== 1) problems.push(`${id}: the step has "${change.from}" ${found.length} times, not once`);
      else addChange(change, found[0], steps.get(id)[1], id);
    }
  }
  for (const change of phone.page) {
    const found = placesOf(change.from, body).filter((at) => !inStep(at));
    if (found.length !== 1) {
      problems.push(`page: outside the steps "${change.from}" stands ${found.length} times, not once`);
    } else addChange(change, found[0], body.length, 'page');
  }
  for (const { from, to } of phone.everywhere) {
    const found = placesOf(from, body);
    if (!found.length) problems.push(`everywhere: the guide no longer has "${from}"`);
    // A change for one step goes before one for all of them
    for (const at of found) add({ start: at, end: at + from.length, from, to });
  }
  for (const edit of tapsIn(tree, body)) add(edit);
  const markdown = edits
    .sort((a, b) => b.start - a.start)
    .reduce((text, { start, end, to }) => text.slice(0, start) + to + text.slice(end), body);
  return { markdown, problems };
}

/** Ties a run to the steps it followed: the wording of the phone page, or of the guide behind it, may change later. */
export function phoneWording(markdown) {
  const steps = [];
  visit(parseMarkdown(markdown), 'listItem', (item) => {
    if (stepId(item)) steps.push(markdown.slice(item.position.start.offset, item.position.end.offset));
  });
  return createHash('sha256').update(JSON.stringify(steps)).digest('hex').slice(0, 16);
}

/** The guide's pictures show a wide screen, so the phone page has its own. The files are the guide's. Our plugin puts the site's path before links, but not before pictures. */
export const withPhonePictures = (markdown, slug) =>
  markdown.replaceAll('](images/', `](${phoneUrl(slug)}images/`).replaceAll('](files/', `](/guides/${slug}/files/`);

/** Everything that is wrong with a guide's phone page. */
export function phoneProblems(guide, phone, dir = PHONE_DIR) {
  const { markdown, problems } = phoneMarkdown(guide.body, phone);
  const page = readGuide(markdown);
  const objectives = phone.not_taught.map(({ objective }) => objective);
  return [
    ...(phone.guide === guide.slug ? [] : [`guide is ${phone.guide}, but the folder is ${guide.slug}`]),
    ...problems,
    ...page.problems.map(({ message }) => message),
    ...(problems.length || page.steps.map(({ id }) => id).join() === guide.page.steps.map(({ id }) => id).join()
      ? []
      : ['the phone page has other steps than the guide']),
    ...objectives.filter((o) => !guide.data.objectives.includes(o)).map((o) => `the guide has no objective "${o}"`),
    ...page.images
      .filter(({ url }) => !fs.existsSync(path.join(dir, guide.slug, url)))
      .map(
        ({ url }) =>
          `phone/${guide.slug}/${url} is missing. Take it with the replay, or take the picture out with a swap`
      ),
  ];
}

/** The saved replays on an emulated phone, newest first. `current` is false if the steps have changed since. */
export function phoneRuns(slug, markdown, dir = PHONE_DIR) {
  const folder = path.join(dir, slug, 'runs');
  const wording = phoneWording(markdown);
  return folders(folder)
    .reverse()
    .map((id) => ({ id, ...JSON.parse(fs.readFileSync(path.join(folder, id, 'result.json'), 'utf8')) }))
    .map((run) => ({ ...run, current: run.wording === wording }));
}
