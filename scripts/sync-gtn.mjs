#!/usr/bin/env node
/**
 * pnpm sync:gtn [--update]: copies the names and titles our pages use from the GTN into data/gtn.json.
 * Reads the pinned commit; --update moves the pin to the newest one first.
 * Only names and ORCID iDs are kept. The GTN files also hold emails, which we don't copy.
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { listGuides, loadGtn, loadGuide, loadPathways } from '../src/lib/guides.mjs';
import { ROOT } from '../src/lib/paths.mjs';
import { latestCommit, rawFile } from './lib/github.mjs';

const REPO = 'galaxyproject/training-material';
const current = loadGtn();
const commit = process.argv.includes('--update') || !current.commit ? await latestCommit(REPO) : current.commit;
const read = (file) => rawFile(REPO, commit, file);

const ignore = () => {};
const guides = listGuides()
  .map((slug) => loadGuide(slug, ignore))
  .filter((guide) => guide.data);
const pathways = loadPathways(ignore);
const ids = [
  ...guides.flatMap(({ data }) => [...data.maintainers, ...Object.values(data.contributions).flat()]),
  ...guides.flatMap(({ provenance }) => (provenance?.reviews ?? []).flatMap(({ reviewer }) => reviewer.person ?? [])),
  ...pathways.flatMap(({ data }) => data.maintainers),
];
const wanted = guides
  .flatMap(({ data }) => [...data.requirements, ...data.follow_up_training])
  .filter((item) => item.type === 'internal')
  .map((item) => ({ topic: item.topic_name, tutorials: item.tutorials ?? [] }));
for (const entry of pathways.flatMap((p) => p.data.pathway.flatMap((section) => section.tutorials))) {
  if ('topic' in entry) wanted.push({ topic: entry.topic, tutorials: [entry.name] });
}

const people = {};
if (ids.length) {
  const [contributors, organisations, grants] = (
    await Promise.all(['CONTRIBUTORS.yaml', 'ORGANISATIONS.yaml', 'GRANTS.yaml'].map(read))
  ).map((text) => parse(text));
  for (const id of new Set(ids)) {
    const kind = id in contributors ? 'person' : id in organisations ? 'organisation' : id in grants ? 'grant' : null;
    if (!kind) throw new Error(`"${id}" isn't in the GTN's CONTRIBUTORS, ORGANISATIONS or GRANTS files at ${commit}`);
    const entry = { ...contributors, ...organisations, ...grants }[id];
    people[id] = {
      name: entry.name ?? id,
      kind,
      ...(entry.orcid ? { orcid: entry.orcid } : {}),
      // A person's address may be private. An organisation's and a grant's are not
      ...(kind !== 'person' && entry.url ? { url: entry.url } : {}),
      ...(kind === 'grant' && entry.funding_id ? { grant: String(entry.funding_id) } : {}),
    };
  }
}

const topics = {};
const tutorials = {};
await Promise.all([
  ...[...new Set(wanted.map((item) => item.topic))].map(async (topic) => {
    topics[topic] = parse(await read(`topics/${topic}/metadata.yaml`)).title;
  }),
  ...[...new Set(wanted.flatMap((item) => item.tutorials.map((name) => `${item.topic}/${name}`)))].map(async (key) => {
    const [topic, name] = key.split('/');
    const { data } = matter(await read(`topics/${topic}/tutorials/${name}/tutorial.md`));
    tutorials[key] = data.title;
  }),
]);

const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const file = path.join(ROOT, 'data/gtn.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(
  file,
  `${JSON.stringify({ source: `https://github.com/${REPO}`, commit, people: sorted(people), topics: sorted(topics), tutorials: sorted(tutorials) }, null, 2)}\n`
);
console.log(
  `data/gtn.json: ${Object.keys(people).length} people, ${Object.keys(tutorials).length} tutorials at ${commit.slice(0, 7)}`
);
