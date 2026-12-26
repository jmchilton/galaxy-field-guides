/**
 * Turns a GTN FAQ (Markdown with Liquid tags) into the plain Markdown in docs/CONTENT.md.
 * Handles the tags listed in docs/GTN_FAQS.md and throws on anything else, so nothing is dropped in silence.
 */
import matter from 'gray-matter';
import { readGuide } from '../../src/markdown/guide-syntax.mjs';

export const GTN_SITE = 'https://training.galaxyproject.org';
const GTN_BASE = '/training-material';

/** What each icon looks like, for places where the text gives it no other name. */
const ICONS = {
  'galaxy-bug': 'bug',
  'galaxy-delete': 'bin',
  'galaxy-dropdown': 'down-arrow',
  'galaxy-eye': 'eye',
  'galaxy-gear': 'cog',
  'galaxy-history-options': 'three-line menu',
  'galaxy-info': 'information',
  'galaxy-link': 'link',
  'galaxy-multihistory': 'columns',
  'galaxy-panelview': 'list',
  'galaxy-pencil': 'pencil',
  'galaxy-refresh': 'round-arrow',
  'galaxy-save': 'disk',
  'galaxy-selector': 'tick-box',
  'galaxy-show-hidden': 'crossed-out eye',
  'galaxy-star': 'star',
  'galaxy-tags': 'tags',
  'galaxy-undo': 'undo',
  'galaxy-upload': 'upload',
  'galaxy-wf-new': 'plus',
  'history-select-multiple': 'tick-box',
  'new-history': 'plus',
  'param-file': 'single-file',
  'param-files': 'stacked-files',
  'param-collection': 'folder',
  'switch-histories': 'two-arrow',
};
const DECORATION = new Set(['tip', 'warning', 'comment', 'details']);

const TAG = /\{%-?\s*([\s\S]*?)\s*-?%\}|\{\{\s*([\s\S]*?)\s*\}\}/g;

function renderIcon(name, following) {
  if (DECORATION.has(name)) return '';
  // The label or word that follows already names the control
  if (/^\s*(\*|_|"|\(\*\*)/.test(following)) return '';
  const words = ICONS[name];
  if (!words) throw new Error(`the icon "${name}" has no name in ICONS (scripts/lib/convert-faq.mjs)`);
  if (new RegExp(`^\\s*${words}\\b`, 'i').test(following)) return '';
  return /^\s*(icon|button)\b/i.test(following) ? words : `${words} icon`;
}

function linkTarget(file) {
  return `${GTN_SITE}${GTN_BASE}/${file.replace(/\.md$/, '.html')}`;
}

/** Evaluates the supported Liquid tags. `parameters` are the values a tutorial would pass with `{% snippet %}`. */
export function renderLiquid(source, parameters = {}) {
  // A line that holds only a control tag must not leave a blank line behind
  const text = source.replace(/^[ \t]*(\{%-?\s*(?:if|elsif|else|endif|unless|endunless)\b[^%]*%\})[ \t]*\n/gm, '$1');
  const used = new Set();
  const value = (expression) => {
    const variable = /^include\.(\w+)$/.exec(expression)?.[1];
    if (!variable) throw new Error(`can't read "${expression}"`);
    used.add(variable);
    return parameters[variable];
  };
  const holds = (condition) => {
    const [, variable, operator, wanted] = /^(include\.\w+)(?:\s*(==|!=)\s*"([^"]*)")?$/.exec(condition) ?? [];
    if (!variable) throw new Error(`can't read the condition "${condition}"`);
    const actual = value(variable);
    if (!operator) return actual !== undefined;
    return operator === '==' ? actual === wanted : actual !== wanted;
  };

  let output = '';
  let position = 0;
  // Each open if or unless: is this branch shown, has a branch been shown, was the outside shown
  const open = [];
  const shown = () => open.every((block) => block.active);
  for (const match of text.matchAll(TAG)) {
    if (shown()) output += text.slice(position, match.index);
    position = match.index + match[0].length;
    const [, tag, expression] = match;
    if (expression !== undefined) {
      const [, name, fallback] = /^(.*?)(?:\s*\|\s*default:\s*"([^"]*)")?$/.exec(expression);
      const result =
        name === 'site.url' ? GTN_SITE : name === 'site.baseurl' ? GTN_BASE : (value(name) ?? fallback ?? null);
      if (!shown()) continue;
      if (result === null) throw new Error(`the FAQ needs a value for "${name.replace('include.', '')}"`);
      output += result;
      continue;
    }
    const [, name, rest] = /^(\w+)\s*([\s\S]*)$/.exec(tag) ?? [null, tag, ''];
    if (name === 'if' || name === 'unless') {
      const active = holds(rest) === (name === 'if');
      open.push({ name, active, done: active });
    } else if (name === 'elsif' || name === 'else') {
      const block = open.at(-1);
      if (!block) throw new Error(`{% ${name} %} without {% if %}`);
      block.active = !block.done && (name === 'else' || holds(rest));
      block.done ||= block.active;
    } else if (name === 'endif' || name === 'endunless') {
      if (open.pop()?.name !== name.slice(3)) throw new Error(`{% ${name} %} doesn't match its opening tag`);
    } else if (!shown()) {
      continue;
    } else if (name === 'icon') {
      output += renderIcon(rest.split(/\s+/)[0], text.slice(position, position + 40));
    } else if (name === 'link') {
      output += linkTarget(rest);
    } else if (name === 'tool') {
      output += `**${/^\[([^\]]+)\]\([^)]*\)$/.exec(rest)?.[1] ?? rest}**`;
    } else {
      throw new Error(`the tag {% ${name} %} isn't supported`);
    }
  }
  if (open.length) throw new Error(`{% ${open.at(-1).name} %} is never closed`);
  output += text.slice(position);
  const unknown = Object.keys(parameters).filter((key) => !used.has(key));
  if (unknown.length) throw new Error(`the FAQ doesn't use the value "${unknown[0]}"`);
  return output;
}

/** Pictures become links, because an embedded FAQ can't carry its own files into the hub. */
const linkPictures = (text) =>
  text.replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)(\{:[^}]*\})?/g, (_, alt, url) => {
    if (!alt.trim()) throw new Error(`the picture ${url} has no alt text`);
    return `[Picture: ${alt.trim().replace(/\.$/, '')}](${url})`;
  });

const headingsToBold = (text) =>
  text.replace(/^#{1,6} +(.+?) *#*$/gm, (_, title) => `**${title.replaceAll('**', '')}**`);

/** Changes text outside fenced code only. */
const outsideCode = (text, change) =>
  text
    .split(/(^[ \t]*```[\s\S]*?^[ \t]*```[^\n]*$)/m)
    .map((part, i) => (i % 2 ? part : change(part)))
    .join('');

/** Returns `{ title, contributors, body }`. Throws with a reason when the FAQ needs something we don't support. */
export function convertFaq(source, parameters) {
  const { data, content } = matter(source);
  const absolute = renderLiquid(content.replace(/<!--[\s\S]*?-->/g, ''), parameters).replaceAll(
    `](${GTN_BASE}/`,
    `](${GTN_SITE}${GTN_BASE}/`
  );
  const body = `${outsideCode(absolute, (text) => headingsToBold(linkPictures(text)))
    .replace(/[ \t]+$/gm, '')
    .replace(/(\S) {2,}/g, '$1 ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()}\n`;
  const leftover = /\{%|\{\{|\{:[^}]*\}|<\/?[\w]+-title>/.exec(body);
  if (leftover) throw new Error(`"${leftover[0]}" isn't supported`);
  const [problem] = readGuide(body).problems;
  if (problem) throw new Error(`line ${problem.line} of the result: ${problem.message}`);
  const relative = readGuide(body).links.find((link) => !/^(https?:|mailto:)/.test(link.url));
  if (relative) throw new Error(`the link ${relative.url} only works on the GTN site`);
  const contributors = data.contributors ?? data.contributions?.authorship ?? [];
  if (/[<>&{}]/.test(data.title)) throw new Error('the title has characters that need escaping');
  if (!data.title || !contributors.length) throw new Error('the FAQ has no title or no contributors to credit');
  return { title: data.title, contributors, body };
}
