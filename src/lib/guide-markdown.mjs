import fs from 'node:fs';
import path from 'node:path';
import { expandFaqText } from '../markdown/guide-syntax.mjs';
import { readFaq } from '../markdown/remark-field-guide.mjs';
import { FAQ_DIR } from './paths.mjs';

/** Replaces each embedded FAQ with its text, which includes its title and credit. */
export const inlineFaqs = (body) => expandFaqText(body, readFaq(FAQ_DIR));

/** The page source with its frontmatter, exactly as written apart from the FAQs. */
export function guideMarkdown(guide) {
  const source = fs.readFileSync(path.join(guide.dir, 'index.md'), 'utf8');
  return source.slice(0, source.length - guide.body.length) + inlineFaqs(guide.body);
}
