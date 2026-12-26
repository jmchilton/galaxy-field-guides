/**
 * Turns the patterns in docs/CONTENT.md into the markup that src/styles/guide.css styles.
 * Works in any remark pipeline, galaxy-hub's included. Without it the page is ordinary Markdown.
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { SKIP, visit } from 'unist-util-visit';
import { BOXES, boxLabel, parseMarkdown, plainText, slotName, stepId } from './guide-syntax.mjs';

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

function renderBox(quote) {
  const box = BOXES[boxLabel(quote)];
  if (!box) return;
  setElement(quote, 'div', { className: ['fg-box', `fg-box--${box.kind}`], role: 'note' });
  const [label, following] = quote.children[0].children;
  label.children = [{ type: 'text', value: plainText(label).slice(0, -1) }];
  setElement(label, 'strong', { className: ['fg-box__label'] });
  if (following?.type === 'text') following.value = following.value.trimStart();
}

function renderSteps(list, { reportUrl }) {
  setElement(list, 'ol', { className: ['fg-steps'] });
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

function renderFigure(paragraph, dir) {
  const [image] = paragraph.children;
  if (dir && !/^https?:/.test(image.url) && !fs.existsSync(path.resolve(dir, image.url))) {
    setElement(paragraph, 'p', { className: ['fg-missing-image'] });
    paragraph.children = [{ type: 'text', value: `Picture to come: ${image.alt}` }];
    return;
  }
  setElement(paragraph, 'figure', { className: ['fg-figure'] });
  const caption = image.title;
  image.title = null;
  // The column is narrower than a screenshot, so the picture links to its full size
  paragraph.children = [{ type: 'link', url: image.url, children: [image] }];
  if (caption) paragraph.children.push(element('figcaption', [], [{ type: 'text', value: caption }]));
}

function renderFaq(name, faqDir) {
  const file = path.join(faqDir, `${path.basename(name)}.md`);
  if (!fs.existsSync(file)) throw new Error(`There is no FAQ ${name}`);
  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  return [
    html(`<details class="fg-faq"><summary>${escapeHtml(data.title)}</summary>`),
    ...parseMarkdown(content).children,
    html(
      `<p class="fg-faq__credit">From the <a href="${escapeHtml(data.source)}">Galaxy Training Network</a>, ` +
        `by ${escapeHtml(data.authors.join(', '))}. ${escapeHtml(data.license)}.</p></details>`
    ),
  ];
}

/**
 * @param {object} options
 * @param {string} [options.faqDir] Folder with the vendored FAQs
 * @param {(slug: string, step: string) => string} [options.reportUrl] Where "Didn't work?" goes
 */
export default function remarkFieldGuide({ faqDir, reportUrl } = {}) {
  return (tree, file) => {
    const dir = file.path ? path.dirname(file.path) : null;
    const report = reportUrl && dir ? (step) => reportUrl(path.basename(dir), step) : null;
    visit(tree, (node, index, parent) => {
      if (node.type === 'html' && faqDir) {
        const name = slotName(node);
        if (!name) return;
        const faq = renderFaq(name, faqDir);
        parent.children.splice(index, 1, ...faq);
        return [SKIP, index + faq.length];
      }
      if (node.type === 'blockquote') renderBox(node);
      if (node.type === 'list' && node.children.every((item) => stepId(item))) renderSteps(node, { reportUrl: report });
      if (node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'image') {
        renderFigure(node, dir);
        return SKIP;
      }
    });
  };
}
