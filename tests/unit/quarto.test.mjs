import { describe, expect, test, vi } from 'vitest';

// The guides to convert are read when these load
vi.stubEnv('FIELD_GUIDES_ROOT', 'tests/fixtures');
vi.stubEnv('ID_AUTHORITY', 'fixtures.invalid,2026-01-01');
const { compareContent, missingAround } = await import('../../scripts/lib/compare-content.mjs');
const { buildChapter, comparison, requiredParts } = await import('../../scripts/lib/ottr-chapter.mjs');
const { bodyToQuarto } = await import('../../scripts/lib/to-quarto.mjs');
const { allGuides } = await import('../../src/lib/site-data.ts');

const convert = (text) => bodyToQuarto(text, { slug: 'x', siteUrl: 'https://example.org' });

describe('Markdown to Quarto', () => {
  test('tells screen readers which question a solution is for, as text and not as Markdown', () => {
    const text = convert(
      '> **Question:** Is $a_b$ < 5? Look again.\n>\n> <details>\n> <summary>Solution</summary>\n>\n> Yes.\n>\n> </details>'
    );
    expect(text).toContain(
      '<summary>Solution<span class="visually-hidden">: Is &#36;a&#95;b&#36; &#60; 5?</span></summary>'
    );
  });

  test('keeps step IDs, captions and alt text', () => {
    expect(convert('1. <a id="s1.1"></a>Click **Go**.')).toBe(
      '::: {.guide-steps}\n1. []{#s1.1}**1.1** Click **Go**.\n\n:::'
    );
    expect(convert('![A "big" button](images/a.png "The caption")')).toBe(
      '![The caption](resources/images/x/a.png){fig-alt="A \\"big\\" button" .border}'
    );
  });

  test("keeps the guide's own section numbers and the IDs of its headings", () => {
    expect(convert('## 2. Import it')).toBe('## 2. Import it {#2-import-it .unnumbered}');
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

  test('puts each table in a frame that scrolls, with its headers as the name', () => {
    const frame = '::: {.guide-table role="region" tabindex="0" aria-label="Table: A \\"b\\", C"}';
    const table = '| A "b" | **C** |\n|---|---|\n| 1 | 2 |';
    expect(convert(table)).toBe(`${frame}\n${table}\n\n:::`);
    expect(convert(`> **Tip:** Text\n>\n${table.replace(/^/gm, '> ')}`)).toBe(
      `::: {.notice}\n**Tip:** Text\n\n${frame}\n${table}\n\n:::\n:::`
    );
    expect(convert(`- Text\n\n${table.replace(/^/gm, '  ')}`)).toBe(
      `- Text\n\n  ${frame}\n${table.replace(/^/gm, '  ')}\n\n  :::`
    );
  });

  test('turns boxes in steps into indented divs', () => {
    expect(convert('1. A\n\n   > **Warning:** B\n   >\n   > C')).toBe(
      '1. A\n\n   ::: {.warning}\n   **Warning:** B\n\n   C\n   :::'
    );
  });
});

/** What Quarto makes of this guide, shortened. */
const CONTENT = `Read [the study](https://doi.org/10.1/x) first.

## 1. Do one thing

1. <a id="s1.1"></a>Get [a.xlsx](files/a.xlsx) and click the disk icon (**Save**).

   > **Expected result:** A green message says the page was saved.

   ![The disk icon at the top right](images/s1.1-save.png "Where to save")

2. <a id="s1.2"></a>Type \`mean\` as in [step 1.1](#s1.1).

   > **Warning:** Galaxy accepts a typing error.

   ![A box with the word mean](images/s1.2-type.png "Where to type")

> **Question:** Why?
>
> <details>
> <summary>Solution</summary>
>
> Because.
>
> </details>

| Fruit | Grams |
|---|---|
| mango | 200 |

## Use your own data

Start from [a.xlsx](files/a.xlsx) again.
`;
const picture = (name, alt, caption) =>
  `<figure><p><a class="lightbox" href="resources/images/x/${name}"><img src="resources/images/x/${name}" alt="${alt}"></a></p>` +
  `<figcaption>${caption}</figcaption></figure>`;
const COPY = `<div class="warning"><p><strong>This is a draft.</strong> Parts may be wrong.</p></div>
<!-- guide starts --><p>Read <a href="https://doi.org/10.1/x">the study</a> first.</p><!-- guide ends -->
<h2>Learning Objectives</h2><ul><li>Save a page</li></ul>
<!-- guide starts --><section><h2 id="1-do-one-thing">1. Do one thing</h2>
<div class="guide-steps"><ol type="1">
<li><p><span id="s1.1"></span><strong>1.1</strong> Get <a href="resources/files/x/a.xlsx">a.xlsx</a> and click the disk icon (<strong>Save</strong>).</p>
<div class="notice"><p><strong>Expected result:</strong> A green message says the page was saved.</p></div>
${picture('s1.1-save.png', 'The disk icon at the top right', 'Where to save')}</li>
<li><p><span id="s1.2"></span><strong>1.2</strong> Type <code>mean</code> as in <a href="#s1.1">step 1.1</a>.</p>
<div class="warning"><p><strong>Warning:</strong> Galaxy accepts a typing error.</p></div>
${picture('s1.2-type.png', 'A box with the word mean', 'Where to type')}</li></ol></div>
<div class="reflection"><p><strong>Question:</strong> Why?</p><details><summary>Solution</summary><p>Because.</p></details></div>
<table><thead><tr><th>Fruit</th><th>Grams</th></tr></thead><tbody><tr><td>mango</td><td>200</td></tr></tbody></table></section>
<section><h2 id="use-your-own-data">Use your own data</h2><p>Start from <a href="resources/files/x/a.xlsx">a.xlsx</a> again.</p></section>
<!-- guide ends --><h2>Key Points</h2><ul><li>Pages can be saved</li></ul>
<p>Written by AI agents. License: <a href="https://creativecommons.org/licenses/by/4.0/">CC-BY-4.0</a></p>`;
const PARTS = [
  { what: 'the draft notice', text: 'This is a draft. Parts may be wrong.', box: 'warning' },
  { what: 'an objective', text: 'Save a page' },
  { what: 'a key point', text: 'Pages can be saved' },
  { what: 'who wrote it', text: 'Written by AI agents' },
  { what: 'the license', text: 'License: CC-BY-4.0', href: 'https://creativecommons.org/licenses/by/4.0/' },
];
const options = comparison('x');
const check = (html) => [...compareContent(CONTENT, html, options), ...missingAround(html, PARTS, options)].join('\n');
const swap = (text, a, b) => text.replaceAll(a, '\0').replaceAll(b, a).replaceAll('\0', b);
const body = (html, change) => {
  const [before, first, between, guide, after] = html.split(/<!-- guide (?:starts|ends) -->/);
  const [START, END] = ['<!-- guide starts -->', '<!-- guide ends -->'];
  return `${before}${START}${first}${END}${between}${START}${change(guide)}${END}${after}`;
};

/** Every change a reviewer made that an earlier check missed, and some it found. */
const LOSSES = [
  ['two pictures swapped', (h) => swap(h, 's1.1-save.png', 's1.2-type.png'), 'the picture s1.1-save.png is in another'],
  ['another caption', (h) => h.replace('Where to save<', 'wrong<'), 's1.1-save.png has another caption'],
  ['another alt text', (h) => h.replace('alt="The disk icon', 'alt="'), 's1.1-save.png lost its alt text'],
  ['a missing picture', (h) => h.replace(/<figure>.*?<\/figure>/s, ''), 'the picture s1.1-save.png is missing'],
  ['a solution outside its fold-out', (h) => h.replace(/<\/?details>/g, ''), '"Because.": in the guide'],
  ['the IDs of two steps swapped', (h) => swap(h, 'id="s1.1"', 'id="s1.2"'), 'the ID s1.1 is not at its step'],
  ['a step ID gone', (h) => h.replace('id="s1.1"', ''), 'the link #s1.1 leads nowhere'],
  ['another step number', (h) => h.replace('<strong>1.2</strong>', '<strong>2</strong>'), 'the text differs'],
  ['the numbers of the list beside ours', (h) => h.replace('class="guide-steps"', ''), 'in the copy item 1'],
  [
    'bullets for numbers',
    (h) => h.replace('<ol type="1">', '<ul>').replace('</ol>', '</ul>'),
    'the copy the steps, a bullet',
  ],
  ['a list that starts at 5', (h) => h.replace('<ol type="1">', '<ol start="5">'), 'in the copy the steps, item 5'],
  [
    'a warning as a tip',
    (h) => body(h, (g) => g.replace('class="warning"', 'class="notice"')),
    'in the copy the steps, item 2, a notice box',
  ],
  [
    'no box styles',
    (h) => body(h, (g) => g.replace(/class="(notice|warning|reflection)"/g, '')),
    'a reflection box, in the copy running text',
  ],
  ['no bold', (h) => body(h, (g) => g.replace(/<\/?strong>/g, '')), '"Save" bold'],
  ['no code', (h) => h.replace(/<\/?code>/g, ''), '"mean": in the guide it is code, in the copy plain'],
  [
    'a heading as a paragraph',
    (h) => body(h, (g) => g.replace(/<(\/?)h2/g, '<$1p')),
    'it is a level 2 heading, in the copy running text',
  ],
  ['table headers as cells', (h) => h.replace(/<(\/?)th>/g, '<$1td>'), 'header 1, in the copy a table, row 1, cell 1'],
  [
    'a table row in one cell',
    (h) => h.replace('mango</td><td>', 'mango '),
    'row 2, cell 2, in the copy a table, row 2, cell 1',
  ],
  [
    'one of two links to a file gone',
    (h) => body(h, (g) => g.replace(/(Start from )<a.*?>(.*?)<\/a>/, '$1$2')),
    'link to files/a.xlsx, in the copy plain',
  ],
  [
    'a link to the same step elsewhere',
    (h) => h.replace('"#s1.1"', '"https://example.net/#s1.1"'),
    'in the copy link to https://example.net/#s1.1',
  ],
  ['another domain', (h) => h.replace('doi.org', 'doi.example'), 'in the copy link to https://doi.example/10.1/x'],
  ['a word gone', (h) => h.replace('green message', 'message'), 'the text differs'],
  ['the last paragraph gone', (h) => h.replace(/<p>Start from.*?<\/p>/, ''), 'the text differs'],
  ['no draft notice', (h) => h.replace('This is a draft.', ''), 'the draft notice is missing'],
  ['a draft notice without its box', (h) => h.replace('class="warning"', ''), 'the draft notice is missing'],
  ['an objective gone', (h) => h.replace('<li>Save a page</li>', ''), 'an objective is missing'],
  ['a key point gone', (h) => h.replace('<li>Pages can be saved</li>', ''), 'a key point is missing'],
  ['no statement about agents', (h) => h.replace('Written by AI agents.', ''), 'who wrote it is missing'],
  ['a license without its link', (h) => h.replace(/<a href="https:\/\/creative[^>]*>/, ''), 'the license is missing'],
];

describe('the check for lost content', () => {
  test('accepts a complete copy', () => expect(check(COPY)).toBe(''));

  test.each(LOSSES)('notices %s', (_, change, message) => {
    const changed = change(COPY);
    expect(changed).not.toBe(COPY);
    expect(check(changed)).toContain(message);
  });

  test('compares code and picture names exactly', () => {
    const code = (text) => compareContent('Run `tool --x`.', `<p>Run <code>${text}</code>.</p>`);
    expect(code('tool --x')).toEqual([]);
    expect(code('tool -x')).toHaveLength(1);
    expect(compareContent('```\na -- b\n```', '<pre><code>a – b</code></pre>').join()).toContain('the text differs');
    const picture = (name) =>
      compareContent('![A plot](images/chart.png)', `<p><img alt="A plot" src="/x/${name}"></p>`);
    expect(picture('chart.png')).toEqual([]);
    expect(picture('chart.Dk3_x9aB_Z1abc.webp')).toEqual([]);
    for (const other of ['chart-old.png', 'chart.old.png', 'chart2.png']) {
      expect(picture(other)).toEqual(['the picture chart.png is missing']);
    }
  });

  test('compares code boxes character by character', () => {
    const markdown = 'Paste:\n\n```text\nname\tgroup\n  a\t\t1 \n\nend\n```';
    // As Quarto writes it, with a span for each line and a button
    const box = (text, end = '') =>
      `<p>Paste:</p><div><pre><code><span id="cb1-1">${text}</span>${end}</code><button><i></i></button></pre></div>`;
    const written = 'name\tgroup\n  a\t\t1 \n\nend';
    expect(compareContent(markdown, box(written))).toEqual([]);
    expect(compareContent(markdown, box(written, '\n'))).toEqual([]);
    expect(compareContent(markdown, box(written.replaceAll('\t', '    ')))).toEqual([
      'code box 1, line 1 isn\'t the same character by character. Guide: "name\\tgroup" Copy: "name    group"',
    ]);
    for (const [change, line] of [
      [written.replace('\t\t', '\t'), 2],
      [written.replace('1 ', '1'), 2],
      [written.replace('  a', 'a'), 2],
      [written.replace('\n\n', '\n'), 3],
      [`${written}\n\n`, 5],
      [written.replace('\tgroup', '\u00a0group'), 1],
    ]) {
      const found = compareContent(markdown, box(change));
      expect(found, JSON.stringify(change)).toHaveLength(1);
      expect(found[0]).toContain(`code box 1, line ${line} `);
    }
    expect(compareContent(markdown, `<p>Paste: name group a 1 end</p>`).join()).toContain('1 code box(es), the copy 0');
  });

  test('accepts typographic quotes and dashes, and quotations for boxes unless told otherwise', () => {
    const html = '<blockquote><p><strong>Tip:</strong> It’s “5–6”…</p></blockquote>';
    expect(compareContent('> **Tip:** It\'s "5-6"...', html)).toEqual([]);
  });
});

test('the chapter has everything around the text that its check asks for', () => {
  const guides = allGuides();
  for (const slug of ['sample-guide', 'draft-guide']) {
    const guide = guides.find((entry) => entry.slug === slug);
    const chapter = buildChapter(guide, guides, '2026-12-26');
    const parts = requiredParts(guide, guides);
    const text = chapter
      .replace(/\\(.)/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\*\*/g, '');
    for (const part of parts) expect(text, part.what).toContain(part.text);
    expect(parts.some(({ what }) => what === 'a notice')).toBe(guide.data.draft);
    // Quarto reads the settings before the first heading. Without this one, tabs become spaces
    expect(chapter.split('\n---\n')[0]).toContain('\npreserve-tabs: true');
    expect(chapter.includes('\ndate: ')).toBe(!guide.data.draft);
  }
});
