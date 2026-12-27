/** Gives scrolling tables a name that says what is in them. Runs after rehype-scrollable-tables, a copy from the hub. */
import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';
import { tableNamer } from './table-name.mjs';

export default function rehypeTableNames() {
  return (tree) => {
    const nameTable = tableNamer();
    visit(tree, { type: 'element', tagName: 'div' }, (wrapper, index, parent) => {
      if (!wrapper.properties.className?.includes('table-wrapper')) return;
      const headers = [];
      visit(wrapper, { type: 'element', tagName: 'th' }, (cell) => void headers.push(toString(cell).trim()));
      const named = headers.filter(Boolean);
      if (named.length) wrapper.properties.ariaLabel = nameTable(named, parent.children, index);
    });
  };
}
