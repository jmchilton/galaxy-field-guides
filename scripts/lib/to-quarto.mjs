/**
 * Turns a guide into a chapter for an OTTR Quarto book. The page is Markdown already, so most of it stays word for word:
 * boxes become OTTR's boxes, addresses change, and the places where Pandoc reads Markdown differently are adjusted.
 */
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { visit } from 'unist-util-visit';
import { boxLabel, BOXES, parseMarkdown, plainText, stepId } from '../../src/markdown/guide-syntax.mjs';
import { questionOf } from '../../src/markdown/remark-field-guide.mjs';
import { tableNamer } from '../../src/markdown/table-name.mjs';

/** The box styles in the OTTR template's assets/style.css. */
export const OTTR_BOX = {
  expected: 'notice',
  question: 'reflection',
  mistake: 'warning',
  tip: 'notice',
  background: 'notice',
  warning: 'warning',
  'your-turn': 'reflection',
};

/** Around each list of steps. The chapter's style hides the list's own numbers there, because each step has ours. */
export const STEPS_CLASS = 'guide-steps';

/** Around each table. The chapter's style lets a wide table scroll in it, so that the page doesn't on a phone. */
export const TABLE_CLASS = 'guide-table';

/** Applies `{ start, end, text }` edits to a string. */
function applyEdits(source, edits) {
  let result = source;
  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start || b.end - a.end)) {
    result = result.slice(0, start) + text + result.slice(end);
  }
  return result;
}

const at = (node) => ({ start: node.position.start.offset, end: node.position.end.offset });
const attribute = (text) => text.replaceAll('\\', '\\\\').replaceAll('"', '\\"');

/** Links, pictures, headings, step IDs and characters that Pandoc would read as math or citations. */
function convertInline(source, { slug, siteUrl }) {
  const edits = [];
  const slugger = new GithubSlugger();
  visit(parseMarkdown(source), (node, _, parent) => {
    if (node.type === 'heading') {
      // The guide numbers its own sections, and links use the IDs that the page has
      const end = at(node).end;
      edits.push({ start: end, end, text: ` {#${slugger.slug(plainText(node))} .unnumbered}` });
    }
    if (node.type === 'listItem') {
      const id = stepId(node);
      if (id) {
        const [open, close] = node.children[0].children;
        edits.push({ start: at(open).start, end: at(close).end, text: `[]{#${id}}**${id.slice(1)}** ` });
      }
    }
    if (node.type === 'image') {
      const file = `resources/images/${slug}/${path.basename(node.url)}`;
      edits.push({ ...at(node), text: `![${node.title ?? ''}](${file}){fig-alt="${attribute(node.alt)}" .border}` });
    }
    if (node.type === 'link') {
      const url = node.url.startsWith('files/')
        ? `resources/files/${slug}/${node.url.slice('files/'.length)}`
        : node.url.startsWith('/')
          ? siteUrl + node.url
          : node.url;
      const last = at(node.children.at(-1)).end;
      if (url !== node.url) edits.push({ start: last, end: at(node).end, text: `](${url})` });
    }
    if (node.type === 'text' && parent.type !== 'link') {
      const { start, end } = at(node);
      for (const { index } of source.slice(start, end).matchAll(/(?<!\\)[$@^~]/g)) {
        edits.push({ start: start + index, end: start + index, text: '\\' });
      }
    }
  });
  return applyEdits(source, edits);
}

/** Pandoc needs a blank line between blocks where CommonMark doesn't. */
function separateBlocks(source) {
  const edits = [];
  visit(parseMarkdown(source), (node) => {
    if (!node.children || node.type === 'table') return;
    node.children.forEach((child, i) => {
      const previous = node.children[i - 1];
      if (!previous || !['list', 'blockquote', 'heading', 'code', 'table', 'paragraph'].includes(child.type)) return;
      if (child.position.start.line !== previous.position.end.line + 1) return;
      const lineStart = source.lastIndexOf('\n', at(child).start) + 1;
      const prefix = source.slice(lineStart, at(child).start);
      edits.push({ start: lineStart, end: lineStart, text: `${prefix.trimEnd()}\n` });
    });
  });
  return applyEdits(source, edits);
}

function wrapSteps(source) {
  const edits = [];
  visit(parseMarkdown(source), 'list', (list) => {
    const { start, end } = at(list);
    if (!/^\d+\. \[\]\{#s\d/.test(source.slice(start, end))) return;
    edits.push({ start, end: start, text: `::: {.${STEPS_CLASS}}\n` }, { start: end, end, text: '\n\n:::' });
  });
  return applyEdits(source, edits);
}

/** As on our page, the frame takes the focus, so that the arrow keys scroll it, and its name says what is in it. */
function frameTables(source) {
  const edits = [];
  const nameTable = tableNamer();
  visit(parseMarkdown(source), 'table', (table, index, parent) => {
    const { start, end } = at(table);
    const prefix = source.slice(source.lastIndexOf('\n', start) + 1, start);
    const headers = table.children[0].children.map((cell) => plainText(cell).trim()).filter(Boolean);
    const name = attribute(nameTable(headers, parent.children, index));
    edits.push(
      { start, end: start, text: `::: {.${TABLE_CLASS} role="region" tabindex="0" aria-label="${name}"}\n${prefix}` },
      { start: end, end, text: `\n${prefix.trimEnd()}\n${prefix}:::` }
    );
  });
  return applyEdits(source, edits);
}

/** As on our page: screen readers hear which question a solution is for. The class is Bootstrap's, which Quarto uses. */
function nameSolution(lines, summary, question) {
  const at = lines.findIndex((line) => line.includes(`<summary>${summary}</summary>`));
  if (at < 0) return;
  // Pandoc reads Markdown inside HTML too
  const text = question
    .trim()
    .replace(/[^\p{L}\p{N}\s,.?:;'()/=+-]/gu, (character) => `&#${character.codePointAt(0)};`);
  lines[at] = lines[at].replace('</summary>', () => `<span class="visually-hidden">: ${text}</span></summary>`);
}

function convertBoxes(source) {
  const edits = [];
  visit(parseMarkdown(source), 'blockquote', (quote) => {
    const box = BOXES[boxLabel(quote)];
    if (!box) return;
    const { start, end } = at(quote);
    const indent = ' '.repeat(quote.position.start.column - 1);
    const inside = source
      .slice(start, end)
      .split('\n')
      .map((line, i) => (i === 0 ? line : line.slice(indent.length)).replace(/^> ?/, ''))
      .map((line, i) => (line && i > 0 ? indent + line : line));
    if (box.summary) nameSolution(inside, box.summary, questionOf(quote));
    const text = [`::: {.${OTTR_BOX[box.kind]}}`, indent + inside[0], ...inside.slice(1), `${indent}:::`];
    edits.push({ start, end, text: text.join('\n') });
  });
  return applyEdits(source, edits);
}

/** The page body as Quarto Markdown. FAQs must already be filled in. */
export const bodyToQuarto = (source, options) =>
  convertBoxes(frameTables(wrapSteps(separateBlocks(convertInline(source, options)))));
