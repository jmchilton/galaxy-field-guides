/** Checks that a rendered copy of a guide still has everything the guide has: every word in order, and every part. */
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import { readGuide } from '../../src/markdown/guide-syntax.mjs';

/** Pandoc and Astro turn straight quotes, dashes and dots into typographic ones. That isn't a loss. */
const words = (text) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]|--+/g, '-')
    .replace(/…/g, '...')
    .replace(/[\u200b\u00a0\u202f]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const BLOCKS = new Set(['paragraph', 'heading', 'tableCell', 'listItem', 'code', 'break']);
const PHRASING = new Set(['paragraph', 'heading', 'tableCell', 'link', 'strong', 'emphasis', 'delete']);

/** Words in reading order. Picture captions and alt text are compared separately. */
function sourceWords(tree) {
  let text = '';
  visit(tree, (node, _, parent) => {
    const inlineHtml = node.type === 'html' && PHRASING.has(parent.type) && !node.value.startsWith('<br');
    if (BLOCKS.has(node.type) || (node.type === 'html' && !inlineHtml)) text += ' ';
    if (node.type === 'html') text += node.value.replace(/<[^>]*>/g, '');
    else if ('value' in node) text += node.value;
  });
  return words(text);
}

const has = (node, name) => (node.properties?.className ?? []).includes(name);
const INLINE = new Set(['a', 'code', 'em', 'strong', 'span', 'sub', 'sup', 'kbd', 'del']);

function hastText(node, skip) {
  let text = '';
  visit(node, (child) => {
    if (child.type === 'element') {
      if (skip(child)) return SKIP;
      if (!INLINE.has(child.tagName)) text += ' ';
    }
    if (child.type === 'text') text += child.value;
  });
  return text;
}

/**
 * @param {string} markdown The guide body, with FAQs filled in
 * @param {string} html The rendered copy
 * @param {object} [options]
 * @param {(node: object) => boolean} [options.isBody] Finds the element that holds the guide body. Default: all of it
 * @param {(node: object) => boolean} [options.skip] Parts of the copy that aren't in the guide
 * @returns {string[]} What is missing or different
 */
export function compareContent(markdown, html, { isBody, skip = () => false } = {}) {
  const page = readGuide(markdown);
  let root = unified().use(rehypeParse, { fragment: true }).parse(html);
  if (isBody) {
    const tree = root;
    root = null;
    visit(tree, 'element', (node) => {
      if (!root && isBody(node)) root = node;
    });
    if (!root) return ['the guide body is not on the page'];
  }
  const found = { ids: new Set(), images: [], links: [], tables: 0, details: 0, items: 0 };
  visit(root, 'element', (node) => {
    const { tagName, properties } = node;
    if (properties.id) found.ids.add(String(properties.id));
    if (tagName === 'img') found.images.push(properties);
    if (tagName === 'a' && properties.href) found.links.push(String(properties.href));
    if (tagName === 'table') found.tables++;
    if (tagName === 'details') found.details++;
    if (tagName === 'li') found.items++;
  });
  const wanted = { tables: 0, details: 0, items: 0 };
  visit(page.tree, (node) => {
    if (node.type === 'table') wanted.tables++;
    if (node.type === 'listItem') wanted.items++;
    if (node.type === 'html') wanted.details += node.value.match(/<details>/g)?.length ?? 0;
  });

  const problems = [];
  for (const { id } of page.steps) if (!found.ids.has(id)) problems.push(`step ${id} is missing`);
  for (const [name, count] of Object.entries(wanted)) {
    if (found[name] !== count) problems.push(`${name}: the guide has ${count}, the copy has ${found[name]}`);
  }
  for (const image of page.images) {
    const name = image.url
      .split('/')
      .pop()
      .replace(/\.\w+$/, '');
    if (!found.images.some((copy) => copy.alt === image.alt && String(copy.src).includes(name))) {
      problems.push(`the picture ${image.url} is missing or lost its alt text`);
    }
  }
  for (const { url } of page.links) {
    const end = url.replace(/^\/|^files\//, '').replace(/\/$/, '');
    if (!found.links.some((href) => decodeURI(href).replace(/\/$/, '').endsWith(decodeURI(end)))) {
      problems.push(`the link ${url} is missing`);
    }
  }
  const before = sourceWords(page.tree);
  const after = words(hastText(root, (node) => node.tagName === 'figcaption' || has(node, 'sr-only') || skip(node)));
  const i = before.findIndex((word, index) => word !== after[index]);
  if (i >= 0 || after.length !== before.length) {
    const from = Math.max(0, (i < 0 ? before.length : i) - 4);
    const show = (list) => list.slice(from, from + 12).join(' ');
    problems.push(`the text differs. Guide: "...${show(before)}..." Copy: "...${show(after)}..."`);
  }
  return problems;
}
