import { toString } from 'mdast-util-to-string';

/** The text of a paragraph that is only bold, which is how a guide writes a table's title. Reads mdast and hast. */
function titleIn(node) {
  if (node?.type !== 'paragraph' && node?.tagName !== 'p') return '';
  const parts = node.children.filter((child) => child.type !== 'text' || child.value.trim());
  const isTitle = parts.length === 1 && (parts[0].type === 'strong' || parts[0].tagName === 'strong');
  return isTitle ? toString(parts[0]).trim().replace(/[.:]$/, '') : '';
}

/**
 * Names the tables of one page for screen readers: the title right above, if there is one, and the headers. No two
 * names are the same, or readers can't tell the tables apart in a list of regions.
 */
export function tableNamer() {
  const used = new Map();
  return (headers, siblings = [], index = 0) => {
    const before = siblings.slice(0, index).findLast((node) => node.type !== 'text' || node.value.trim());
    const title = titleIn(before);
    const name = `Table: ${title && `${title}. `}${headers.join(', ')}`;
    const count = (used.get(name) ?? 0) + 1;
    used.set(name, count);
    return count === 1 ? name : `${name} (${count})`;
  };
}
