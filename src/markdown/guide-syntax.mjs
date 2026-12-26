/**
 * Reads the patterns described in docs/CONTENT.md from a Markdown tree: steps, boxes, images, links.
 * The site plugin, the validator and the converters all use this, so they agree on what a step is.
 */
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { toString } from 'mdast-util-to-string';
import { SKIP, visit } from 'unist-util-visit';

export const BOXES = {
  'Expected result': { kind: 'expected' },
  Question: { kind: 'question', summary: 'Solution' },
  'Likely mistake': { kind: 'mistake' },
  Tip: { kind: 'tip' },
  Background: { kind: 'background' },
  Warning: { kind: 'warning' },
  'Your turn': { kind: 'your-turn', summary: 'Check your answer' },
};

const ALLOWED_HTML = new Set(['a', 'details', 'summary', 'br', 'sub', 'sup', 'kbd', 'slot']);
const STEP_ANCHOR = /^<a id="(s\d+\.\d+)">$/;
const SLOT = /^<slot name="([^"]+)" \/>$/;

export const parseMarkdown = (markdown) => unified().use(remarkParse).use(remarkGfm).parse(markdown);

export const plainText = (node) => toString(node, { includeHtml: false }).replace(/\s+/g, ' ').trim();

const line = (node) => node.position?.start.line ?? 0;

/** The step ID a list item starts with, or null. */
export function stepId(item) {
  const first = item.children[0]?.type === 'paragraph' ? item.children[0].children[0] : undefined;
  return first?.type === 'html' ? (STEP_ANCHOR.exec(first.value)?.[1] ?? null) : null;
}

/** The bold label a quotation starts with ("Tip:"), without its colon, or null. */
export function boxLabel(quote) {
  const first = quote.children[0]?.type === 'paragraph' ? quote.children[0].children[0] : undefined;
  if (first?.type !== 'strong') return null;
  const label = plainText(first);
  return label.endsWith(':') ? label.slice(0, -1) : null;
}

/** The name in a `<slot name="..." />` line, or null. */
export const slotName = (node) => (node.type === 'html' ? (SLOT.exec(node.value.trim())?.[1] ?? null) : null);

/** Slots that have a line of their own, also inside a step or a quotation. */
const visitSlots = (tree, found) =>
  visit(tree, 'html', (node, index, parent) => {
    const name = parent.type === 'paragraph' ? null : slotName(node);
    return name ? found(name, node, index, parent) : undefined;
  });

/**
 * Puts the text of each embedded FAQ in the tree, for the site.
 * @param {(name: string) => string} read
 */
export const expandFaqTree = (tree, read) =>
  visitSlots(tree, (name, _, index, parent) => {
    const faq = parseMarkdown(read(name)).children;
    parent.children.splice(index, 1, ...faq);
    return [SKIP, index + faq.length];
  });

/** The same for Markdown text, for everything that isn't the site. Keeps the FAQ inside its step or quotation. */
export function expandFaqText(markdown, read) {
  const slots = [];
  visitSlots(parseMarkdown(markdown), (name, { position }) => void slots.push({ name, position }));
  return slots.reduceRight((text, { name, position: { start, end } }) => {
    const before = text.slice(text.lastIndexOf('\n', start.offset - 1) + 1, start.offset);
    const prefix = before.replace(/[^>\s]/g, ' ');
    const lines = read(name).split('\n');
    const faq = lines.map((line, i) => (i && (line || prefix.trim()) ? prefix + line : line)).join('\n');
    return text.slice(0, start.offset) + faq + text.slice(end.offset);
  }, markdown);
}

function firstParagraphWithoutLabel(quote) {
  const [, ...rest] = quote.children[0].children;
  return plainText({ type: 'paragraph', children: rest });
}

function readStep(item, id, section) {
  const step = { id, section, line: line(item), labels: [], expected: null, images: [] };
  let expectedBoxes = 0;
  visit(item, (node) => {
    if (node.type === 'image') step.images.push({ url: node.url, line: line(node) });
    if (node.type === 'blockquote') {
      if (boxLabel(node) === 'Expected result') {
        expectedBoxes++;
        step.expected = firstParagraphWithoutLabel(node);
      }
      visit(node, 'image', (image) => void step.images.push({ url: image.url, line: line(image) }));
      return SKIP;
    }
    if (node.type === 'strong') {
      const text = plainText(node);
      if (!step.labels.includes(text)) step.labels.push(text);
    }
  });
  return { step, expectedBoxes };
}

function checkBox(quote, inStep, problem) {
  const label = boxLabel(quote);
  if (!label) return null;
  const box = BOXES[label];
  if (!box) {
    problem(quote, `unknown box label "${label}:". Use one of: ${Object.keys(BOXES).join(', ')}`);
    return null;
  }
  if (box.kind === 'expected' && !inStep) {
    problem(quote, 'an "Expected result" box must be inside a step. Indent it by three spaces under the step');
  }
  if (box.kind === 'mistake') {
    const recovery = quote.children.some(
      (child) =>
        child.type === 'paragraph' &&
        child.children[0]?.type === 'strong' &&
        plainText(child.children[0]) === 'Recovery:'
    );
    if (!recovery) problem(quote, 'a "Likely mistake" box needs a paragraph that starts with **Recovery:**');
  }
  if (box.summary) {
    const summaries = quote.children.filter((child) => child.type === 'html').map((child) => child.value);
    if (!summaries.some((html) => html.includes(`<summary>${box.summary}</summary>`))) {
      problem(quote, `a "${label}" box needs <details> with <summary>${box.summary}</summary>`);
    }
  }
  return { kind: box.kind, label, line: line(quote), text: plainText(quote), inStep };
}

function checkHtml(node, problem) {
  for (const [, closing, name] of node.value.matchAll(/<(\/?)([a-zA-Z][\w-]*)/g)) {
    if (!ALLOWED_HTML.has(name)) problem(node, `<${closing}${name}> isn't allowed. Use Markdown instead`);
  }
  if (node.value.startsWith('<!--')) problem(node, "HTML comments aren't allowed, because MDX can't read them");
  if (node.value.includes('<slot') && !slotName(node)) {
    problem(node, 'write an embedded FAQ as <slot name="/gtn-faqs/<name>" /> on a line of its own');
  }
  if (/<details>/.test(node.value) && /<\/details>/.test(node.value)) {
    problem(
      node,
      'leave a blank line after </summary> and before </details>, or the text inside is not read as Markdown'
    );
  }
  if (/<a (?!id="s\d+\.\d+">)/.test(node.value)) problem(node, 'use <a> only for step IDs: <a id="s2.1"></a>');
}

/**
 * @typedef {{ id: string, section: string | null, line: number, labels: string[], expected: string | null,
 *   images: { url: string, line: number }[] }} Step
 * @typedef {{ tree: import('mdast').Root, steps: Step[],
 *   headings: { depth: number, text: string, line: number }[],
 *   boxes: { kind: string, label: string, line: number, text: string, inStep: boolean }[],
 *   images: { url: string, alt: string, title?: string | null, line: number }[],
 *   links: { url: string, text: string, line: number }[],
 *   slots: { name: string, line: number }[], problems: { line: number, message: string }[] }} Page
 */

/**
 * Everything the validator and converters need to know about a page, plus the syntax problems found.
 * @param {string} markdown
 */
export function readGuide(markdown) {
  const tree = parseMarkdown(markdown);
  /** @type {Page} */
  const page = { tree, headings: [], steps: [], boxes: [], images: [], links: [], slots: [], problems: [] };
  const problem = (node, message) => page.problems.push({ line: line(node), message });
  let section = null;
  let depth = 1;

  const walk = (node, inStep) => {
    switch (node.type) {
      case 'paragraph':
        for (const child of node.children.filter(slotName)) {
          problem(child, 'an embedded FAQ needs a line of its own, with an empty line before it');
        }
        break;
      case 'heading': {
        const text = plainText(node);
        if (node.depth === 1) problem(node, 'start headings at ##. The title comes from the frontmatter');
        else if (node.depth > depth + 1) problem(node, `heading jumps from level ${depth} to level ${node.depth}`);
        depth = Math.max(node.depth, 1);
        if (node.depth === 2) section = { text, number: /^(\d+)\. /.exec(text)?.[1] ?? null };
        page.headings.push({ depth: node.depth, text, line: line(node) });
        break;
      }
      case 'list': {
        const ids = node.children.map(stepId);
        if (ids.some(Boolean)) {
          if (!node.ordered) problem(node, 'steps go in a numbered list');
          node.children.forEach((item, index) => {
            const id = ids[index];
            if (!id) return problem(item, 'this list has steps, so every item needs an ID: 1. <a id="s2.1"></a>Text');
            const { step, expectedBoxes } = readStep(item, id, section?.text ?? null);
            page.steps.push(step);
            if (!section?.number || !id.startsWith(`s${section.number}.`)) {
              problem(
                item,
                `step ${id} is under "${section?.text ?? 'no heading'}". That heading must start with "${id.slice(1).split('.')[0]}. "`
              );
            }
            if (expectedBoxes > 1) problem(item, `step ${id} has more than one "Expected result" box`);
            if (step.images.length > 1) problem(item, `step ${id} has more than one screenshot. Split the step`);
          });
        }
        break;
      }
      case 'blockquote': {
        const box = checkBox(node, inStep, problem);
        if (box) page.boxes.push(box);
        break;
      }
      case 'image':
        page.images.push({ url: node.url, alt: node.alt ?? '', title: node.title, line: line(node) });
        break;
      case 'link':
        if (markdown[node.position.start.offset] !== '[')
          problem(node, 'write links as [text](https://...), not as a bare address');
        page.links.push({ url: node.url, text: plainText(node), line: line(node) });
        break;
      case 'html': {
        checkHtml(node, problem);
        const name = slotName(node);
        if (name) page.slots.push({ name, line: line(node) });
        break;
      }
      case 'text':
        if (/[{}<]/.test(node.value))
          problem(node, "{, } and < aren't allowed outside code, because MDX reads them as code");
        break;
    }
    const childInStep = inStep || (node.type === 'listItem' && stepId(node) !== null);
    for (const child of node.children ?? []) walk(child, childInStep);
  };
  walk(tree, false);
  return page;
}
