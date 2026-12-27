/** What other sites and agents read: feeds, the catalog, JSON-LD, Markdown, records and redirects. */
import { expect, test } from '@playwright/test';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { SITE } from '../../src/site.config.mjs';

test.skip(Boolean(process.env.SITE_DIR), 'needs the sample guide');
const read = async (request, address) => {
  const response = await request.get(address);
  expect(response.status(), address).toBe(200);
  return response.text();
};
const parser = new XMLParser({ ignoreAttributes: false, isArray: (name) => ['item', 'entry'].includes(name) });

test('feeds are well formed, agree with each other and leave drafts out', async ({ request }) => {
  for (const folder of ['', 'new/', 'topics/galaxy-interface/', 'tags/tables/']) {
    const [atom, rss, json] = await Promise.all(
      ['atom', 'rss', 'json'].map((format) => read(request, `${folder}feed.${format}`))
    );
    expect(XMLValidator.validate(atom)).toBe(true);
    expect(XMLValidator.validate(rss)).toBe(true);
    const titles = ['Sample guide: sort a table of fruit'];
    expect(parser.parse(atom).feed.entry.map((entry) => entry.title)).toEqual(titles);
    expect(parser.parse(rss).rss.channel.item.map((item) => item.title)).toEqual(titles);
    const feed = JSON.parse(json);
    expect(feed.version).toBe('https://jsonfeed.org/version/1.1');
    expect(feed.feed_url).toMatch(/\/feed\.json$/);
    expect(feed.items.map((item) => item.title)).toEqual(titles);
  }
  // A minor or first version is not an update
  expect(JSON.parse(await read(request, 'updates/feed.json')).items).toEqual([]);
});

test('the page describes itself as Bioschemas TrainingMaterial', async ({ page }) => {
  await page.goto('guides/sample-guide/');
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  // Minimum and recommended properties of the TrainingMaterial 1.0 profile that apply here
  const wanted = ['description', 'keywords', 'name', 'url', 'license', 'identifier', 'abstract', 'about', 'audience'];
  wanted.push('author', 'competencyRequired', 'educationalLevel', 'inLanguage', 'learningResourceType', 'mentions');
  wanted.push('teaches', 'timeRequired', 'dateModified', 'datePublished', 'version', 'creativeWorkStatus');
  for (const property of wanted) expect(data, property).toHaveProperty(property);
  expect(data['@type']).toBe('LearningResource');
  expect(data['http://purl.org/dc/terms/conformsTo']['@id']).toBe(
    'https://bioschemas.org/profiles/TrainingMaterial/1.0-RELEASE'
  );
});

test('programs can see that agents wrote the guide and who is responsible for it', async ({ page }) => {
  await page.goto('guides/sample-guide/');
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  expect(data.digitalSourceType).toBe('https://schema.org/TrainedAlgorithmicMediaDigitalSource');
  expect(data.creditText).toBe('Written by AI agents, approved by Fixture Person');
  expect(data.publishingPrinciples).toMatch(/\/about\/$/);
  expect(data.maintainer).toEqual([{ '@type': 'Person', name: 'Fixture Person' }]);
  // The maintainer didn't write it, and agents are never listed as authors
  expect(data.author.map((author) => author['@type'])).toEqual(['Organization']);
  expect(data.contributor.map((person) => person.name)).toEqual(['Fixture Tester']);
  expect(JSON.stringify(data)).not.toContain('example-model');
});

test('training registries can read the mentions, funding and prerequisites', async ({ page }) => {
  await page.goto('guides/sample-guide/');
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  // TeSS rejects the whole guide if one mention has no address
  for (const mention of data.mentions) expect(mention.url, mention.name).toMatch(/^https:/);
  const mentioned = data.mentions.map((mention) => mention.name);
  expect(mentioned).toEqual(['Galaxy', 'Count fruit', 'Made-up fruit weights']);
  expect(data.funding).toMatchObject([{ '@type': 'Grant', name: 'Fixture Grant', identifier: '12345' }]);
  expect(data.funder).toMatchObject([{ '@type': 'Organization', name: 'Fixture Institute' }]);
  expect(data.competencyRequired[0]).toMatch(/^\[A short introduction to Galaxy\]\(https:/);
});

test('feed entries say who wrote them, under an ID that never changes', async ({ request }) => {
  const [atom, rss, json] = await Promise.all(['atom', 'rss', 'json'].map((format) => read(request, `feed.${format}`)));
  const id = 'tag:fixtures.invalid,2026-01-01:sample-guide:1.0';
  const { feed } = parser.parse(atom);
  expect(feed.id).toBe('tag:fixtures.invalid,2026-01-01:feed:all');
  expect(feed.subtitle).toContain('written by AI agents');
  expect(feed.entry[0].id).toBe(id);
  const item = parser.parse(rss).rss.channel.item[0];
  expect(item.guid['#text']).toBe(id);
  const [entry] = JSON.parse(json).items;
  expect(entry.id).toBe(id);
  for (const text of [feed.entry[0].summary, item.description, entry.summary]) {
    expect(text).toContain('Written by AI agents, approved by a named person.');
  }
  // An empty feed has a believable date too
  expect(parser.parse(await read(request, 'updates/feed.atom')).feed.updated).toBe('2026-01-01T00:00:00Z');
});

test('the sitemap has no draft and no list that holds only drafts', async ({ request }) => {
  const sitemap = await read(request, 'sitemap-0.xml');
  const paths = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, url]) => url.slice(SITE.url.length)).sort();
  expect(paths).toEqual([
    '/',
    '/about/',
    '/feeds/',
    '/guides/',
    '/guides/sample-guide/',
    '/pathways/',
    '/pathways/fruit-basics/',
    '/tags/tables/',
    '/tags/upload/',
    '/topics/galaxy-interface/',
  ]);
});

test('the catalog, llms.txt and records list published guides only', async ({ request }) => {
  const catalog = JSON.parse(await read(request, 'catalog.json'));
  expect(catalog.guides.map((guide) => guide.slug)).toEqual(['sample-guide']);
  expect(await read(request, 'llms.txt')).not.toContain('draft-guide');
  const record = JSON.parse(await read(request, 'guides/sample-guide/record.json'));
  expect(record.steps).toHaveLength(4);
});

test('the Markdown version is the source with FAQs filled in', async ({ request }) => {
  const text = await read(request, 'guides/sample-guide/index.md');
  expect(text).toContain('title: "Sample guide: sort a table of fruit"');
  expect(text).toContain('by Fixture Person');
  expect(text).not.toContain('<slot');
  // This text is also read away from the site
  const draft = await read(request, 'guides/draft-guide/index.md');
  expect(draft).toContain(`[sorting the table](${SITE.url}/guides/sample-guide/#s2.1)`);
});

test('old addresses lead to the guide', async ({ page }) => {
  await page.goto('guides/fruit/');
  await page.waitForURL('**/guides/sample-guide/');
});
