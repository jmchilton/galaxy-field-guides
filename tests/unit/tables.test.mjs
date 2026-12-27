import { describe, expect, test } from 'vitest';
import rehypeScrollableTables from '../../src/markdown/rehype-scrollable-tables.mjs';
import rehypeTableColumns from '../../src/markdown/rehype-table-columns.mjs';

const element = (tagName, children) => ({ type: 'element', tagName, properties: {}, children });
/** For each column: "one line", "phrases", "sentences" or "wraps". */
function columnsOf(...rows) {
  const row = (cells, tag) =>
    element(
      'tr',
      cells.map((value) => element(tag, [{ type: 'text', value }]))
    );
  const [head, ...body] = rows;
  const lines = [row(head, 'th'), ...body.map((cells) => row(cells, 'td'))];
  const tree = { type: 'root', children: [element('table', lines)] };
  rehypeScrollableTables()(tree);
  rehypeTableColumns()(tree);
  return head.map((_, i) => {
    const classes = new Set(lines.map((line) => line.children[i].properties.className?.join(' ') ?? ''));
    expect(classes.size, `column ${i + 1} has one rule for all cells`).toBe(1);
    return { 'whitespace-nowrap': 'one line', 'phrase-column': 'phrases', 'text-column': 'sentences', '': 'wraps' }[
      [...classes][0]
    ];
  });
}
const SENTENCE = 'Delete titles and empty rows above the headers';

describe('which table cells stay on one line', () => {
  test('a short cell wraps when its column has sentences', () => {
    expect(
      columnsOf(
        ['Message', 'What to do'],
        ['"Failed to find any URI"', SENTENCE],
        ['"An internal server error"', 'Wait']
      )
    ).toEqual(['sentences', 'sentences']);
  });

  test('names and numbers stay whole beside sentences', () => {
    expect(columnsOf(['Column', 'What it holds'], ['adj.P.Val', SENTENCE], ['SRR5085167', SENTENCE])).toEqual([
      'one line',
      'sentences',
    ]);
  });

  test('short phrases beside sentences may wrap on a phone', () => {
    expect(columnsOf(['Your column holds', 'Notes'], ['Links to paired files', SENTENCE])).toEqual([
      'phrases',
      'sentences',
    ]);
  });

  test('a long header alone makes no column of sentences', () => {
    expect(columnsOf(['sample', 'normalized reads of YER164W'], ['SRR5085167', '15.9'])).toEqual(['one line', 'wraps']);
  });

  test('a table with only short cells stays whole', () => {
    expect(columnsOf(['Header in the lab sheet', 'Change it to'], ['Phage', 'Outer List Identifier'])).toEqual([
      'one line',
      'one line',
    ]);
  });
});
