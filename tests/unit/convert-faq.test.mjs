import { describe, expect, test } from 'vitest';
import { convertFaq, renderLiquid } from '../../scripts/lib/convert-faq.mjs';
import { rawFile } from '../../scripts/lib/github.mjs';

const faq = (body) => `---\ntitle: A title\ncontributors: [someone]\n---\n\n${body}\n`;
const body = (text, parameters) => convertFaq(faq(text), parameters).body.trim();

describe('Liquid', () => {
  test('chooses branches by value', () => {
    const text = 'a\n{% if include.x == "1" %}\none\n{% elsif include.x %}\nother\n{% else %}\nnone\n{% endif %}\nb';
    expect(renderLiquid(text, { x: '1' })).toBe('a\none\nb');
    expect(renderLiquid(text, { x: '2' })).toBe('a\nother\nb');
    expect(renderLiquid(text)).toBe('a\nnone\nb');
  });

  test('handles nesting and unless', () => {
    const text = '{% if include.a %}{% unless include.b %}yes{% endunless %}{% endif %}';
    expect(renderLiquid(text, { a: '1' })).toBe('yes');
    expect(renderLiquid(text)).toBe('');
  });

  test('fills in values and defaults', () => {
    expect(renderLiquid('{{ include.x | default: "y" }}')).toBe('y');
    expect(() => renderLiquid('{{ include.x }}')).toThrow('needs a value for "x"');
  });

  test.each([
    ['{% snippet faqs/galaxy/x.md %}', "isn't supported"],
    ['{% if include.x %}open', 'never closed'],
    ['{% if page.x %}a{% endif %}', "can't read the condition"],
    ['{{ page.title }}', "can't read"],
    ['{% icon some-new-icon %} here', 'has no name'],
  ])('stops on %s', (text, message) => expect(() => renderLiquid(text)).toThrow(message));

  test('stops on a value the FAQ never uses', () => {
    expect(() => renderLiquid('text', { typo: '1' })).toThrow('doesn\'t use the value "typo"');
  });
});

describe('Markdown', () => {
  test('names icons in words only where the text does not', () => {
    expect(body('Click {% icon galaxy-pencil %} **Edit**.')).toBe('Click **Edit**.');
    expect(body('Click the {% icon galaxy-pencil %} to edit.')).toBe('Click the pencil icon to edit.');
    expect(body('Click the {% icon galaxy-pencil %} pencil icon.')).toBe('Click the pencil icon.');
  });

  test('makes links absolute and turns pictures into links', () => {
    expect(body('[x]({% link faqs/galaxy/y.md %})')).toBe(
      '[x](https://training.galaxyproject.org/training-material/faqs/galaxy/y.html)'
    );
    expect(body('![The menu]({% link a/b.png %}){: width="40%"}')).toBe(
      '[Picture: The menu](https://training.galaxyproject.org/training-material/a/b.png)'
    );
  });

  test('stops on HTML, attributes and missing credit', () => {
    expect(() => body('<div>x</div>')).toThrow("isn't allowed");
    expect(() => body('> text\n{: .tip}')).toThrow("isn't supported");
    expect(() => convertFaq('---\ntitle: x\n---\ntext')).toThrow('no contributors');
  });
});

describe('real FAQs, fetched at a pinned commit', () => {
  const COMMIT = '862a5e7b50e655665e24f43b9245bdecef9192a2';
  const fetchFaq = (name) => rawFile('galaxyproject/training-material', COMMIT, `faqs/galaxy/${name}.md`);

  test.concurrent.each([
    ['datasets_import_via_link', { format: 'xlsx' }, 'to `xlsx`'],
    ['datasets_change_datatype', { datatype: 'xlsx' }, 'select `xlsx`'],
    ['histories_create_new', {}, 'click the plus icon'],
    ['datasets_add_tag', {}, 'tag'],
    ['histories_import', {}, 'history'],
  ])('converts %s', async (name, parameters, text) => {
    const { body, contributors } = convertFaq(await fetchFaq(name), parameters);
    expect(body).toContain(text);
    expect(body).not.toMatch(/\{%|\{\{|\{:/);
    expect(contributors.length).toBeGreaterThan(0);
  });

  test.concurrent('refuses one that uses a tag we do not support', async () => {
    const source = await fetchFaq('workflows_import');
    expect(() => convertFaq(source)).toThrow('{% include %}');
  });
});
