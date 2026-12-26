/** The guide as one Markdown file: frontmatter, text, and embedded FAQs in full. */
import type { APIRoute } from 'astro';
import { guideMarkdown } from '../../../lib/guide-markdown.mjs';
import { type Guide, allGuides } from '../../../lib/site-data';

export const getStaticPaths = () => allGuides().map((guide) => ({ params: { slug: guide.slug }, props: { guide } }));

export const GET: APIRoute<{ guide: Guide }> = ({ props }) =>
  new Response(guideMarkdown(props.guide), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
