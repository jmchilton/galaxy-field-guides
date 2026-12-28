#!/usr/bin/env node
/**
 * pnpm check:online [slug...]: compares each guide with the outside world: server versions, installed tools,
 * upstream bugs and pull requests, and links. Needs the network. Exits 1 if something would stop a reader.
 */
import { listGuides, loadGuide } from '../src/lib/guides.mjs';
import { checkLinks, checkServer, checkUpstream } from './lib/online.mjs';

const wanted = process.argv.slice(2);
const slugs = listGuides().filter((slug) => !wanted.length || wanted.includes(slug));
const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; field-guides-link-check)' };

const cache = new Map();
function get(url, { json = true, headers: extra } = {}) {
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(url, { headers: { ...headers, ...extra }, signal: AbortSignal.timeout(30_000) })
        .then(async (response) => {
          if (json) return { ok: response.ok, status: response.status, json: response.ok && (await response.json()) };
          if (response.status === 206 && response.headers.get('content-length') === '1') await response.arrayBuffer();
          else await response.body?.cancel();
          return { ok: response.ok, status: response.status };
        })
        .catch((error) => {
          cache.delete(url);
          return { ok: false, status: error.cause?.code ?? error.name };
        })
    );
  }
  return cache.get(url);
}

/** Some sites refuse scripts but work in a browser, so those answers aren't proof of a broken link. */
const REFUSED = new Set([401, 403, 405, 429]);

let problems = 0;
for (const slug of slugs) {
  const guide = loadGuide(slug, (file, message) => console.log(`${file}: ${message}`));
  if (!guide.depends || !guide.page) continue;
  const { depends, provenance } = guide;
  const servers = await Promise.all(depends.servers.map((server) => checkServer(server, depends, get)));
  const upstream = await Promise.all(depends.upstream.map((item) => checkUpstream(item, get)));
  const links = [
    ...guide.page.links.map((link) => link.url),
    ...(provenance?.sources ?? []).map((source) => source.url),
    ...depends.datasets.map((dataset) => dataset.url),
  ].filter((url) => /^https?:/.test(url));
  const answers = await checkLinks(links, get);
  const bad = [
    ...servers.flatMap((result) => result.problems),
    ...answers.filter((a) => !a.ok && !REFUSED.has(a.status)).map((a) => `${a.url} returned ${a.status}`),
  ];
  const news = [
    ...servers.flatMap((result) => result.news),
    ...upstream.flat(),
    ...answers.filter((a) => REFUSED.has(a.status)).map((a) => `${a.url} refused a script. Open it in a browser`),
  ];
  problems += bad.length;
  for (const message of bad) console.log(`ERROR ${slug}: ${message}`);
  for (const message of news) console.log(`CHECK ${slug}: ${message}`);
  if (!bad.length && !news.length) console.log(`ok ${slug}`);
}
process.exitCode = problems ? 1 : 0;
