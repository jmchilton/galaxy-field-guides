/** A short map of the site for language models: https://llmstxt.org */
import { SITE, sitePath } from '../site.config.mjs';
import { absolute, publishedGuides } from '../lib/site-data';

export function GET() {
  const guides = publishedGuides().map(
    ({ data, url }) => `- [${data.title}](${absolute(`${url}index.md`)}): ${data.tease}`
  );
  return new Response(
    [
      `# ${SITE.name}`,
      '',
      `> ${SITE.description}`,
      '',
      'Each guide says which Galaxy version it was tested on and what nobody has checked yet. Its record.json has the details.',
      '',
      '## Guides',
      '',
      ...(guides.length ? guides : ['No guide is published yet.']),
      '',
      '## Data',
      '',
      `- [Catalog](${absolute(sitePath('/catalog.json'))}): every published guide with its metadata`,
      `- [About](${absolute(sitePath('/about/'))}): how guides are written and checked`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  );
}
