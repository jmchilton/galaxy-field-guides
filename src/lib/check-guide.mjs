/** The rules in docs/CONTENT.md that need more than one file to check. */
import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { REVIEW_KINDS } from '../../schemas/guide.mjs';
import { SITE } from '../site.config.mjs';
import { sha256 } from './fingerprint.mjs';
import { folders, listGuides } from './guides.mjs';
import { FAQ_DIR, ROOT } from './paths.mjs';
import { proseProblems } from './prose.mjs';
import {
  NEEDED_REVIEWS,
  guideApprovalProblems,
  isCurrent,
  isEligible,
  isExplored,
  literalRun,
  newestReview,
  reportName,
  serverStatus,
} from './status.mjs';
import { checkStepRuns } from './step-runs.mjs';
import { atLeast } from './versions.mjs';
import { resultFile, testProblem, workflowTools } from './workflow.mjs';

const CONCLUDE = "What you can and can't conclude";
const OWN_DATA = 'Use your own data';

const straightQuotes = (text) => text.replaceAll('’', "'");
const labelName = (label) => (typeof label === 'string' ? label : label.name);
const sameList = (a, b) => a.length === b.length && a.every((item, i) => item === b[i]);
const show = (list) => (list.length ? list.map((item) => `"${item}"`).join(', ') : 'nothing');

/**
 * The step records a page implies, in the shape of steps.yml. Keeps from `existing` what the page can't say: which labels
 * are icons, and what a step runs.
 */
export function stepRecords(page, existing) {
  const icons = new Set(
    (existing?.steps ?? []).flatMap((step) =>
      step.labels.filter((label) => typeof label === 'object').map((label) => `${step.id} ${label.name}`)
    )
  );
  const runs = new Map((existing?.steps ?? []).map((step) => [step.id, step.runs]));
  return page.steps.map((step) => ({
    id: step.id,
    labels: step.labels.map((name) => (icons.has(`${step.id} ${name}`) ? { name, icon: true } : name)),
    expected: step.expected,
    screenshot: step.images[0] ? path.basename(step.images[0].url) : null,
    ...(runs.get(step.id) && { runs: runs.get(step.id) }),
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

/** Agents, organisations and grants can't answer for a page or judge it as an expert. */
export function personProblem(id, gtn, role) {
  const entry = gtn.people[id];
  if (!entry) return `"${id}" isn't in data/gtn.json. Run: pnpm sync:gtn`;
  return entry.kind === 'person'
    ? null
    : `"${id}" is ${entry.kind === 'grant' ? 'a grant' : 'an organisation'}. ${role} must be a person`;
}

function checkNames({ data, provenance }, error, gtn) {
  const person = (file, id, role) => {
    const problem = personProblem(id, gtn, role);
    if (problem) error(file, problem);
  };
  for (const id of data.maintainers) person('index.md', id, 'A maintainer');
  for (const id of data.contributions.reviewing ?? []) person('index.md', id, 'A reviewer');
  if (provenance?.approval) person('provenance.yml', provenance.approval.by, 'The approver');
  for (const { reviewer } of provenance?.reviews ?? []) {
    if ('person' in reviewer) person('provenance.yml', reviewer.person, 'A reviewer');
  }
  for (const id of new Set(Object.values(data.contributions).flat())) {
    if (!gtn.people[id]) error('index.md', `"${id}" isn't in data/gtn.json. Run: pnpm sync:gtn`);
  }
  for (const id of data.contributions.funding ?? []) {
    if (gtn.people[id]?.kind === 'person')
      error('index.md', `"${id}" is a person. Funding comes from an organisation or a grant`);
  }
}

function checkMetadata(guide, { error, gap }, { topics, gtn }) {
  const { data } = guide;
  if (!topics.some((topic) => topic.slug === data.topic)) {
    error('index.md', `topic "${data.topic}" isn't in content/topics.yml (${topics.map((t) => t.slug).join(', ')})`);
  }
  checkNames(guide, error, gtn);
  const first = data.version_history.at(-1)?.date;
  if (!data.draft && first && data.date !== first) {
    error('index.md', `date is ${data.date}, but the first version is from ${first}. Use the same date`);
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

function checkDepends({ slug, dir, depends, page }, { error }) {
  if (!depends) return;
  const stepIds = new Set(page.steps.map((step) => step.id));
  const minimum = depends.galaxy.minimum;
  const tools = new Map(depends.tools.map((tool) => [tool.id, tool.version]));
  for (const server of depends.servers) {
    if (server.status === 'expected' && !(server.galaxy_version && atLeast(server.galaxy_version, minimum))) {
      const has = server.galaxy_version ? `runs ${server.galaxy_version}` : 'has no galaxy_version';
      error('depends.yml', `${server.name} is marked expected but ${has}, and the guide needs ${minimum}`);
    }
    for (const { id } of server.tools ?? []) {
      if (!tools.has(id)) error('depends.yml', `${server.name} has its own version of ${id}, which isn't under tools`);
    }
  }
  for (const item of depends.upstream) {
    const readersHaveIt = item.fixed_in ? atLeast(minimum, item.fixed_in) : item.status === 'released';
    if (item.workaround && readersHaveIt) {
      error(
        'depends.yml',
        `every reader has the fix for "${item.title}". Remove the advice "${item.workaround}" from the page, then set workaround to null`
      );
    }
    for (const id of item.affects) {
      if (!stepIds.has(id)) error('depends.yml', `"${item.title}" affects ${id}, which isn't on the page`);
    }
  }
  for (const workflow of depends.workflows) {
    const fail = (message) => error('depends.yml', `the workflow "${workflow.name}" ${message}`);
    if (workflow.test) {
      const test = path.join(ROOT, workflow.test);
      const problem = fs.existsSync(test) ? testProblem(test) : "doesn't exist";
      if (problem) fail(`has a test that can't show anything: ${workflow.test} ${problem}`);
    }
    if (workflow.url && !/[0-9a-f]{7,40}/.test(workflow.url)) {
      fail('can change without notice. Use an address that names a commit');
    }
    if (!workflow.path) continue;
    const file = depends.files.find((entry) => entry.path === workflow.path);
    if (!file) {
      fail(`is kept with the guide, so list ${workflow.path} under files too. Then run: pnpm deps:hash ${slug}`);
      continue;
    }
    if (file.version !== workflow.version) fail(`is version ${workflow.version}, but files says ${file.version}`);
    if (!fs.existsSync(path.join(dir, workflow.path))) continue;
    try {
      for (const { id, version } of workflowTools(path.join(dir, workflow.path))) {
        if (tools.get(id) !== version)
          fail(`uses ${id} ${version}, but tools says ${tools.get(id) ?? 'nothing about it'}`);
      }
    } catch (problem) {
      fail(`can't be read: ${workflow.path} ${problem.message.split('\n')[0]}`);
    }
  }
}

function checkRuns(guide, { error }) {
  const { slug, depends, provenance, runs } = guide;
  if (!provenance) return;
  for (const id of folders(path.join(ROOT, 'runs', slug))) {
    if (id !== 'reviews' && !provenance.runs.includes(id)) {
      error('provenance.yml', `runs/${slug}/${id} isn't listed under runs. List every run, also one that failed`);
    }
  }
  for (const run of runs) {
    const { id } = run;
    if (run.guide !== slug) error('provenance.yml', `run ${id} is for the guide ${run.guide}`);
    if (run.kind !== 'exploratory' && run.result.startsWith('pass') && !run.saved_state) {
      error('provenance.yml', `run ${id} passed, but runs/${slug}/${id}/state.json is missing, so nobody can check it`);
    }
    if (!depends || run.kind === 'exploratory' || !isCurrent(guide, run)) continue;
    // The page promises these versions, and Galaxy swaps versions without saying so
    const server = depends.servers.find(({ url }) => withoutSlash(url) === withoutSlash(run.galaxy.server));
    const used = [
      ...run.tools.map((tool) => ({
        ...tool,
        wanted: (server?.tools ?? []).concat(depends.tools).find(({ id: other }) => other === tool.id)?.version,
      })),
      // A workflow that depends.yml doesn't list is one that the reader makes. See docs/CONTENT.md
      ...run.workflows.flatMap(({ name, version }) => {
        const listed = depends.workflows.find((workflow) => workflow.name === name);
        return listed ? [{ id: name, version, wanted: listed.version }] : [];
      }),
    ];
    for (const { id: name, version, wanted } of used) {
      if (version !== wanted) {
        error('provenance.yml', `run ${id} used ${name} ${version}, but depends.yml has ${wanted ?? 'no such entry'}`);
      }
    }
  }
}

function checkEvidence({ slug, page, provenance }, { error, gap }) {
  if (!provenance) return;
  const headings = page.headings.map((heading) => straightQuotes(heading.text));
  for (const claim of provenance.claims) {
    if (!headings.includes(straightQuotes(claim.section))) {
      error(
        'provenance.yml',
        `the claim "${claim.text}" names the section "${claim.section}", which isn't on the page`
      );
    }
  }
  const sources = provenance.sources.map((source) => source.url);
  for (const { text: claim, support } of provenance.claims) {
    if (support.every(({ kind }) => kind === 'assumption')) gap(`the claim "${claim}" rests on assumptions alone`);
    for (const { kind, evidence } of support) {
      const files = evidence.match(/\b(runs|evals|content)\/[\w./-]*\w/g) ?? [];
      const isReal = files.length > 0 && files.every((file) => fs.existsSync(path.join(ROOT, file)));
      if (kind === 'output' && !isReal) {
        gap(`the evidence for "${claim}" has to name a file of the run, such as runs/${slug}/<run>/state.json`);
      }
      if (kind === 'source' && !isReal && !sources.some((url) => evidence.includes(url))) {
        gap(`the evidence for "${claim}" has to name an address under sources, or a file here`);
      }
    }
  }
  const reports = provenance.reviews.map(({ report }) => report);
  for (const report of new Set(reports.filter((item, index) => reports.indexOf(item) !== index))) {
    error('provenance.yml', `two reviews point to ${report}. Give each its own report`);
  }
  for (const { kind, date, report, catch_rate: rate, sources_read: read = [] } of provenance.reviews) {
    const name = reportName(report);
    if (name?.date !== date || name.kind !== kind) {
      error(
        'provenance.yml',
        `the ${kind} review of ${date} needs a report named ${date}-${kind}-<number>.md, not ${report}`
      );
    }
    for (const file of [report, rate?.evidence]) {
      if (file && !fs.existsSync(path.join(ROOT, file))) {
        error('provenance.yml', `the ${kind} review points to ${file}, which doesn't exist`);
      }
    }
    for (const url of read) {
      if (!sources.includes(url)) error('provenance.yml', `the ${kind} review read ${url}, which isn't under sources`);
    }
  }
}

const PARTS = ['index.md', 'steps.yml', 'depends.yml', 'provenance.yml'];

const LITERAL_GAPS = {
  none: 'no agent has followed the page on a Galaxy that readers have (a literal run)',
  earlier: 'the steps, files or tools have changed since the newest literal run',
  failed: 'the newest literal run did not pass',
  departures:
    'the newest literal run found mistakes in the page or in Galaxy. Fix them, then have a new reader follow it',
};

function checkReviews(guide, gap) {
  for (const kind of REVIEW_KINDS) {
    const newest = newestReview(guide, kind);
    if (newest && newest.review.result !== 'approved') gap(`the newest ${kind} review asks for changes`);
    else if (!NEEDED_REVIEWS.includes(kind)) continue;
    else if (!newest) gap(`it has no ${kind} review`);
    else if (!newest.current) gap(`the page has changed since the newest ${kind} review`);
  }
}

/** The same rules for a guide and a pathway. */
export function checkApproval(maintainers, problems, gap) {
  if (maintainers.length === 0) gap('no person has agreed to maintain it (maintainers)');
  for (const problem of problems) gap(problem);
}

/** The runs, the reviews and the approval. */
function checkRelease(guide, gap) {
  const { data, provenance, runs } = guide;
  for (const run of runs) {
    if (JSON.stringify(run).includes('TODO')) gap(`runs/${guide.slug}/${run.id}/run.yml still has a TODO`);
    if (run.departures.some((departure) => !departure.resolved)) gap(`run ${run.id} has an unresolved departure`);
  }
  const literal = literalRun(guide);
  // A run that can't be read was reported already, and nobody knows what it shows
  if (runs.length === provenance.runs.length) {
    if (!isExplored(guide)) {
      gap('no exploratory run passed on a released Galaxy without extra fixes, with its state saved');
    }
    if (literal.verdict !== 'passed') gap(LITERAL_GAPS[literal.verdict]);
  }
  checkReviews(guide, gap);
  checkApproval(data.maintainers, guideApprovalProblems(guide), gap);
}

/** What a page still needs before `draft: true` can go. */
function checkPublishing(guide, gap) {
  for (const file of PARTS) {
    const count = fs.readFileSync(path.join(guide.dir, file), 'utf8').match(/\bTODO\b/g)?.length;
    if (count) gap(`${file} still has ${count} TODO(s)`);
  }
  const { data, provenance, depends } = guide;
  if (SITE.idAuthorityIsPlaceholder) {
    gap('feed entries need a permanent ID. Set idAuthority in src/site.config.mjs to a domain the project owns');
  }

  for (const name of ['checks.py', 'test_checks.py']) {
    if (!fs.existsSync(path.join(ROOT, 'evals', guide.slug, name))) gap(`evals/${guide.slug}/${name} doesn't exist`);
  }

  const newest = data.version_history[0]?.version;
  if (!newest) gap('version_history has no entry');
  if (provenance) checkRelease(guide, gap);

  const open = (depends?.servers ?? []).filter((server) => server.open_accounts);
  if (!open.some((server) => ['passed', 'expected'].includes(serverStatus(guide, server)))) {
    gap('no server open to ordinary accounts is marked expected, and no agent finished on one');
  }
  for (const workflow of depends?.workflows ?? []) {
    const problem = workflowTestGap(guide, workflow);
    if (problem) gap(`the workflow "${workflow.name}" ${problem}`);
  }
}

/** Whether the tests passed on exactly this workflow, on a Galaxy that readers have. */
function workflowTestGap(guide, { path: file, url, test }) {
  if (!test) return 'has no test';
  const recorded = path.join(ROOT, resultFile(test));
  const command = `Run pnpm test:workflow ${guide.slug}`;
  if (!fs.existsSync(recorded)) return `was never tested. ${command}`;
  const result = JSON.parse(fs.readFileSync(recorded, 'utf8'));
  const same = file ? result.workflow_sha256 === hashOf(path.join(guide.dir, file)) : result.source === url;
  if (!same || result.test_sha256 !== hashOf(path.join(ROOT, test))) return `or its test changed since. ${command}`;
  if (!isEligible(guide, { galaxy: { patches: [], ...result.galaxy } }))
    return `was tested on another Galaxy. ${command}`;
  return result.tests.length && result.tests.every(({ status }) => status === 'success') ? null : 'failed its test';
}

const hashOf = (file) => (fs.existsSync(file) ? sha256(file) : null);

/** Runs every rule on one loaded guide. `report(level, file, message, line?)`, level: error, warning or gap. */
export function checkGuide(guide, context, report) {
  const draft = guide.data?.draft ?? true;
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
  checkStepRuns(guide, to);
  checkImages(guide, to);
  checkLinks(guide, to);
  checkMetadata(guide, to, context);
  checkSections(guide, to);
  checkDepends(guide, to);
  checkRuns(guide, to);
  checkEvidence(guide, to);
  checkPublishing(guide, to.gap);
}
