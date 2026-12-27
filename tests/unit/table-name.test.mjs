import { describe, expect, test } from 'vitest';
import { tableNamer } from '../../src/markdown/table-name.mjs';

const text = (value) => ({ type: 'text', value });
const title = (value) => ({
  type: 'element',
  tagName: 'p',
  children: [{ type: 'element', tagName: 'strong', children: [text(value)] }],
});
const table = { type: 'element', tagName: 'div', children: [] };

describe('names of tables for screen readers', () => {
  test('two tables with the same headers are told apart by the titles above them', () => {
    const siblings = [title('Your files'), text('\n'), table, text('\n'), title('Your numbers:'), text('\n'), table];
    const name = tableNamer();
    expect(name(['Expected', 'If not'], siblings, 2)).toBe('Table: Your files. Expected, If not');
    expect(name(['Expected', 'If not'], siblings, 6)).toBe('Table: Your numbers. Expected, If not');
  });

  test('without titles, the second gets a number', () => {
    const name = tableNamer();
    expect(name(['A', 'B'], [table], 0)).toBe('Table: A, B');
    expect(name(['A', 'B'], [table], 0)).toBe('Table: A, B (2)');
  });

  test('a paragraph that only begins in bold is no title', () => {
    const paragraph = {
      type: 'paragraph',
      children: [{ type: 'strong', children: [text('Check')] }, text(' the table.')],
    };
    expect(tableNamer()(['A'], [paragraph, table], 1)).toBe('Table: A');
  });
});
