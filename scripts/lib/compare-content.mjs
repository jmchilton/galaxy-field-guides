/**
 * Checks that a rendered copy of a guide still has everything the guide has. Both become one list of words, pictures
 * and step IDs in reading order. Each word knows what it is inside (step, box, table cell, solution, heading) and how
 * it is written (bold, code, link), so a part that moved or lost its meaning shows too. Code boxes are compared character
 * by character as well, because readers copy them.
 */
import path from 'node:path';
import rehypeParse from 'rehype-parse';
import rehypeRaw from 'rehype-raw';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { boxLabel, BOXES, parseMarkdown, stepId } from '../../src/markdown/guide-syntax.mjs';

/** Pandoc and Astro turn straight quotes, dashes and dots into typographic ones. That isn't a loss. */
const plain = (text) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]|--+/g, '-')
    .replace(/…/g, '...')
    .replace(/[\u200b\u00a0\u202f]/g, ' ');

const MARKS = { strong: 'bold', em: 'italic', code: 'code', del: 'struck', sub: 'sub', sup: 'sup', kbd: 'key' };
const INLINE = new Set([...Object.keys(MARKS), 'a', 'span']);
const PLACES = { summary: 'the label of a fold-out', details: 'a fold-out', pre: 'a code block', table: 'a table' };
const STEP = /^s\d+\.\d+$/;

/** The guide as a browser would see it without any of our markup. */
function render(markdown, { boxes = {}, stepsClass }) {
  const tree = parseMarkdown(markdown);
  visit(tree, (node) => {
    if (node.type === 'blockquote') {
      const kind = BOXES[boxLabel(node)]?.kind;
      if (boxes[kind]) node.data = { hName: 'div', hProperties: { className: [boxes[kind]] } };
    }
    if (stepsClass && node.type === 'list' && stepId(node.children[0])) {
      node.data = { hProperties: { className: [stepsClass] } };
    }
    if (stepsClass && node.type === 'listItem' && stepId(node)) {
      const number = { type: 'strong', children: [{ type: 'text', value: stepId(node).slice(1) }] };
      node.children[0].children.splice(2, 0, number, { type: 'text', value: ' ' });
    }
  });
  return unified().use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw).runSync(tree);
}

const classes = (node) => node.properties?.className ?? [];

/** What an element adds to the place of the words in it, or null. */
function place(node, parent, boxNames, stepsClass) {
  const { tagName, properties } = node;
  const position = (names) =>
    parent.children.filter((child) => names.includes(child.tagName)).findIndex((child) => child === node) + 1;
  const box = classes(node).find((name) => boxNames.has(name));
  if (box) return `a ${box} box`;
  if (stepsClass && classes(node).includes(stepsClass)) return 'the steps';
  if (/^h[1-6]$/.test(tagName)) return `a level ${tagName[1]} heading`;
  if (tagName === 'blockquote') return 'a quotation';
  if (tagName === 'li') {
    if (parent.tagName !== 'ol') return 'a bullet';
    return `item ${properties.value ?? Number(parent.properties.start ?? 1) + position(['li']) - 1}`;
  }
  if (tagName === 'th' || tagName === 'td') {
    return `${tagName === 'th' ? 'header' : 'cell'} ${position(['th', 'td'])}`;
  }
  return PLACES[tagName] ?? null;
}

/**
 * Lists the words, pictures and step IDs of a page in reading order.
 * `inside` is false until the first comment that `markers.start` matches, if there are markers.
 */
function read(root, { boxes = {}, skip = () => false, href = (url) => url, markers, stepsClass } = {}) {
  const boxNames = new Set(Object.values(boxes));
  const found = { words: [], images: [], steps: [], code: [], ids: new Set(), blocks: [] };
  let inside = !markers;
  let word = null;
  let rows = 0;

  const addText = (text, where, marks) => {
    // Nothing may change in code: `--x` and `-x` are two options
    const isCode = marks.has('code') || where.includes(PLACES.pre);
    for (const part of (isCode ? text : plain(text)).split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s/.test(part)) {
        word = null;
        continue;
      }
      if (!word) found.words.push((word = { text: '', place: where.join(', '), runs: [] }));
      word.text += part;
      const written = [...marks].sort().join(', ');
      const last = word.runs.at(-1);
      if (last?.marks === written) last.text += part;
      else word.runs.push({ text: part, marks: written });
    }
  };

  const walk = (node, parent, where, marks, caption) => {
    if (node.type === 'comment' && markers) {
      if (markers.start.test(node.value)) inside = true;
      if (markers.end.test(node.value)) inside = false;
      word = null;
    }
    if (node.type === 'text') {
      if (inside) addText(node.value, where, marks);
      else found.blocks.at(-1)?.text.push(node.value);
    }
    if (node.type !== 'element') {
      for (const child of node.children ?? []) walk(child, node, where, marks, caption);
      return;
    }
    const { tagName, properties } = node;
    if (['script', 'style', 'template'].includes(tagName)) return;
    if (properties.id) {
      found.ids.add(String(properties.id));
      if (inside && STEP.test(properties.id)) found.steps.push({ id: properties.id, at: found.words.length });
    }
    if (classes(node).some((name) => ['sr-only', 'visually-hidden'].includes(name)) || skip(node)) return;
    if (!INLINE.has(tagName)) {
      word = null;
      if (!inside) found.blocks.push({ text: [], links: [], place: where.join(', ') });
    }
    if (tagName === 'table') rows = 0;
    if (tagName === 'tr') where = [...where, `row ${++rows}`];
    const added = place(node, parent, boxNames, stepsClass);
    if (added) where = [...where, added];
    if (MARKS[tagName]) marks = new Set([...marks, MARKS[tagName]]);
    if (tagName === 'a' && properties.href) {
      const url = href(decodeURI(String(properties.href)));
      marks = new Set([...marks, `link to ${url}`]);
      if (!inside) found.blocks.at(-1)?.links.push(url);
    }
    if (tagName === 'figure') {
      const words = [];
      visit(node, { tagName: 'figcaption' }, (part) => void visit(part, 'text', ({ value }) => void words.push(value)));
      caption = words.join('');
    }
    if (tagName === 'figcaption') return;
    if (tagName === 'pre' && inside) {
      // Not a button that the copy may have beside the code
      const code = node.children.find((child) => child.tagName === 'code') ?? node;
      let text = '';
      visit(code, 'text', ({ value }) => void (text += value));
      found.code.push(text);
    }
    if (tagName === 'img' && inside) {
      found.images.push({
        name: path.basename(decodeURI(String(properties.src))),
        alt: plain(properties.alt ?? ''),
        caption: plain(caption ?? properties.title ?? '').trim(),
        at: found.words.length,
        place: where.join(', '),
      });
    }
    for (const child of node.children) walk(child, node, where, marks, caption);
    if (!INLINE.has(tagName)) {
      word = null;
      // What follows a block belongs to the block around it
      if (!inside) found.blocks.push({ text: [], links: [], place: where.join(', ') });
    }
  };
  walk(root, null, [], new Set(), undefined);
  return found;
}

/** The same name, or the one Astro gives a resized picture: chart.png becomes chart.Dk3_x9aB_Z1abc.webp. */
function sameName(wanted, copy) {
  const { name } = path.parse(wanted);
  return copy === wanted || (copy.startsWith(`${name}.`) && /^[\w-]{8}(_\w+)?\.\w+$/.test(copy.slice(name.length + 1)));
}

const quote = (words) => `"${words.map((word) => word.text).join(' ')}"`;
const parse = (html) => unified().use(rehypeParse, { fragment: true }).parse(html);

/** The first difference in each code box. Tabs, spaces at the end of a line and line breaks count. */
function compareCode(guide, copy) {
  const problems = [];
  if (guide.length !== copy.length)
    problems.push(`the guide has ${guide.length} code box(es), the copy ${copy.length}`);
  for (let i = 0; i < Math.min(guide.length, copy.length); i++) {
    // A renderer may or may not write the line break that ends a box, and readers don't see it
    const wanted = guide[i].replace(/\n$/, '');
    if (copy[i] === wanted || copy[i] === `${wanted}\n`) continue;
    const [a, b] = [wanted.split('\n'), copy[i].split('\n')];
    const line = a.findIndex((text, n) => text !== b[n]);
    const at = line < 0 ? a.length : line;
    const show = (text) => (text === undefined ? 'nothing' : JSON.stringify(text));
    problems.push(
      `code box ${i + 1}, line ${at + 1} isn't the same character by character. ` +
        `Guide: ${show(a[at])} Copy: ${show(b[at])}`
    );
  }
  return problems;
}

/** Differences in where words are or how they are written, with neighbours that changed alike in one message. */
function compareWords(guide, copy, count, describe) {
  const problems = [];
  let previous = null;
  for (let i = 0; i < count; i++) {
    const [wanted, found] = [describe(guide[i]), describe(copy[i])];
    if (wanted === found) {
      previous = null;
      continue;
    }
    if (previous?.wanted === wanted && previous.found === found) previous.words.push(guide[i]);
    else problems.push((previous = { wanted, found, words: [guide[i]] }));
  }
  return problems.map(({ wanted, found, words }) => {
    const text = words.length > 8 ? `${quote(words.slice(0, 8)).slice(0, -1)}..."` : quote(words);
    return `${text}: in the guide it is ${wanted}, in the copy ${found}`;
  });
}

/**
 * @param {string} markdown The guide body, with FAQs filled in
 * @param {string} html The rendered copy
 * @param {object} [options]
 * @param {(node: object) => boolean} [options.isBody] Finds the element that holds the guide body. Default: all of it
 * @param {{ start: RegExp, end: RegExp }} [options.markers] Comments around the guide body, instead of isBody
 * @param {(node: object) => boolean} [options.skip] Parts of the copy that aren't in the guide
 * @param {Record<string, string>} [options.boxes] The class that each kind of box has in the copy. Default: quotations
 * @param {string} [options.stepsClass] Set if each step starts with its number, as on the page: the class around the
 *   lists of steps, which hides the numbers of the list itself
 * @param {(url: string) => string} [options.href] Turns an address in the copy into the one in the guide
 * @returns {string[]} What is missing or different
 */
export function compareContent(markdown, html, { isBody, ...options } = {}) {
  const page = parse(html);
  let root = page;
  if (isBody) {
    root = null;
    visit(page, 'element', (node) => {
      if (!root && isBody(node)) root = node;
    });
    if (!root) return ['the guide body is not on the page'];
  }
  const guide = read(render(markdown, options), { ...options, markers: undefined, skip: undefined, href: undefined });
  const copy = read(root, options);
  const { ids } = root === page ? copy : read(page);

  const problems = [];
  const texts = [guide, copy].map(({ words }) => words.map((word) => word.text));
  let same = texts[0].findIndex((text, i) => text !== texts[1][i]);
  if (same < 0) same = texts[0].length;
  const textIsWhole = same === texts[0].length && texts[0].length === texts[1].length;
  if (!textIsWhole) {
    const from = Math.max(0, same - 4);
    const show = (list) => list.slice(from, from + 12).join(' ');
    problems.push(`the text differs. Guide: "...${show(texts[0])}..." Copy: "...${show(texts[1])}..."`);
  }
  problems.push(...compareCode(guide.code, copy.code));
  problems.push(...compareWords(guide.words, copy.words, same, (word) => word.place || 'running text'));
  problems.push(
    ...compareWords(guide.words, copy.words, same, (word) =>
      word.runs.length === 1
        ? word.runs[0].marks || 'plain'
        : word.runs.map((run) => `"${run.text}" ${run.marks || 'plain'}`).join(' + ')
    )
  );

  // Where a part stands can be compared only while the words before it are the same
  const moved = (wanted, found) =>
    Math.min(wanted.at, found.at) <= same && (wanted.at !== found.at || wanted.place !== found.place);
  for (const step of guide.steps) {
    const found = copy.steps.find(({ id }) => id === step.id);
    if (!found) problems.push(`step ${step.id} is missing`);
    else if (moved(step, found)) problems.push(`the ID ${step.id} is not at its step`);
  }
  for (const image of guide.images) {
    const found = copy.images.find(({ name }) => sameName(image.name, name));
    if (!found) problems.push(`the picture ${image.name} is missing`);
    else {
      if (found.alt !== image.alt) problems.push(`the picture ${image.name} lost its alt text`);
      if (found.caption !== image.caption) problems.push(`the picture ${image.name} has another caption`);
      if (moved(image, found)) problems.push(`the picture ${image.name} is in another place`);
    }
  }
  if (copy.images.length > guide.images.length) problems.push('the copy has more pictures than the guide');
  const marks = copy.words.flatMap(({ runs }) => runs.map((run) => run.marks)).join(', ');
  for (const [, id] of new Set(marks.matchAll(/link to #([^\s,]+)/g))) {
    if (!ids.has(id)) problems.push(`the link #${id} leads nowhere`);
  }
  const shown = problems.slice(0, 12);
  if (problems.length > shown.length) shown.push(`and ${problems.length - shown.length} more differences`);
  return shown;
}

/**
 * Checks what a copy says around the guide body.
 * @param {string} html The rendered copy
 * @param {{ what: string, text: string, href?: string, box?: string }[]} parts What must be there
 * @param {object} options As for compareContent, with markers
 */
export function missingAround(html, parts, options) {
  const squeeze = (text) => plain(text).replace(/\s+/g, ' ').trim();
  const { blocks } = read(parse(html), options);
  const places = blocks.map(({ text, links, place }) => ({ text: squeeze(text.join('')), links, place }));
  return parts
    .filter(
      ({ text, href, box }) =>
        !places.some(
          (block) =>
            block.text.includes(squeeze(text)) &&
            (!href || block.links.includes(decodeURI(href))) &&
            (!box || block.place.includes(`a ${box} box`))
        )
    )
    .map(({ what, text }) => `${what} is missing: "${text}"`);
}
