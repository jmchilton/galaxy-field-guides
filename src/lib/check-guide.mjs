/** The rules in docs/CONTENT.md that need more than one file to check. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { listGuides } from './guides.mjs';
import { FAQ_DIR, ROOT } from './paths.mjs';
import { proseProblems } from './prose.mjs';
import { passingLiteralRun } from './status.mjs';

const CONCLUDE = "What you can and can't conclude";
const OWN_DATA = 'Use your own data';

const straightQuotes = (text) => text.replaceAll('’', "'");
const labelName = (label) => (typeof label === 'string' ? label : label.name);
const sameList = (a, b) => a.length === b.length && a.every((item, i) => item === b[i]);
const show = (list) => (list.length ? list.map((item) => `"${item}"`).join(', ') : 'nothing');

export const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

/** The step records a page implies, in the shape of steps.yml. Keeps which labels are icons from `existing`. */
export function stepRecords(page, existing) {
  const icons = new Set(
    (existing?.steps ?? []).flatMap((step) =>
      step.labels.filter((label) => typeof label === 'object').map((label) => `${step.id} ${label.name}`)
    )
  );
  return page.steps.map((step) => ({
    id: step.id,
    labels: step.labels.map((name) => (icons.has(`${step.id} ${name}`) ? { name, icon: true } : name)),
    expected: step.expected,
    screenshot: step.images[0] ? path.basename(step.images[0].url) : null,
  }));
}

function checkSteps(guide, error) {
  const ids = guide.page.steps.map((step) => step.id);
  for (const [i, id] of ids.entries()) {
    if (ids.indexOf(id) !== i) error('index.md', `step ID ${id} is used twice`, guide.page.steps[i].line);
  }
  if (!guide.steps) return;
  const fix = `If the page is right, run: pnpm steps ${guide.slug} --write`;
  const records = guide.steps.steps;
  const recordIds = records.map((record) => record.id);
  if (!sameList(recordIds, ids)) {
    const missing = ids.filter((id) => !recordIds.includes(id));
    const extra = recordIds.filter((id) => !ids.includes(id));
    const what =
      missing.length || extra.length ? `missing ${show(missing)}, extra ${show(extra)}` : 'the order differs';
    error('steps.yml', `the steps don't match the page: ${what}. ${fix}`);
  }
  for (const step of guide.page.steps) {
    const record = records.find((r) => r.id === step.id);
    if (!record) continue;
    const labels = record.labels.map(labelName);
    if (!sameList(labels, step.labels)) {
      error(
        'steps.yml',
        `${step.id}: labels are ${show(labels)} but the page has ${show(step.labels)} in bold. ${fix}`
      );
    }
    const expected = record.expected?.replace(/\s+/g, ' ').trim() ?? null;
    if (expected !== step.expected) {
      error('steps.yml', `${step.id}: expected is "${expected}" but the page says "${step.expected}". ${fix}`);
    }
    const image = step.images[0] ? path.basename(step.images[0].url) : null;
    if (record.screenshot !== image) {
      error('steps.yml', `${step.id}: screenshot is ${record.screenshot} but the page shows ${image}. ${fix}`);
    }
    if (image && !image.startsWith(`${step.id}-`)) {
      error('index.md', `the screenshot in step ${step.id} must be named ${step.id}-<name>.png`, step.line);
    }
  }
}

function checkImages(guide, { error, gap, warn }) {
  const used = new Set();
  for (const image of guide.page.images) {
    if (!/^images\/[\w.-]+$/.test(image.url)) {
      error('index.md', `image ${image.url}: keep images in this guide's images/ folder`, image.line);
      continue;
    }
    used.add(path.basename(image.url));
    if (!fs.existsSync(path.join(guide.dir, image.url))) gap(`the image ${image.url} is missing`);
    const alt = image.alt.trim();
    if (alt.length < 15) {
      error(
        'index.md',
        `image ${image.url}: write alt text that says what the picture shows that matters here`,
        image.line
      );
    } else if (/^(screenshot|image|picture) of\b/i.test(alt)) {
      warn(
        'index.md',
        `image ${image.url}: start the alt text with what it shows, not "${alt.split(' ')[0]} of"`,
        image.line
      );
    }
  }
  const dir = path.join(guide.dir, 'images');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir))
    if (!used.has(name)) warn(`images/${name}`, "the page doesn't use this image");
}

function checkLinks(guide, { error, warn, gap }) {
  const slugger = new GithubSlugger();
  const anchors = new Set([
    ...guide.page.steps.map((step) => step.id),
    ...guide.page.headings.map((heading) => slugger.slug(heading.text)),
  ]);
  const listed = new Set(guide.depends?.files.map((file) => file.path));
  const guides = listGuides();
  for (const { url, line, text } of guide.page.links) {
    if (/^(https?:|mailto:)/.test(url)) {
      if (/^(here|this|link|click here)$/i.test(text)) {
        error('index.md', `link text "${text}" doesn't say where it goes`, line);
      }
    } else if (url.startsWith('#')) {
      if (!anchors.has(url.slice(1))) error('index.md', `there is no ${url} on this page`, line);
    } else if (url.startsWith('files/')) {
      if (!fs.existsSync(path.join(guide.dir, url))) error('index.md', `${url} doesn't exist`, line);
      if (!listed.has(url)) error('depends.yml', `list ${url} under files, because the page links to it`);
    } else {
      const target = /^\/guides\/([a-z0-9-]+)\/(#.*)?$/.exec(url)?.[1];
      if (!target) {
        error('index.md', `link ${url}: use files/<name>, #<anchor>, /guides/<slug>/ or a full address`, line);
      } else if (!guides.includes(target)) gap(`the page links to /guides/${target}/, which doesn't exist`);
    }
  }
  for (const { name, line } of guide.page.slots) {
    const faq = /^\/gtn-faqs\/([\w-]+)$/.exec(name)?.[1];
    if (!faq || !fs.existsSync(path.join(FAQ_DIR, `${faq}.md`))) {
      error('index.md', `there is no FAQ ${name}. See docs/GTN_FAQS.md to add one`, line);
    }
  }
  for (const file of guide.depends?.files ?? []) {
    const full = path.join(guide.dir, file.path);
    if (!fs.existsSync(full)) error('depends.yml', `${file.path} doesn't exist`);
    else if (sha256(full) !== file.sha256) {
      error('depends.yml', `${file.path} has changed. Raise its version, then run: pnpm deps:hash ${guide.slug}`);
    }
  }
  const dir = path.join(guide.dir, 'files');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (!listed.has(`files/${name}`)) warn(`files/${name}`, 'not listed in depends.yml');
  }
}

function checkMetadata(guide, { error, gap }, { topics, gtn }) {
  const { data } = guide;
  if (!topics.some((topic) => topic.slug === data.topic)) {
    error('index.md', `topic "${data.topic}" isn't in content/topics.yml (${topics.map((t) => t.slug).join(', ')})`);
  }
  for (const id of new Set([...data.maintainers, ...Object.values(data.contributions).flat()])) {
    if (!gtn.people[id]) error('index.md', `"${id}" isn't in data/gtn.json. Run: pnpm sync:gtn`);
  }
  const existing = listGuides();
  for (const item of [...data.requirements, ...data.follow_up_training]) {
    if (item.type === 'internal') {
      for (const name of item.tutorials ?? []) {
        const key = `${item.topic_name}/${name}`;
        if (!gtn.tutorials[key])
          error('index.md', `the GTN tutorial ${key} isn't in data/gtn.json. Run: pnpm sync:gtn`);
      }
    }
    if (item.type !== 'field_guide') continue;
    for (const slug of item.guides) {
      if (!existing.includes(slug)) gap(`the metadata points to the guide ${slug}, which doesn't exist`);
    }
  }
}

function checkSections(guide, { error }) {
  const headings = guide.page.headings.filter((h) => h.depth === 2).map((h) => straightQuotes(h.text));
  for (const name of [CONCLUDE, OWN_DATA]) {
    if (!headings.includes(name)) error('index.md', `add the section "## ${name}"`);
  }
  if (guide.page.steps.length === 0) error('index.md', 'the guide has no steps. See "Steps" in docs/CONTENT.md');
  else if (!guide.page.steps.some((step) => step.expected)) error('index.md', 'no step has an "Expected result" box');
  if (guide.data.guide_type === 'tutorial' && !guide.page.boxes.some((box) => box.kind === 'your-turn')) {
    error('index.md', `a tutorial ends "## ${OWN_DATA}" with a "Your turn" box`);
  }
}

const withoutSlash = (url) => url.replace(/\/$/, '');

function checkEvidence(guide, { error }) {
  const { depends, provenance, runs, page } = guide;
  const stepIds = new Set(page.steps.map((step) => step.id));
  const headings = page.headings.map((heading) => straightQuotes(heading.text));
  for (const server of depends?.servers ?? []) {
    const passed = runs.some(
      (run) => withoutSlash(run.galaxy.server) === withoutSlash(server.url) && run.result.startsWith('pass')
    );
    if (server.status === 'passed' && !passed) {
      error('depends.yml', `${server.name} is marked passed, but no run in provenance.yml passed there. Use expected`);
    }
  }
  for (const item of depends?.upstream ?? []) {
    if (item.status === 'released' && item.workaround) {
      error(
        'depends.yml',
        `"${item.title}" is released. Remove the advice "${item.workaround}" from the page, then set workaround to null`
      );
    }
    for (const id of item.affects) {
      if (!stepIds.has(id)) error('depends.yml', `"${item.title}" affects ${id}, which isn't on the page`);
    }
  }
  for (const claim of provenance?.claims ?? []) {
    if (!headings.includes(straightQuotes(claim.section))) {
      error(
        'provenance.yml',
        `the claim "${claim.text}" names the section "${claim.section}", which isn't on the page`
      );
    }
  }
  for (const review of provenance?.reviews ?? []) {
    if (!fs.existsSync(path.join(ROOT, review.report))) {
      error('provenance.yml', `the ${review.kind} review report ${review.report} doesn't exist`);
    }
  }
  for (const id of provenance?.runs ?? []) {
    const run = runs.find((r) => r.id === id);
    if (!run)
      error('provenance.yml', `run ${id}: runs/${guide.slug}/${id}/run.yml is missing, invalid, or has another id`);
    else if (run.guide !== guide.slug) error('provenance.yml', `run ${id} is for the guide ${run.guide}`);
  }
}

const PARTS = ['index.md', 'steps.yml', 'depends.yml', 'provenance.yml'];

/** What a page still needs before `draft: true` can go. */
function checkPublishing(guide, gap) {
  for (const file of PARTS) {
    const count = fs.readFileSync(path.join(guide.dir, file), 'utf8').match(/\bTODO\b/g)?.length;
    if (count) gap(`${file} still has ${count} TODO(s)`);
  }
  const { data, provenance, depends, runs } = guide;
  const newest = data.version_history[0]?.version;
  if (!newest) gap('version_history has no entry');
  if (data.maintainers.length === 0) gap('no person has agreed to maintain it (maintainers)');
  if (!provenance?.approval) gap('no maintainer has approved it (approval in provenance.yml)');
  else {
    const { by, version } = provenance.approval;
    if (!data.maintainers.includes(by)) gap(`it was approved by ${by}, who isn't a maintainer`);
    if (newest && version !== newest) gap(`version ${version} was approved, but the newest is ${newest}`);
  }
  if (!passingLiteralRun(runs)) {
    gap('the newest literal run on a released Galaxy must pass with every departure resolved, and none does');
  }
  if (!depends?.servers.some((server) => server.open_accounts && ['passed', 'expected'].includes(server.status))) {
    gap('no server open to ordinary accounts is marked passed or expected');
  }
}

/** Runs every rule on one loaded guide. `report(level, file, message, line?)`, level: error, warning or gap. */
export function checkGuide(guide, context, report) {
  const draft = guide.data?.draft ?? false;
  const at = (file) => path.join(guide.dir, file);
  const line = (n) => (n ? n + guide.offset : undefined);
  const to = {
    error: (file, message, n) => report('error', at(file), message, line(n)),
    warn: (file, message, n) => report('warning', at(file), message, line(n)),
    gap: (message) =>
      report(draft ? 'gap' : 'error', at('index.md'), draft ? message : `can't be published: ${message}`),
  };
  const records = { 'steps.yml': guide.steps, 'depends.yml': guide.depends, 'provenance.yml': guide.provenance };
  for (const [file, record] of Object.entries(records)) {
    if (record && record.guide !== guide.slug) {
      to.error(file, `guide is "${record.guide}" but the folder is "${guide.slug}"`);
    }
  }
  if (!guide.page) return;
  for (const problem of guide.page.problems) to.error('index.md', problem.message, problem.line);
  for (const { message, line: n } of proseProblems(guide.page.tree)) {
    to.warn('index.md', `${message}. See skills/shared/writing.md`, n);
  }
  checkSteps(guide, to.error);
  checkImages(guide, to);
  checkLinks(guide, to);
  checkMetadata(guide, to, context);
  checkSections(guide, to);
  checkEvidence(guide, to);
  checkPublishing(guide, to.gap);
}
