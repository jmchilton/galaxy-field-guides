import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { FAQ_DIR } from './paths.mjs';

/** Replaces each embedded FAQ with its text, which includes its title and credit. */
export const inlineFaqs = (body) =>
  body.replace(/^<slot name="\/gtn-faqs\/([\w-]+)" \/>$/gm, (_, name) =>
    matter(fs.readFileSync(path.join(FAQ_DIR, `${name}.md`), 'utf8')).content.trim()
  );

/** The page source with its frontmatter, exactly as written apart from the FAQs. */
export function guideMarkdown(guide) {
  const source = fs.readFileSync(path.join(guide.dir, 'index.md'), 'utf8');
  return inlineFaqs(source);
}
