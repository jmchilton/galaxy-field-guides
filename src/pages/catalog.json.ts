import { SITE } from '../site.config.mjs';
import { catalogEntry, publishedGuides } from '../lib/site-data';

export const GET = () =>
  Response.json({ name: SITE.name, url: SITE.url, license: 'CC-BY-4.0', guides: publishedGuides().map(catalogEntry) });
