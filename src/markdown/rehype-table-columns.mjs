/**
 * Decides by column which table cells may wrap. rehype-scrollable-tables, a copy from the hub, keeps every short cell
 * on one line, even in a column of sentences. That widens the column with the least text and squeezes the others.
 *
 * - A table with only short cells stays as the hub's plugin made it.
 * - In other tables, a column whose cells all have at most 16 characters (names, numbers) stays on one line.
 * - A column of short phrases, up to 24 characters, stays on one line where there is room, and wraps on a phone.
 * - A column with sentences wraps, and has a least width. prose.css has the widths.
 */
import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';

const NOWRAP = 'whitespace-nowrap';
const NAME_CHARS = 16;
/** The limit of the hub's plugin for a short cell. */
const SHORT_CHARS = 24;

const isElement =
  (...names) =>
  (node) =>
    node.type === 'element' && names.includes(node.tagName);
const lengthOf = (cell) => toString(cell).replace(/\s+/g, ' ').trim().length;

export default function rehypeTableColumns() {
  return (tree) => {
    visit(tree, isElement('table'), (table) => {
      const columns = [];
      visit(table, isElement('tr'), (row) => {
        row.children.filter(isElement('td', 'th')).forEach((cell, i) => (columns[i] ??= []).push(cell));
      });
      if (columns.flat().every((cell) => lengthOf(cell) <= SHORT_CHARS)) return;
      for (const cells of columns) {
        if (cells.every((cell) => lengthOf(cell) <= NAME_CHARS)) continue;
        const kind = cells.every((cell) => lengthOf(cell) <= SHORT_CHARS)
          ? ['phrase-column']
          : cells.some((cell) => cell.tagName === 'td' && lengthOf(cell) > SHORT_CHARS)
            ? ['text-column']
            : [];
        for (const { properties } of cells) {
          const kept = (properties.className ?? []).filter((name) => name !== NOWRAP);
          properties.className = [...kept, ...kind];
        }
      }
    });
  };
}
