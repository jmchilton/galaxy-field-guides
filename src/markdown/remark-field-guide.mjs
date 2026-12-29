/**
 * Turns the patterns in docs/CONTENT.md into the markup that src/styles/guide.css styles.
 * Works in any remark pipeline, galaxy-hub's included. Without it the page is ordinary Markdown.
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { SKIP, visit } from 'unist-util-visit';
import { BOXES, boxLabel, expandFaqTree, plainText, stepId } from './guide-syntax.mjs';

const escapeHtml = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const html = (value) => ({ type: 'html', value });

/** A Markdown parent node that renders as `<tagName class="...">`. */
const element = (tagName, className, children) => ({
  type: 'fieldGuideElement',
  data: { hName: tagName, hProperties: { className } },
  children,
});

function setElement(node, tagName, properties) {
  node.data = { ...node.data, hName: tagName, hProperties: { ...node.data?.hProperties, ...properties } };
}

const hidden = (text) => ({
  type: 'fieldGuideElement',
  data: { hName: 'span', hProperties: { className: ['sr-only'] } },
  children: [{ type: 'text', value: text }],
});

function renderBox(quote, id) {
  const box = BOXES[boxLabel(quote)];
  if (!box) return;
  setElement(quote, 'div', { className: ['fg-box', `fg-box--${box.kind}`], role: 'note', ariaLabelledBy: id });
  const [label, following] = quote.children[0].children;
  if (box.summary) nameSolution(quote, box.summary);
  // The label has a line of its own. A screen reader still needs the colon
  label.children = [{ type: 'text', value: plainText(label).slice(0, -1) }, hidden(': ')];
  setElement(label, 'strong', { className: ['fg-box__label'], id });
  if (following?.type === 'text') following.value = following.value.trimStart();
}

/** The first sentence of a box, after its label. */
export function questionOf(quote) {
  const text = plainText({ type: 'paragraph', children: quote.children[0].children.slice(1) });
  return /^.*?[.?](?= |$)/.exec(text)?.[0] ?? text;
}

/** Adds the question to "Solution" for screen readers, because a list of controls has many of them. */
function nameSolution(quote, summary) {
  const question = questionOf(quote);
  for (const node of quote.children) {
    if (node.type !== 'html') continue;
    node.value = node.value.replace(
      `<summary>${summary}</summary>`,
      `<summary>${summary}<span class="sr-only">: ${escapeHtml(question)}</span></summary>`
    );
  }
}

function renderSteps(list, { reportUrl }) {
  // Safari forgets that a list without numbers is a list, unless it has a role
  setElement(list, 'ol', { className: ['fg-steps'], role: 'list' });
  for (const item of list.children) {
    const id = stepId(item);
    const number = id.slice(1);
    // The anchor's two halves become the id of the list item
    item.children[0].children.splice(0, 2);
    setElement(item, 'li', { className: ['fg-step'], id });
    const tick = html(
      `<label class="fg-tick"><input type="checkbox" data-step="${id}" autocomplete="off" />` +
        `<span class="sr-only">Done with step </span><span class="fg-tick__number">${number}</span></label>`
    );
    const report = reportUrl
      ? [
          html(
            `<p class="fg-report"><a href="${escapeHtml(reportUrl(id))}">Didn't work?<span class="sr-only"> Report step ${number}</span></a></p>`
          ),
        ]
      : [];
    item.spread = true;
    item.children = [tick, element('div', ['fg-step__body'], [...item.children, ...report])];
  }
}

function renderFigure(paragraph, dir, step) {
  const [image] = paragraph.children;
  if (dir && !/^(https?:|\/)/.test(image.url) && !fs.existsSync(path.resolve(dir, image.url))) {
    setElement(paragraph, 'p', { className: ['fg-missing-image'] });
    paragraph.children = [{ type: 'text', value: `Picture to come: ${image.alt}` }];
    return;
  }
  setElement(paragraph, 'figure', { className: ['fg-figure'] });
  const caption = image.title;
  image.title = null;
  if (caption) paragraph.children.push(element('figcaption', [], [{ type: 'text', value: caption }]));
  // The column is narrower than a screenshot. The styles stretch this link over the picture
  const what = step ? ` picture for step ${step}` : ` picture: ${caption ?? image.alt}`;
  const link = { type: 'link', url: image.url, children: [{ type: 'text', value: 'Full size' }, hidden(what)] };
  setElement(link, 'a', { className: ['fg-figure__full'] });
  paragraph.children.push(link);
}

export const readFaq = (faqDir) => (name) => {
  const file = path.join(faqDir, `${path.basename(name)}.md`);
  if (!fs.existsSync(file)) throw new Error(`There is no FAQ ${name}`);
  return matter(fs.readFileSync(file, 'utf8')).content.trim();
};

/**
 * @param {object} options
 * @param {string} [options.faqDir] Folder with the vendored FAQs
 * @param {(slug: string, step: string) => string} [options.reportUrl] Where "Didn't work?" goes
 * @param {(path: string) => string} [options.sitePath] Makes a link of /guides/<slug>/, if the site isn't at the top of a domain
 * @param {string} [options.siteUrl] Site origin and base for printable companion workflow addresses
 */
export default function remarkFieldGuide({ faqDir, reportUrl, sitePath, siteUrl } = {}) {
  return (tree, file) => {
    const dir = file.path ? path.dirname(file.path) : null;
    const report = reportUrl && dir ? (step) => reportUrl(path.basename(dir), step) : null;
    const stepOf = new Map();
    let boxes = 0;
    if (faqDir) expandFaqTree(tree, readFaq(faqDir));
    visit(tree, (node) => {
      if (sitePath && node.type === 'link' && node.url.startsWith('/')) {
        const companion = /^\/guides\/[a-z0-9-]+\/files\/[^/?#]+\.gxwf\.yml$/.test(node.url);
        node.url = sitePath(node.url);
        if (siteUrl && companion) setElement(node, 'a', { dataAddress: new URL(node.url, siteUrl).href });
      }
      if (node.type === 'blockquote') renderBox(node, `box-${++boxes}`);
      if (node.type === 'list' && node.children.every((item) => stepId(item))) {
        for (const item of node.children) {
          const step = stepId(item).slice(1);
          visit(item, 'image', (image) => void stepOf.set(image, step));
        }
        renderSteps(node, { reportUrl: report });
      }
      if (node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'image') {
        renderFigure(node, dir, stepOf.get(node.children[0]));
        return SKIP;
      }
    });
  };
}
