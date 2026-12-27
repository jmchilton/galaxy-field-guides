/** Every kind of mistake that the check of a built site must find. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';

const page = (body, head = '') => `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
const folders = [];
afterAll(() => folders.forEach((folder) => fs.rmSync(folder, { recursive: true })));

/** Checks a small site with `files`, and returns the problems found. */
function check(url, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-site-'));
  folders.push(root);
  for (const [name, text] of Object.entries({ 'index.html': page('<h1 id="top">Home</h1>'), 'a.svg': '', ...files })) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  const { status, stdout } = spawnSync('node', ['scripts/check-site.mjs', root], {
    env: { ...process.env, SITE_URL: url },
    encoding: 'utf8',
  });
  const problems = stdout.split('\n').filter((line) => line.startsWith('ERROR'));
  expect(status).toBe(problems.length ? 1 : 0);
  return problems.map((line) => line.slice(6));
}

const DOMAIN = 'https://site.test';
const HIDDEN = '<meta name="robots" content="noindex">';

describe.each(['', '/sub/path'])('a site at the path "%s"', (base) => {
  const site = DOMAIN + base;

  test('passes if everything exists', () => {
    const good = page(
      `<a href="${base}/#top">1</a> <a href="../">2</a> <a href="${site}/guides/">3</a> <a href="https://other.test/x">4</a>
       <a href="mailto:x">5</a> <a href="notes.md">6</a> <img alt="" src="${base}/a.svg" srcset="${base}/a.svg 1x, ../a.svg 2x">`,
      `<link rel="canonical" href="${site}/guides/">`
    );
    expect(
      check(site, {
        'guides/index.html': good,
        'guides/notes.md': `[Home](${site}/#top), and ${site}/guides/.`,
        'style.css': `a { background: url(${base}/a.svg), url(data:x) }`,
        'catalog.json': JSON.stringify({ url: site, guides: [`${site}/guides/`] }),
      })
    ).toEqual([]);
  });

  test.each([
    ['a link', page(`<a href="${base}/gone/">x</a>`), "gone/ doesn't exist"],
    ['an anchor', page(`<a href="${base}/#gone">x</a>`), '#gone has no such anchor'],
    ['a picture', page('<img alt="" src="gone.png">'), "gone.png doesn't exist"],
    ['a larger picture', page(`<img alt="" src="a.svg" srcset="a.svg 1x, gone.png 2x">`), "gone.png doesn't exist"],
    ['the code of a component', page('<astro-island component-url="gone.js"></astro-island>'), "gone.js doesn't exist"],
    ['JSON-LD', page(`<script type="application/ld+json">{"url":"${site}/gone/"}</script>`), "gone/ doesn't exist"],
    ['a redirect', page('', `<meta http-equiv="refresh" content="0;url=${base}/gone/">`), "gone/ doesn't exist"],
  ])('finds a missing target in %s', (_, text, problem) => {
    expect(check(site, { 'x.html': text })).toEqual([expect.stringContaining(problem)]);
  });

  test.each([
    ['feed.atom', `<link href="${site}/gone/"/>`],
    ['llms.txt', `- [Gone](${site}/gone/): x`],
    ['guides/index.md', `[Gone](${base}/gone/)`],
    ['style.css', `a { background: url("${base}/gone/") }`],
  ])('finds a missing target in %s', (name, text) => {
    expect(check(site, { [name]: text })).toEqual([expect.stringContaining("gone/ doesn't exist")]);
  });

  test('finds hidden pages in what search engines and feed readers get', () => {
    const files = {
      'guides/idea/index.html': page('', HIDDEN),
      'tags/idea/index.html': page('', HIDDEN),
      'sitemap-0.xml': `<loc>${site}/guides/idea/</loc><loc>${site}/tags/idea/</loc>`,
      'feed.json': `"${site}/guides/idea/"`,
    };
    expect(check(site, files)).toEqual([
      expect.stringContaining('feed.json lists'),
      expect.stringMatching(/sitemap.*guides\/idea/),
      expect.stringMatching(/sitemap.*tags\/idea/),
    ]);
  });
});

test.each([
  ['a link that forgot the path', page('<a href="/guides/">x</a>')],
  ['a full address that forgot the path', page(`<a href="${DOMAIN}/">x</a>`)],
  ['a picture above the path', page('<img alt="" src="../../a.svg">')],
])('%s leads outside the site', (_, text) => {
  expect(check(`${DOMAIN}/sub/path`, { 'x.html': text })).toEqual([
    expect.stringContaining('leads outside /sub/path/'),
  ]);
});
