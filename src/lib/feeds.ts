/** Feeds for the site, each topic and each tag. A guide has one entry when it is new and one per major update. */
import { SITE } from '../site.config.mjs';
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

function entries(guides: Guide[]): Entry[] {
  return guides
    .flatMap(({ data, url, slug }) =>
      data.version_history.flatMap(({ version, date, change, summary }): Entry[] =>
        change === 'minor'
          ? []
          : [
              {
                // A tag address (RFC 4151) stays the same if the site moves
                id: `tag:field-guides,${date}:${slug}:${version}`,
                url: absolute(url),
                title: change === 'new' ? data.title : `Updated: ${data.title}`,
                summary: change === 'new' ? data.tease : summary,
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
  const tags = [...new Set(guides.flatMap((guide) => guide.data.tags))].sort();
  return [
    { path: '', title: SITE.name, entries: all },
    { path: 'new', title: `${SITE.name}: new guides`, entries: all.filter((entry) => entry.change === 'new') },
    { path: 'updates', title: `${SITE.name}: major updates`, entries: all.filter((entry) => entry.change === 'major') },
    ...topics().map(({ slug, title }) => ({
      path: `topics/${slug}`,
      title: `${SITE.name}: ${title}`,
      entries: entries(guides.filter((guide) => guide.data.topic === slug)),
    })),
    ...tags.map((tag) => ({
      path: `tags/${tag}`,
      title: `${SITE.name}: ${tag}`,
      entries: entries(guides.filter((guide) => guide.data.tags.includes(tag))),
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
  <id>${xml(self)}</id>
  <title>${xml(title)}</title>
  <updated>${entries[0]?.date ?? '1970-01-01T00:00:00Z'}</updated>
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
${entry.tags.map((tag) => `    <category term="${xml(tag)}"/>`).join('\n')}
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
${entry.tags.map((tag) => `      <category>${xml(tag)}</category>`).join('\n')}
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
const feedPage = (path: string) => absolute(path.includes('/') ? `/${path}/` : '/guides/');
