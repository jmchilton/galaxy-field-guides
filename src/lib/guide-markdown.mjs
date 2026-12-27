import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { expandFaqText, parseMarkdown } from '../markdown/guide-syntax.mjs';
import { readFaq } from '../markdown/remark-field-guide.mjs';
import { SITE } from '../site.config.mjs';
import { FAQ_DIR } from './paths.mjs';

/** Replaces each embedded FAQ with its text, which includes its title and credit. */
export const inlineFaqs = (body) => expandFaqText(body, readFaq(FAQ_DIR));

/** Gives links to other guides their full address, because this text is also read away from the site. */
function fullAddresses(body) {
  const starts = [];
  visit(parseMarkdown(body), 'link', ({ url, children }) => {
    if (url.startsWith('/')) starts.push(body.indexOf(url, children.at(-1).position.end.offset));
  });
  return starts.reverse().reduce((text, start) => text.slice(0, start) + SITE.url + text.slice(start), body);
}

/** The page source with its frontmatter, exactly as written apart from the FAQs and links to other guides. */
export function guideMarkdown(guide) {
  const source = fs.readFileSync(path.join(guide.dir, 'index.md'), 'utf8');
  return source.slice(0, source.length - guide.body.length) + fullAddresses(inlineFaqs(guide.body));
}
