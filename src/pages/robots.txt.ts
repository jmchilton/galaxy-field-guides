import { absolute } from '../lib/site-data';
import { sitePath } from '../site.config.mjs';

/** Search engines read this only at the top of a domain. In a path, only `noindex` on the pages keeps drafts out. */
export const GET = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${absolute(sitePath('/sitemap-index.xml'))}\n`);
