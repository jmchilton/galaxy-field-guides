/** Plants one mistake at a time in the sample guide and checks that `pnpm validate` finds it and says what to do. */
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';

const FIXTURES = path.resolve('tests/fixtures');
const GUIDE = 'content/guides/sample-guide';
const RUN = 'runs/sample-guide/2026-12-02-literal-1/run.yml';
const temporary = [];
afterAll(() => temporary.forEach((dir) => fs.rmSync(dir, { recursive: true })));

function copyFixtures() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'field-guides-'));
  temporary.push(root);
  fs.cpSync(FIXTURES, root, { recursive: true });
  return root;
}

const validate = (root) =>
  new Promise((resolve) => {
    execFile(
      'node',
      ['scripts/validate.mjs', 'sample-guide'],
      { env: { ...process.env, FIELD_GUIDES_ROOT: root } },
      (error, stdout, stderr) => resolve({ failed: Boolean(error), output: stdout + stderr })
    );
  });

function edit(root, file, from, to) {
  const target = path.join(root, file);
  const text = fs.readFileSync(target, 'utf8');
  if (!text.includes(from)) throw new Error(`${file} has no "${from}"`);
  fs.writeFileSync(target, text.replace(from, to));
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
  ['an impossible date', page, 'date: 2026-12-01', 'date: 2026-13-01', 'not a real date'],
  ['a topic nobody defined', page, 'topic: galaxy-interface', 'topic: cooking', "isn't in content/topics.yml"],
  ['an unknown person', page, 'maintainers: [fixture-person]', 'maintainers: [nobody]', 'pnpm sync:gtn'],
  ['broken YAML', page, 'tags: [upload', 'tags: [upload]]', 'not valid YAML'],
  // Steps
  ['a duplicate step ID', page, 'id="s2.2"', 'id="s2.1"', 'is used twice'],
  ['a step under the wrong heading', page, 'id="s1.1"', 'id="s3.1"', 'must start with "3. "'],
  ['a renamed button', page, 'click **Upload**', 'click **Import**', 'pnpm steps sample-guide --write'],
  ['a changed expected result', page, 'with 5 lines', 'with 6 lines', 'the page says'],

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
  // Evidence and publishing
  [
    'a server nobody ran it on',
    `${GUIDE}/depends.yml`,
    'url: https://galaxy.example.org',
    'url: https://other.example.org',
    'Use expected',
  ],
  [
    'a claim about a missing section',
    `${GUIDE}/provenance.yml`,
    'section: What you',
    'section: Where you',
    "isn't on the page",
  ],
  [
    'a missing run',
    `${GUIDE}/provenance.yml`,
    'runs: [2026-12-02-literal-1]',
    'runs: [2026-12-02-literal-2]',
    'run.yml',
  ],
  [
    'a missing review report',
    `${GUIDE}/provenance.yml`,
    'reviews/2026-12-02-science.md\n    catch_rate: {',
    'reviews/none.md\n    catch_rate: {',
    "none.md doesn't exist",
  ],
  ['no maintainer', page, 'maintainers: [fixture-person]', 'maintainers: []', 'no person has agreed'],
  [
    'an approval of an older version',
    `${GUIDE}/provenance.yml`,
    'version: "1.0"',
    'version: "0.9"',
    'version 0.9 was approved',
  ],
  ['an unresolved departure', RUN, 'resolved: true', 'resolved: false', 'every departure resolved'],
  [
    'a run on an unreleased Galaxy',
    RUN,
    'server: https://galaxy.example.org}',
    'server: https://galaxy.example.org, patches: [{title: a fix, url: "https://example.org/pr/1"}]}',
    'released Galaxy',
  ],
];

test.concurrent.each(FAULTS)('finds %s', async (_, file, from, to, message) => {
  const root = copyFixtures();
  edit(root, file, from, to);
  const { failed, output } = await validate(root);
  expect(output).toContain(message);
  expect(failed).toBe(true);
});

test('warns about banned words and semicolons, but not in quotes, code or labels', async () => {
  const root = copyFixtures();
  edit(
    root,
    page,
    'Five kinds of fruit',
    'This pivotal guide is seamless; "delve" and `delve;` and **Delve** are fine. Five kinds'
  );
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
  edit(root, page, 'date: 2026-12-01', 'date: 2026-12-01\ndraft: true');
  edit(root, page, 'maintainers: [fixture-person]', 'maintainers: []');
  const { failed, output } = await validate(root);
  expect(output).toContain('Before publishing:');
  expect(output).toContain('no person has agreed to maintain it');
  expect(failed).toBe(false);
});
