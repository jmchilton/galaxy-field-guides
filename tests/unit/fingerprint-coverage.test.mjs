/** Changes one thing at a time and looks whether a literal run of the old version would still count. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { fingerprints } from '../../src/lib/fingerprint.mjs';
import { expandFaqText, expandFaqTree, parseMarkdown, readGuide } from '../../src/markdown/guide-syntax.mjs';

const SAMPLE = 'tests/fixtures/content/guides/sample-guide';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fingerprints-'));
afterAll(() => fs.rmSync(root, { recursive: true }));

let count = 0;
function after(file, from, to) {
  const dir = path.join(root, String(count++));
  fs.cpSync(SAMPLE, dir, { recursive: true });
  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  expect(text).toContain(from);
  fs.writeFileSync(path.join(dir, file), text.replace(from, to));
  return fingerprints(dir);
}
const before = after('index.md', '## 1.', '## 1.');
const dataset = 'license: CC-BY-4.0\n';
const md5 = `${dataset}    files: [{name: a.tsv, md5: ${'0'.repeat(32)}}]\n`;
const workflow = (url) => `workflows: [{name: Sort, url: "https://example.org/${url}", version: "1", owner: us}]`;

describe('the fingerprint of the steps', () => {
  it.each([
    ['a step', 'index.md', 'choose `2`', 'choose `1`'],
    ['the final task', 'index.md', '**Your turn:**', '**Your turn:** Do it twice.'],
    [
      'the answer to the final task',
      'index.md',
      'Check your answer</summary>\n',
      'Check your answer</summary>\n\nNo.\n',
    ],
    ['a tool’s revision', 'depends.yml', 'revision: 0123456789ab', 'revision: ba9876543210'],
    ['a dataset’s checksum', 'depends.yml', dataset, md5],
    ['the oldest Galaxy', 'depends.yml', 'minimum: "26.2"', 'minimum: "26.3"'],
  ])('changes with %s', (_, file, from, to) => {
    expect(after(file, from, to).steps).not.toBe(before.steps);
  });

  it('changes with the address of a workflow', () => {
    const [one, two] = ['a.ga', 'b.ga'].map((url) => after('depends.yml', 'workflows: []', workflow(url)).steps);
    expect(one).not.toBe(two);
  });

  it('stays the same when only the text around the steps changes', () => {
    const { steps, page } = after('index.md', 'Five kinds', 'Several kinds');
    expect(steps).toBe(before.steps);
    expect(page).not.toBe(before.page);
  });
});

describe('embedded FAQs', () => {
  const page = `1. <a id="s1.1"></a>Upload it.

   <slot name="/gtn-faqs/a" />

2. <a id="s1.2"></a>Next.

> **Tip:** Look here.
>
> <slot name="/gtn-faqs/a" />

<slot name="/gtn-faqs/a" />

    <slot name="/gtn-faqs/a" />
`;
  const faq = '<details>\n<summary>How</summary>\n\nFirst.\n\n- One\n- Two\n\n```\ncode\n```\n\n</details>';
  const shape = ({ type, value, children }) => ({ type, value, children: children?.map(shape) });

  it('read the same on the site and everywhere else', () => {
    const tree = parseMarkdown(page);
    expandFaqTree(tree, () => faq);
    const text = expandFaqText(page, () => faq);
    expect(shape(parseMarkdown(text))).toEqual(shape(tree));
    expect(text.match(/First\./g)).toHaveLength(3);
    // The fourth is code, so it stays as it is
    expect(text).toContain('    <slot name="/gtn-faqs/a" />');
  });

  it('stay part of their step', () => {
    const { steps } = readGuide(expandFaqText(page, () => 'Click **Start**.'));
    expect(steps[0].labels).toEqual(['Start']);
  });

  it('need a line of their own', () => {
    const { problems } = readGuide('Read this: <slot name="/gtn-faqs/a" />');
    expect(problems.map(({ message }) => message).join()).toContain('needs a line of its own');
  });
});
