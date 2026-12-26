import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { FAQ_DIR } from './paths.mjs';

/** Replaces each embedded FAQ with its text, authors, license and source. `heading(title)` renders its title. */
export function inlineFaqs(body, heading = (title) => `**${title}**`) {
  return body.replace(/^<slot name="\/gtn-faqs\/([\w-]+)" \/>$/gm, (_, name) => {
    const { data, content } = matter(fs.readFileSync(path.join(FAQ_DIR, `${name}.md`), 'utf8'));
    const credit = `From the [Galaxy Training Network](${data.source}), by ${data.authors.join(', ')}. ${data.license}.`;
    return `${heading(data.title)}\n\n${content.trim()}\n\n${credit}`;
  });
}

/** The page source with its frontmatter, exactly as written apart from the FAQs. */
export function guideMarkdown(guide) {
  const source = fs.readFileSync(path.join(guide.dir, 'index.md'), 'utf8');
  return inlineFaqs(source);
}
