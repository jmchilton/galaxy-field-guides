/** Feeds for the site, each topic and each tag. A guide has one entry when it is new and one per major update. */
import { SITE, sitePath } from '../site.config.mjs';
import { type Guide, absolute, publishedGuides, topics } from './site-data';

interface Entry {
  id: string;
  url: string;
  title: string;
  summary: string;
  date: string;
  change: 'new' | 'major';
  tags: string[];
}

export interface Feed {
  /** Folder the feed sits in, for example "topics/transcriptomics". Empty for the whole site. */
  path: string;
  title: string;
  entries: Entry[];
}

/** An ID that stays the same if the site moves or a guide is renamed (RFC 4151). */
const tag = (name: string) => `tag:${SITE.idAuthority}:${name}`;

/** Entries travel without the page, so each says how it was made. */
const BYLINE = 'Written by AI agents, approved by a named person.';

function entries(guides: Guide[]): Entry[] {
  return guides
    .flatMap(({ data, url }) =>
      data.version_history.flatMap(({ version, date, change, summary }): Entry[] =>
        change === 'minor'
          ? []
          : [
              {
                id: tag(`${data.guide_id}:${version}`),
                url: absolute(url),
                title: change === 'new' ? data.title : `Updated: ${data.title}`,
                summary: `${change === 'new' ? data.tease : summary} ${BYLINE}`,
                date: `${date}T00:00:00Z`,
                change,
                tags: [data.topic, ...data.tags],
              },
            ]
      )
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function feeds(): Feed[] {
  const guides = publishedGuides();
  const all = entries(guides);
  const allTags = [...new Set(guides.flatMap((guide) => guide.data.tags))].sort();
  return [
    { path: '', title: SITE.name, entries: all },
    { path: 'new', title: `${SITE.name}: new guides`, entries: all.filter((entry) => entry.change === 'new') },
    { path: 'updates', title: `${SITE.name}: major updates`, entries: all.filter((entry) => entry.change === 'major') },
    ...topics().map(({ slug, title }) => ({
      path: `topics/${slug}`,
      title: `${SITE.name}: ${title}`,
      entries: entries(guides.filter((guide) => guide.data.topic === slug)),
    })),
    ...allTags.map((name) => ({
      path: `tags/${name}`,
      title: `${SITE.name}: ${name}`,
      entries: entries(guides.filter((guide) => guide.data.tags.includes(name))),
    })),
  ];
}

const xml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export const formats = {
  atom: {
    type: 'application/atom+xml',
    render: ({ path, title, entries }: Feed, self: string) => `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${xml(tag(`feed:${path || 'all'}`))}</id>
  <title>${xml(title)}</title>
  <subtitle>${xml(SITE.description)}</subtitle>
  <updated>${entries[0]?.date ?? `${SITE.idAuthority.split(',')[1]}T00:00:00Z`}</updated>
  <link rel="self" type="application/atom+xml" href="${xml(self)}"/>
  <link rel="alternate" type="text/html" href="${xml(feedPage(path))}"/>
  <author><name>${xml(SITE.name)}</name></author>
${entries
  .map(
    (entry) => `  <entry>
    <id>${xml(entry.id)}</id>
    <title>${xml(entry.title)}</title>
    <link rel="alternate" type="text/html" href="${xml(entry.url)}"/>
    <published>${entry.date}</published>
    <updated>${entry.date}</updated>
    <summary>${xml(entry.summary)}</summary>
${entry.tags.map((name) => `    <category term="${xml(name)}"/>`).join('\n')}
  </entry>
`
  )
  .join('')}</feed>
`,
  },
  rss: {
    type: 'application/rss+xml',
    render: ({ path, title, entries }: Feed, self: string) => `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(title)}</title>
    <link>${xml(feedPage(path))}</link>
    <description>${xml(SITE.description)}</description>
    <atom:link rel="self" type="application/rss+xml" href="${xml(self)}"/>
${entries
  .map(
    (entry) => `    <item>
      <guid isPermaLink="false">${xml(entry.id)}</guid>
      <title>${xml(entry.title)}</title>
      <link>${xml(entry.url)}</link>
      <pubDate>${new Date(entry.date).toUTCString()}</pubDate>
      <description>${xml(entry.summary)}</description>
${entry.tags.map((name) => `      <category>${xml(name)}</category>`).join('\n')}
    </item>
`
  )
  .join('')}  </channel>
</rss>
`,
  },
  json: {
    type: 'application/feed+json',
    render: ({ path, title, entries }: Feed, self: string) =>
      `${JSON.stringify(
        {
          version: 'https://jsonfeed.org/version/1.1',
          title,
          description: SITE.description,
          authors: [{ name: SITE.name, url: SITE.url }],
          home_page_url: feedPage(path),
          feed_url: self,
          language: 'en',
          items: entries.map((entry) => ({
            id: entry.id,
            url: entry.url,
            title: entry.title,
            summary: entry.summary,
            content_text: entry.summary,
            date_published: entry.date,
            tags: entry.tags,
          })),
        },
        null,
        2
      )}\n`,
  },
};

/** The page a feed is about. "new" and "updates" have no page of their own. */
const feedPage = (path: string) => absolute(sitePath(path.includes('/') ? `/${path}/` : '/guides/'));
