/** Plants one mistake at a time in the sample guide and checks that `pnpm validate` finds it and says what to do. */
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { parse, stringify } from 'yaml';
import { refresh } from '../refresh-fixtures.mjs';

const FIXTURES = path.resolve('tests/fixtures');
const GUIDE = 'content/guides/sample-guide';
const temporary = [];
afterAll(() => temporary.forEach((dir) => fs.rmSync(dir, { recursive: true })));

function copyFixtures() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guides-'));
  temporary.push(root);
  fs.cpSync(FIXTURES, root, { recursive: true });
  return root;
}

const validate = (root, env = {}, slugs = ['sample-guide']) =>
  new Promise((resolve) => {
    execFile(
      'node',
      ['scripts/validate.mjs', ...slugs],
      { env: { ...process.env, FIELD_GUIDES_ROOT: root, ...env } },
      (error, stdout, stderr) => resolve({ failed: Boolean(error), output: stdout + stderr })
    );
  });

function edit(root, file, from, to) {
  const target = path.join(root, file);
  const text = fs.readFileSync(target, 'utf8');
  if (!text.includes(from)) throw new Error(`${file} has no "${from}"`);
  fs.writeFileSync(
    target,
    text.replace(from, () => to)
  );
}

test('the sample guide is valid', async () => {
  const { failed, output } = await validate(FIXTURES);
  expect(output).toContain('0 error(s), 0 warning(s)');
  expect(failed).toBe(false);
});

const page = `${GUIDE}/index.md`;
const FAULTS = [
  // Frontmatter
  ['an unknown field', page, 'level: Introductory', 'level: Introductory\nauthor: someone', 'author'],
  ['a wrong level', page, 'level: Introductory', 'level: Easy', 'level'],
  ['an impossible date', page, 'date: 2026-12-03', 'date: 2026-13-01', 'not a real date'],
  ['a topic nobody defined', page, 'topic: galaxy-interface', 'topic: cooking', "isn't in content/topics.yml"],
  ['an unknown person', page, 'maintainers: [fixture-person]', 'maintainers: [nobody]', 'pnpm sync:gtn'],
  ['broken YAML', page, 'tags: [upload', 'tags: [upload]]', 'not valid YAML'],
  // Steps
  ['a duplicate step ID', page, 'id="s2.2"', 'id="s2.1"', 'is used twice'],
  ['a step under the wrong heading', page, 'id="s1.1"', 'id="s3.1"', 'must start with "3. "'],
  ['a renamed button', page, 'click **Upload**', 'click **Import**', 'pnpm steps sample-guide --write'],
  ['a changed expected result', page, 'with 5 lines', 'with 6 lines', 'the page says'],
  // What a step runs
  ['a tool nobody listed', `${GUIDE}/steps.yml`, 'tool: sort1', 'tool: sort2', "sort2, which depends.yml doesn't list"],
  [
    'a setting nobody chose',
    `${GUIDE}/steps.yml`,
    'column: 2',
    'column: 1',
    'literal-2/state.json: column was "2", not 1',
  ],
  [
    'a file the page never names',
    `${GUIDE}/steps.yml`,
    'input: fruit.tsv',
    'input: nuts.tsv',
    `"nuts.tsv", which isn't on the page`,
  ],
  [
    'a result of no step',
    `${GUIDE}/steps.yml`,
    'input: fruit.tsv',
    'input: { step: s2.1 }',
    'no earlier step with runs',
  ],
  [
    'a tool and a workflow',
    `${GUIDE}/steps.yml`,
    'tool: sort1',
    'tool: sort1\n      workflow: Sort fruit',
    'either a tool or a workflow',
  ],
  [
    'a typed value not on the page',
    `${GUIDE}/steps.yml`,
    'order: DESC',
    "order: 'c2 > 9'",
    'no step on the page has it in code or bold',
  ],
  [
    'a setting that the record leaves out',
    page,
    '   - The order is descending.',
    '   - **with flavor**: `9`',
    'no setting 9, but the page asks for it under "with flavor"',
  ],

  // Boxes
  ['an unknown box', page, '**Tip:**', '**Hint:**', 'unknown box label "Hint:"'],
  ['a mistake without a recovery', page, '**Recovery:**', 'Then', '**Recovery:**'],
  ['a question without a solution', page, '<summary>Solution</summary>', '<summary>Answer</summary>', 'Solution'],
  ['a tutorial without a task', page, '**Your turn:**', '**Tip:**', '"Your turn" box'],
  ['a missing section', page, "## What you can and can't conclude", '## Limits', "What you can and can't conclude"],
  // Links, files, images
  ['short alt text', page, '![The history panel with one green dataset named fruit.tsv]', '![history]', 'alt text'],
  ['a missing image', page, 'images/s1.2-history.png', 'images/s1.2-other.png', 'is missing'],
  ['a badly named image', page, 'images/s1.2-history.png', 'images/history.png', 'must be named s1.2-'],
  ['a broken anchor', page, '[fruit.tsv](files/fruit.tsv)', '[step nine](#s9.9)', 'there is no #s9.9'],
  ['a missing file', page, '(files/fruit.tsv)', '(files/other.tsv)', "files/other.tsv doesn't exist"],
  ['a vague link', page, '[fruit.tsv](files/fruit.tsv)', '[here](https://example.org/)', "doesn't say where it goes"],
  [
    'a bare address',
    page,
    'Any table with numbers',
    'See https://example.org/x. Any table with numbers',
    'not as a bare address',
  ],
  ['a missing FAQ', page, 'gtn-faqs/sample_faq', 'gtn-faqs/other_faq', 'docs/GTN_FAQS.md'],
  ['HTML the hub would mangle', page, '## 2. Sort it', '## 2. Sort it\n\n<div>hello</div>', "<div> isn't allowed"],
  ['braces MDX would run', page, 'Mango is the heaviest', '{Mango} is the heaviest', 'MDX'],
  ['a changed download', `${GUIDE}/files/fruit.tsv`, 'mango', 'melon', 'pnpm deps:hash sample-guide'],
  // Records
  [
    'a claim about a missing section',
    `${GUIDE}/provenance.yml`,
    'section: What you',
    'section: Where you',
    "isn't on the page",
  ],
  [
    'a claim with no support',
    `${GUIDE}/provenance.yml`,
    'evidence: The five weights',
    'evidence: none #',
    'say what supports',
  ],
  [
    'a missing review report',
    `${GUIDE}/provenance.yml`,
    'report: runs/sample-guide/reviews/2026-12-02-science.md',
    'report: runs/sample-guide/reviews/none.md',
    "none.md, which doesn't exist",
  ],
  [
    'a report of another day',
    `${GUIDE}/provenance.yml`,
    '    date: 2026-12-02\n    result: approved\n    report: runs/sample-guide/reviews/2026-12-02-science.md',
    '    date: 2026-12-01\n    result: approved\n    report: runs/sample-guide/reviews/2026-12-02-science.md',
    'needs a report named 2026-12-01-science-<number>.md',
  ],
  [
    'a report of another kind',
    `${GUIDE}/provenance.yml`,
    '  - kind: teaching',
    '  - kind: accessibility',
    'needs a report named 2026-12-02-accessibility-<number>.md',
  ],
  [
    'two reviews with one report',
    `${GUIDE}/provenance.yml`,
    'reviews/2026-12-02-galaxy.md',
    'reviews/2026-12-02-science.md',
    'Give each its own report',
  ],
  ['a missing draft field', page, 'draft: false\n', '', 'write draft: true, or draft: false'],
];

test.concurrent.each(FAULTS)('finds %s', async (_, file, from, to, message) => {
  const root = copyFixtures();
  edit(root, file, from, to);
  const { failed, output } = await validate(root);
  expect(output).toContain(message);
  expect(failed).toBe(true);
});

const RUNS = 'runs/sample-guide';
const provenance = `${GUIDE}/provenance.yml`;
const depends = `${GUIDE}/depends.yml`;
const run = (id) => `${RUNS}/${id}/run.yml`;
const LITERAL = run('2026-12-02-literal-2');
const science = '  - kind: science\n';

/** Copies a run under a new ID, changed and with the current fingerprint. Listed first, so the order can't help. */
function addRun(root, from, id, changes = {}, { listed = true } = {}) {
  fs.mkdirSync(path.join(root, RUNS, id));
  const text = fs.readFileSync(path.join(root, run(from)), 'utf8');
  const record = { ...parse(text), id, date: id.slice(0, 10), ...changes };
  fs.writeFileSync(path.join(root, run(id)), stringify(record));
  if (listed) edit(root, provenance, 'runs: [', `runs: [${id}, `);
}

function addReview(root, { number = 2, ...review }) {
  const file = path.join(root, provenance);
  const record = parse(fs.readFileSync(file, 'utf8'));
  const base = record.reviews.find((r) => r.kind === review.kind) ?? record.reviews[0];
  const { date } = { ...base, ...review };
  const report = `runs/sample-guide/reviews/${date}-${review.kind}-${number}.md`;
  fs.writeFileSync(path.join(root, report), 'Made up for the tests.\n');
  record.reviews.push({ ...base, report, ...review });
  record.approval.date = '2026-12-20';
  fs.writeFileSync(file, stringify(record));
}
const changesRequested = { result: 'changes-requested', date: '2026-12-10' };
const allNew = ['steps', 'page', 'release'];

// An approval covers the runs and reviews too, so each row gets a new one, unless it says otherwise
const renew = (root, names) => refresh(root, names.length ? names : ['release']);

/**
 * Rules about evidence: what is broken, how, which evidence is then renewed (so that only this rule can fail),
 * and the one error expected.
 */
const EVIDENCE = [
  // Evidence belongs to one version of the page
  [
    'a step changed after the run',
    (r) => edit(r, page, 'choose `2`', 'choose `1`'),
    ['page', 'release'],
    'changed since the newest literal run',
  ],
  [
    'a warning in a step removed after the run',
    (r) => edit(r, page, '   > **Warning:** An alphabetical sort puts 90 above 200, with no message.\n', ''),
    ['page', 'release'],
    'changed since the newest literal run',
  ],
  [
    'a tool version changed after the run',
    (r) => edit(r, depends, '0.1.0+galaxy1', '0.2.0+galaxy1'),
    ['page', 'release'],
    'changed since the newest literal run',
  ],
  [
    'a newer Galaxy needed than the run used',
    (r) => {
      edit(r, depends, 'minimum: "26.2"', 'minimum: "26.3"');
      edit(r, depends, 'galaxy_version: 26.2.0', 'galaxy_version: 26.3.0');
    },
    allNew,
    'no agent has followed the page',
    2,
  ],
  [
    'a conclusion changed after the reviews',
    (r) => edit(r, page, 'heaviest fruit in this table.', 'heaviest fruit in the world.'),
    ['release'],
    'changed since the newest science review',
    2,
  ],
  [
    'a page changed after approval',
    (r) => edit(r, provenance, 'kind: independent', 'kind: assumption'),
    ['page'],
    'it has changed since it was approved',
  ],
  [
    'a maintainer added after approval',
    (r) => edit(r, page, 'maintainers: [fixture-person]', 'maintainers: [fixture-person, fixture-tester]'),
    ['page'],
    'it has changed since it was approved',
  ],
  [
    'evidence swapped after approval',
    (r) => edit(r, LITERAL, 'summary: Made up for the tests.', 'summary: Something else happened.'),
    ['page'],
    'the literal run or a review has',
  ],
  [
    'a result that names no file of a run',
    (r) => edit(r, provenance, 'evidence: runs/sample-guide/2026-12-01-explore-1/state.json. The', 'evidence: The'),
    ['page', 'release'],
    'has to name a file of the run',
  ],
  [
    'a result in a file that is not there',
    (r) => edit(r, provenance, '2026-12-01-explore-1/state.json. The', '2026-12-01-explore-9/state.json. The'),
    ['page', 'release'],
    'has to name a file of the run',
  ],
  [
    'a source that is not listed',
    (r) => edit(r, provenance, 'kind: independent', 'kind: source'),
    ['page', 'release'],
    'has to name an address under sources',
  ],
  [
    'a claim that rests on assumptions',
    (r) => {
      edit(r, provenance, 'kind: independent', 'kind: assumption');
      edit(r, provenance, 'kind: output', 'kind: assumption');
    },
    ['page', 'release'],
    'rests on assumptions alone',
  ],
  [
    'an approval of an older version',
    (r) => edit(r, provenance, 'version: "1.0", fingerprint', 'version: "0.9", fingerprint'),
    allNew,
    'version 0.9 was approved',
  ],
  [
    'an approval older than the evidence',
    (r) => edit(r, provenance, 'date: 2026-12-03, version', 'date: 2026-12-01, version'),
    allNew,
    'before the newest run or review',
  ],

  // The newest evidence wins
  [
    'a failed run later that day',
    (r) => addRun(r, '2026-12-02-literal-2', '2026-12-02-literal-10', { result: 'fail' }),
    [],
    'did not pass',
    2, // That server no longer counts either
  ],
  [
    'a run nobody listed',
    (r) => addRun(r, '2026-12-02-literal-2', '2026-12-05-literal-1', { result: 'fail' }, { listed: false }),
    [],
    "isn't listed under runs",
  ],
  [
    'a listed run that is missing',
    (r) => edit(r, provenance, 'runs: [', 'runs: [2026-12-02-literal-3, '),
    [],
    'missing file',
  ],
  [
    'an objection after an approval',
    (r) => addReview(r, { kind: 'science', ...changesRequested }),
    [],
    'the newest science review asks for changes',
  ],
  [
    'an objection on the same day',
    (r) => addReview(r, { kind: 'galaxy', result: 'changes-requested' }),
    [],
    'the newest galaxy review asks for changes',
  ],
  [
    'an objection in a review that is not required',
    (r) => addReview(r, { kind: 'accessibility', ...changesRequested }),
    [],
    'accessibility review asks for changes',
  ],
  [
    'an expert who objects',
    (r) =>
      addReview(r, {
        kind: 'expert',
        reviewer: { person: 'fixture-tester' },
        sources_read: ['https://example.org/fruit'],
        ...changesRequested,
      }),
    [],
    'the newest expert review asks for changes',
  ],

  // What a literal run must show
  [
    'a mistake in the page that was fixed without a new run',
    (r) =>
      edit(r, LITERAL, 'result: pass\n', 'result: pass-with-departures\n') ??
      edit(
        r,
        LITERAL,
        'departures: []',
        'departures: [{step: s2.2, printed: a, happened: b, class: guide, resolved: true, resolution: Fixed}]'
      ),
    [],
    'found mistakes in the page',
  ],
  [
    'a departure nobody explained',
    (r) =>
      edit(r, LITERAL, 'result: pass\n', 'result: pass-with-departures\n') ??
      edit(
        r,
        LITERAL,
        'departures: []',
        'departures: [{step: s2.2, printed: a, happened: b, class: agent, resolved: false, resolution: null}]'
      ),
    [],
    'has an unresolved departure',
    2,
  ],
  [
    'a run with unreleased fixes',
    (r) =>
      edit(
        r,
        LITERAL,
        'server: https://galaxy.example.org}',
        'server: https://galaxy.example.org, patches: [{branch: fix, commit: abcdef1}]}'
      ),
    [],
    'changed since the newest literal run',
  ],
  [
    'a run on a version before its first release',
    (r) => edit(r, LITERAL, 'version: 26.2.0', 'version: 26.3.dev0'),
    [],
    'changed since the newest literal run',
  ],
  [
    'a run on a version before its first release, with three numbers',
    (r) => edit(r, LITERAL, 'version: 26.2.0', 'version: 26.3.0.dev0'),
    [],
    'changed since the newest literal run',
  ],
  [
    'a run on an old Galaxy',
    (r) => edit(r, LITERAL, 'version: 26.2.0', 'version: 24.0.0'),
    [],
    'changed since the newest literal run',
  ],
  [
    'a passing run that checked nothing',
    (r) =>
      edit(
        r,
        LITERAL,
        '  - {check: the sorted dataset starts with mango, passed: true}\n  - {check: all five fruits are there, passed: true}',
        '  []'
      ),
    [],
    'grade the saved state',
  ],
  [
    'a literal run without a browser',
    (r) => edit(r, LITERAL, 'access: [rendered-page, guide-files, browser]', 'access: [guide-files]'),
    [],
    'access lacks rendered-page, browser',
  ],
  [
    'a literal run graded on a part of the page',
    (r) => edit(r, LITERAL, 'departures: []', 'graded_with: [--stage, sorting]\ndepartures: []'),
    [],
    'also the final task',
  ],
  [
    'a passing run without its saved state',
    (r) => fs.rmSync(path.join(r, path.dirname(LITERAL), 'state.json')),
    [],
    'state.json is missing, so nobody can check it',
    2, // and nothing shows what the steps ran
  ],
  [
    'a guide without tests of its checker',
    (r) => fs.rmSync(path.join(r, 'evals/sample-guide/test_checks.py')),
    [],
    "test_checks.py doesn't exist",
  ],
  [
    'a run with another tool version',
    (r) => edit(r, LITERAL, 'version: 1.2.0', 'version: 1.1.0'),
    [],
    'used sort1 1.1.0, but depends.yml has 1.2.0',
  ],
  [
    'a run whose ID hides its date',
    (r) => edit(r, LITERAL, 'date: 2026-12-02', 'date: 2026-12-01'),
    [],
    'call this run 2026-12-01-literal-<number>',
  ],
  ['a run in the future', (r) => addRun(r, '2026-12-02-literal-2', '2098-12-02-literal-1'), [], 'in the future'],
  [
    'no exploratory run',
    (r) => edit(r, run('2026-12-01-explore-1'), 'result: pass', 'result: blocked'),
    [],
    'no exploratory run passed',
  ],
  [
    'only an experiment on a Galaxy with extra fixes',
    (r) =>
      edit(
        r,
        run('2026-12-01-explore-1'),
        'server: local}',
        'server: local, patches: [{branch: fix, commit: abcdef1}]}'
      ),
    [],
    'no exploratory run passed',
  ],
  [
    'an exploratory run without its saved state',
    (r) => fs.rmSync(path.join(r, 'runs/sample-guide/2026-12-01-explore-1/state.json')),
    [],
    'no exploratory run passed',
    2, // A claim names that file
  ],

  // Reviews
  [
    'a missing science review',
    (r) => edit(r, provenance, science, '  - kind: accessibility\n'),
    [],
    'it has no science review',
    2, // Its report is named after the other kind
  ],
  [
    'a missing Galaxy review',
    (r) => edit(r, provenance, '  - kind: galaxy\n', '  - kind: accessibility\n'),
    [],
    'it has no galaxy review',
    2,
  ],
  [
    'an expert who read nothing',
    (r) => addReview(r, { kind: 'expert', reviewer: { person: 'fixture-tester' } }),
    [],
    'sources_read',
  ],
  [
    'a catch rate without evidence',
    (r) => edit(r, provenance, 'false_alarms: 1, evidence: runs/', 'false_alarms: 1, evidence: evals/'),
    [],
    "which doesn't exist",
  ],

  // People
  [
    'no maintainer',
    (r) => edit(r, page, 'maintainers: [fixture-person]', 'maintainers: []'),
    allNew,
    "who isn't a maintainer",
    2,
  ],
  [
    'an organisation as maintainer',
    (r) => edit(r, page, 'maintainers: [fixture-person]', 'maintainers: [fixture-person, fixture-institute]'),
    allNew,
    '"fixture-institute" is an organisation. A maintainer must be a person',
  ],
  [
    'a grant as reviewer',
    (r) => addReview(r, { kind: 'accessibility', reviewer: { person: 'fixture-grant' } }),
    [],
    'A reviewer must be a person',
  ],
  [
    'a reviewer nobody knows',
    (r) => addReview(r, { kind: 'accessibility', reviewer: { person: 'nobody-at-all' } }),
    [],
    'pnpm sync:gtn',
  ],
  [
    'a person as funder',
    (r) => edit(r, page, 'funding: [fixture-grant', 'funding: [fixture-tester, fixture-grant'),
    allNew,
    'Funding comes from',
  ],

  // Versions
  [
    'a new version at the end of the list',
    (r) =>
      edit(
        r,
        page,
        '    summary: First version\n',
        '    summary: First version\n  - version: "2.0"\n    date: 2026-12-10\n    change: major\n    summary: More\n'
      ),
    allNew,
    'put the newest version first',
    3,
  ],
  [
    'the same version twice',
    (r) =>
      edit(
        r,
        page,
        'version_history:\n',
        'version_history:\n  - version: "1.0"\n    date: 2026-12-10\n    change: major\n    summary: More\n'
      ),
    allNew,
    'version 1.0 is listed twice',
  ],
  [
    'a first date that differs',
    (r) => edit(r, page, '\ndate: 2026-12-03', '\ndate: 2026-12-01'),
    allNew,
    'Use the same date',
  ],

  // What the guide depends on
  [
    'an expected server that is too old',
    (r) => edit(r, depends, 'galaxy_version: 26.2.0', 'galaxy_version: 25.0.4'),
    [],
    'marked expected but runs 25.0.4',
  ],
  [
    'a server version of an unknown tool',
    (r) =>
      edit(
        r,
        depends,
        '    open_accounts: true\n',
        '    open_accounts: true\n    tools: [{ id: other, version: "1" }]\n'
      ),
    allNew,
    "which isn't under tools",
  ],
  [
    'advice that every reader can do without',
    (r) =>
      edit(
        r,
        depends,
        'upstream: []',
        'upstream: [{url: https://example.org/1, kind: bug, title: A bug, status: merged, fixed_in: "26.2", version: "26.1", owner: x, checked: 2026-12-01, affects: [], workaround: Do this}]'
      ),
    allNew,
    'every reader has the fix',
  ],
  [
    'a server nobody can join',
    (r) => edit(r, depends, 'open_accounts: true', 'open_accounts: false'),
    allNew,
    'no server open to ordinary accounts',
  ],
];

test.concurrent.each(EVIDENCE)('refuses to publish with %s', async (_, change, renewed, message, errors = 1) => {
  const root = copyFixtures();
  change(root);
  renew(root, renewed);
  const { failed, output } = await validate(root);
  expect(output).toContain(message);
  // Nothing else is wrong, so the rule under test did the work
  expect(output).toContain(`${errors} error(s)`);
  expect(failed).toBe(true);
});

const ALLOWED = [
  [
    'a typo fixed in the introduction',
    (r) => edit(r, page, 'Five kinds of fruit', 'Five sorts of fruit'),
    ['page', 'release'],
  ],
  [
    'a new screenshot',
    (r) => edit(r, page, 'one green dataset named fruit.tsv]', 'one green item named fruit.tsv]'),
    ['page', 'release'],
  ],
  [
    'steps wrapped over other lines',
    (r) => edit(r, page, 'Open the tool **Sort**. In **on column**', 'Open the tool **Sort**.\n   In **on column**'),
    [],
  ],
  [
    'a server that was looked at again',
    (r) =>
      edit(
        r,
        depends,
        'galaxy_version: 26.2.0\n    checked: 2026-12-02',
        'galaxy_version: 26.2.1\n    checked: 2026-12-12'
      ),
    [],
  ],
  [
    'a fix in a release that readers may not have',
    (r) =>
      edit(
        r,
        depends,
        'upstream: []',
        'upstream: [{url: https://example.org/1, kind: bug, title: A bug, status: merged, fixed_in: "27.0", version: "26.2", owner: x, checked: 2026-12-01, affects: [], workaround: Do this}]'
      ),
    allNew,
  ],
  [
    'a slip by the agent, explained',
    (r) =>
      edit(r, LITERAL, 'result: pass\n', 'result: pass-with-departures\n') ??
      edit(
        r,
        LITERAL,
        'departures: []',
        'departures: [{step: s2.2, printed: a, happened: b, class: agent, resolved: true, resolution: It clicked twice}]'
      ),
    [],
  ],
  ['a release with later fixes', (r) => edit(r, LITERAL, 'version: 26.2.0', 'version: 26.2.1.dev0'), []],
  ['a release candidate', (r) => edit(r, LITERAL, 'version: 26.2.0', 'version: 26.2.rc1'), []],
  [
    'another tool version on that server',
    (r) => {
      edit(
        r,
        depends,
        '    open_accounts: true\n',
        '    open_accounts: true\n    tools: [{ id: sort1, version: 1.1.0 }]\n'
      );
      edit(r, LITERAL, 'version: 1.2.0', 'version: 1.1.0');
    },
    allNew,
  ],
  [
    'a new review after an objection that day',
    (r) => {
      addReview(r, { kind: 'science', result: 'changes-requested', fingerprint: 'page-1111111111111111' });
      addReview(r, { kind: 'science', number: 3 });
    },
    [],
  ],
];

test.concurrent.each(ALLOWED)('allows %s', async (_, change, renewed) => {
  const root = copyFixtures();
  change(root);
  renew(root, renewed);
  expect((await validate(root)).output).toContain('0 error(s), 0 warning(s)');
});

const WORKFLOW = {
  a_galaxy_workflow: 'true',
  steps: { 0: { tool_id: null }, 1: { tool_id: 'sort1', tool_version: '1.2.0' } },
};
const workflowEntry =
  'workflows: [{name: Sort fruit, path: files/sort.ga, version: "1", owner: us, test: evals/sample-guide/sort-test.yml}]';

const WORKFLOW_TEST = '- job: {Fruit: fruit.tsv}\n  outputs: {sorted: {asserts: {has_text: {text: mango}}}}\n';
const hash = (text) => createHash('sha256').update(text).digest('hex');

function addWorkflow(
  root,
  { workflow = WORKFLOW, entry = workflowEntry, test: tests = WORKFLOW_TEST, result = {} } = {}
) {
  const content = JSON.stringify(workflow);
  fs.writeFileSync(path.join(root, GUIDE, 'files/sort.ga'), content);
  fs.writeFileSync(path.join(root, 'evals/sample-guide/sort-test.yml'), tests);
  const recorded = {
    source: 'files/sort.ga',
    workflow_sha256: hash(content),
    test_sha256: hash(tests),
    galaxy: { version: '26.2.0' },
    tests: [{ test: 'sort', status: 'success' }],
    ...result,
  };
  if (result) fs.writeFileSync(path.join(root, 'evals/sample-guide/sort-test.result.json'), JSON.stringify(recorded));
  edit(root, depends, 'workflows: []', entry);
  edit(
    root,
    depends,
    'files:\n',
    `files:\n  - {path: files/sort.ga, description: The steps, version: "1", owner: us, sha256: "${'0'.repeat(64)}"}\n`
  );
  execFileSync('node', ['scripts/deps-hash.mjs', 'sample-guide'], { env: { ...process.env, FIELD_GUIDES_ROOT: root } });
  refresh(root);
}

test.concurrent.each([
  ['a good one', {}, '0 error(s)'],
  [
    'another tool version',
    { workflow: { ...WORKFLOW, steps: { 1: { tool_id: 'sort1', tool_version: '9.9.9' } } } },
    'uses sort1 9.9.9, but tools says 1.2.0',
  ],
  ['no workflow in the file', { workflow: {} }, "isn't a Galaxy workflow"],
  ['no test', { entry: workflowEntry.replace(', test: evals/sample-guide/sort-test.yml', '') }, 'has no test'],
  ['a missing test', { entry: workflowEntry.replace('sort-test', 'other-test') }, "other-test.yml doesn't exist"],
  ['a test file without tests', { test: '[]' }, 'has no tests in it'],
  ['a test without inputs', { test: '- outputs: {sorted: {file: a.tsv}}' }, 'gives the workflow no inputs in test 1'],
  [
    'a test that asserts nothing',
    { test: '- job: {Fruit: a}\n  outputs: {sorted: {asserts: {}}, list: {element_tests: {a: {}}}}' },
    'checks no output in test 1',
  ],
  ['a workflow never tested', { result: null }, 'was never tested. Run pnpm test:workflow sample-guide'],
  ['a workflow changed after its test', { result: { workflow_sha256: '0' } }, 'or its test changed since'],
  ['a failed test', { result: { tests: [{ test: 'sort', status: 'failure' }] } }, 'failed its test'],
  [
    'a test on a Galaxy that nobody has',
    { result: { galaxy: { version: '26.3.dev0' } } },
    'was tested on another Galaxy',
  ],
  [
    'an address that can change',
    { entry: workflowEntry.replace('path: files/sort.ga', 'url: https://example.org/main/sort.ga') },
    'names a commit',
  ],
  [
    'a version that differs from files',
    { entry: workflowEntry.replace('version: "1"', 'version: "2"') },
    'is version 2, but files says 1',
  ],
])('checks a companion workflow: %s', async (_, options, message) => {
  const root = copyFixtures();
  addWorkflow(root, options);
  expect((await validate(root)).output).toContain(message);
});

test('a run records the workflow it used, with its invocation', async () => {
  const root = copyFixtures();
  addWorkflow(root);
  edit(
    root,
    LITERAL,
    'departures: []',
    'departures: []\nworkflows: [{name: Sort fruit, version: "2", invocation: abc123}]'
  );
  expect((await validate(root)).output).toContain('used Sort fruit 2, but depends.yml has 1');

  // A workflow that only the reader makes isn't listed there
  edit(root, LITERAL, 'name: Sort fruit, version: "2"', 'name: My own, version: "2"');
  expect((await validate(root)).output).not.toContain('used My own');
});

test('nothing can be published under a placeholder ID, and a draft is told so', async () => {
  const placeholder = { ID_AUTHORITY: 'field-guides.example.org,2026-12-26' };
  expect((await validate(FIXTURES, placeholder)).output).toContain(
    "can't be published: feed entries need a permanent ID"
  );
});

test('a pathway needs a maintainer who approved it as it is', async () => {
  const pathway = 'content/pathways/fruit-basics/index.md';
  const changed = copyFixtures();
  edit(changed, pathway, 'Do these in order', 'Do these in any order');
  expect((await validate(changed, {}, [])).output).toContain('it has changed since it was approved');
  const nobody = copyFixtures();
  edit(nobody, pathway, 'maintainers: [fixture-person]', 'maintainers: []');
  expect((await validate(nobody, {}, [])).output).toContain('no person has agreed to maintain it');
});

const DRAFT_PATHWAY = 'content/pathways/an-idea/index.md';
const GTN_ORBIT = 'orbit/gtn/introduction/galaxy-intro-short';

test('a draft pathway can pair a GTN tutorial with a local Orbit page', async () => {
  const { failed, output } = await validate(FIXTURES, {}, []);
  expect(failed).toBe(false);
  expect(output).not.toContain('GTN Orbit stop');
});

test.each([
  ['a missing tutorial title', 'name: galaxy-intro-short\n        orbit: true', 'name: missing', 'Run pnpm sync:gtn'],
  ['a missing local guide', 'guide: sample-guide', 'guide: missing-guide', 'there is no guide missing-guide'],
])('a draft pathway reports %s', async (_, old, replacement, message) => {
  const root = copyFixtures();
  edit(root, DRAFT_PATHWAY, old, replacement);
  const { failed, output } = await validate(root, {}, []);
  expect(failed).toBe(false);
  expect(output).toContain(message);
});

test('a pathway keeps case and underscores in an upstream GTN tutorial name', async () => {
  const root = copyFixtures();
  const name = 'fine_tuning_protTrans';
  const newRoute = `orbit/gtn/introduction/${name}`;
  fs.renameSync(path.join(root, GTN_ORBIT), path.join(root, newRoute));
  edit(root, DRAFT_PATHWAY, 'name: galaxy-intro-short', `name: ${name}`);
  edit(root, `${newRoute}/guided.yml`, 'gtn/introduction/galaxy-intro-short', `gtn/introduction/${name}`);
  const metadata = path.join(root, 'data/gtn.json');
  const gtn = JSON.parse(fs.readFileSync(metadata, 'utf8'));
  gtn.tutorials[`introduction/${name}`] = 'A tutorial with a mixed-case slug';
  fs.writeFileSync(metadata, JSON.stringify(gtn));
  const { failed, output } = await validate(root, {}, []);
  expect(failed).toBe(false);
  expect(output).not.toContain('GTN Orbit stop');
  expect(output).not.toContain('Run pnpm sync:gtn');
});

test.each([
  ['a path in the GTN name', DRAFT_PATHWAY, 'name: galaxy-intro-short', 'name: ../sample-guide', 'tutorials[0]'],
  [
    'an Orbit field on a guide stop',
    DRAFT_PATHWAY,
    'guide: sample-guide',
    'guide: sample-guide\n        orbit: true',
    'tutorials[1]',
  ],
  [
    'a different GTN route key',
    `${GTN_ORBIT}/guided.yml`,
    'guide: gtn/introduction/galaxy-intro-short',
    'guide: sample-guide',
    'but the folder is gtn/introduction/galaxy-intro-short',
  ],
  ['an Orbit page that is not draft', `${GTN_ORBIT}/guided.md`, 'draft: true', 'draft: false', 'draft'],
  [
    'a message absent from the route',
    `${GTN_ORBIT}/guided.md`,
    '\nlook\n',
    '\nmissing\n',
    'the page shows the messages missing, but the route has look',
  ],
])('pathway validation rejects %s', async (_, file, old, replacement, message) => {
  const root = copyFixtures();
  edit(root, file, old, replacement);
  const { failed, output } = await validate(root, {}, []);
  expect(failed).toBe(true);
  expect(output).toContain(message);
});

test('the shared GTN route rules reject duplicate messages even when the page lists both', async () => {
  const root = copyFixtures();
  edit(
    root,
    `${GTN_ORBIT}/guided.yml`,
    'galaxy: { grade: true }',
    '  - id: look\n    says: A second message using the same ID.\ngalaxy: { grade: true }'
  );
  edit(root, `${GTN_ORBIT}/guided.md`, '\nlook\n```', '\nlook\n```\n\n```orbit\nlook\n```');
  const { failed, output } = await validate(root, {}, []);
  expect(failed).toBe(true);
  expect(output).toContain('turns: look is there twice');
});

test.each(['guided.md', 'guided.yml', 'objectives.yml', 'checks.py'])(
  'a pathway cannot pair a GTN stop when %s is missing',
  async (file) => {
    const root = copyFixtures();
    fs.rmSync(path.join(root, GTN_ORBIT, file));
    const { failed, output } = await validate(root, {}, []);
    expect(failed).toBe(true);
    expect(output).toContain('GTN Orbit stop introduction/galaxy-intro-short');
    expect(output).toContain(file);
  }
);

test('a published pathway cannot pair a GTN stop with a draft Orbit page', async () => {
  const root = copyFixtures();
  edit(root, DRAFT_PATHWAY, 'draft: true', 'draft: false');
  const { failed, output } = await validate(root, {}, []);
  expect(failed).toBe(true);
  expect(output).toContain("can't be published: the Orbit page for introduction/galaxy-intro-short is a draft");
});

test('two guides cannot share a permanent ID', async () => {
  const root = copyFixtures();
  edit(root, 'content/guides/draft-guide/index.md', 'guide_id: draft-guide', 'guide_id: sample-guide');
  expect((await validate(root)).output).toContain('guide_id sample-guide is also used by draft-guide');
});

test('warns about banned words and semicolons, but not in quotes, code or labels', async () => {
  const root = copyFixtures();
  edit(
    root,
    page,
    'Five kinds of fruit',
    'This pivotal guide is seamless; "delve" and `delve;` and **Delve** are fine. Five kinds'
  );
  refresh(root);
  const { failed, output } = await validate(root);
  expect(output).toContain('"pivotal" is a banned word');
  expect(output).toContain('"seamless" is a banned word');
  expect(output).toContain('not a semicolon');
  expect(output).toContain('3 warning(s)');
  expect(failed).toBe(false);
});

test.each(['tutorial', 'how-to'])('a new %s starts valid, with its gaps listed', (type) => {
  const root = copyFixtures();
  const env = { ...process.env, FIELD_GUIDES_ROOT: root };
  execFileSync('node', ['scripts/new-guide.mjs', 'new-guide', 'galaxy-interface', type], { env });
  const output = execFileSync('node', ['scripts/validate.mjs', 'new-guide'], { env, encoding: 'utf8' });
  expect(output).toContain('0 error(s), 0 warning(s)');
  expect(output).toMatch(/index.md still has \d+ TODO/);
});

test('a draft may have gaps, and they are listed', async () => {
  const root = copyFixtures();
  edit(root, page, 'draft: false', 'draft: true');
  edit(root, page, 'maintainers: [fixture-person]', 'maintainers: []');
  const { failed, output } = await validate(root);
  expect(output).toContain('Before publishing:');
  expect(output).toContain('no person has agreed to maintain it');
  expect(failed).toBe(false);
});
