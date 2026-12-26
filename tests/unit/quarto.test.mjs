import fs from 'node:fs';
import { describe, expect, test } from 'vitest';
import matter from 'gray-matter';
import { compareContent } from '../../scripts/lib/compare-content.mjs';
import { bodyToQuarto } from '../../scripts/lib/to-quarto.mjs';

const convert = (text) => bodyToQuarto(text, { slug: 'x', siteUrl: 'https://example.org' });

describe('Markdown to Quarto', () => {
  test('keeps step IDs, captions and alt text', () => {
    expect(convert('1. <a id="s1.1"></a>Click **Go**.')).toBe('1. []{#s1.1}Click **Go**.');
    expect(convert('![A "big" button](images/a.png "The caption")')).toBe(
      '![The caption](resources/images/x/a.png){fig-alt="A \\"big\\" button"}'
    );
  });

  test('moves links', () => {
    expect(convert('[**a**](files/a.xlsx) [b](/guides/b/) [c](#s1.1)')).toBe(
      '[**a**](resources/files/x/a.xlsx) [b](https://example.org/guides/b/) [c](#s1.1)'
    );
  });

  test('escapes what Pandoc would read as math, citations and subscripts, but not in code', () => {
    expect(convert('Pay $5 and $6 to me@x, about ~2 `$a$`')).toBe('Pay \\$5 and \\$6 to me\\@x, about \\~2 `$a$`');
  });

  test('adds the blank lines Pandoc needs', () => {
    expect(convert('Text:\n- a\n- b')).toBe('Text:\n\n- a\n- b');
    expect(convert('> **Tip:** Text:\n> - a')).toBe('::: {.notice}\n**Tip:** Text:\n\n- a\n:::');
  });

  test('turns boxes in steps into indented divs', () => {
    expect(convert('1. A\n\n   > **Warning:** B\n   >\n   > C')).toBe(
      '1. A\n\n   ::: {.warning}\n   **Warning:** B\n\n   C\n   :::'
    );
  });
});

describe('the check for lost content', () => {
  const content = `## 1. Do one thing

1. <a id="s1.1"></a>Click the disk icon (**Save**).

   > **Expected result:** A green message says the page was saved.

   ![The disk icon at the top right of the page editor](images/s1.1-save.png)

## What you can and can't conclude

Nothing yet.

## Use your own data

Nothing changes.
`;
  const copy = `<h2>1. Do one thing</h2><ol><li id="s1.1"><p>Click the disk icon (<strong>Save</strong>).</p>
    <div><p><strong>Expected result:</strong> A green message says the page was saved.</p></div>
    <img src="x/s1.1-save.png" alt="The disk icon at the top right of the page editor"></li></ol>
    <h2>What you can and can’t conclude</h2><p>Nothing yet.</p><h2>Use your own data</h2><p>Nothing changes.</p>`;

  test('accepts a complete copy', () => expect(compareContent(content, copy)).toEqual([]));

  test.each([
    ['a word', 'green message', 'message', 'the text differs'],
    ['a step', 'id="s1.1"', '', 'step s1.1 is missing'],
    ['alt text', 'alt="The disk', 'alt="A disk', 'lost its alt text'],
    ['the last paragraph', '<p>Nothing changes.</p>', '', 'the text differs'],
    ['a list item', '<ol><li id="s1.1">', '<div id="s1.1">', 'items: the guide has 1'],
  ])('notices the loss of %s', (_, from, to, message) => {
    expect(compareContent(content, copy.replace(from, to)).join()).toContain(message);
  });

  test('notices lost links and tables', () => {
    const problems = compareContent('[a](files/a.xlsx)\n\n| x |\n|---|\n| 1 |', '<p>a</p><p>x 1</p>');
    expect(problems).toEqual(['tables: the guide has 1, the copy has 0', 'the link files/a.xlsx is missing']);
  });
});
