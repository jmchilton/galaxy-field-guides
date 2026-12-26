/** What the pages, feeds and catalog show about each guide. */
import fs from 'node:fs';
import path from 'node:path';
import { SHOW_DRAFTS, SITE } from '../site.config.mjs';
import { listGuides, loadGtn, loadGuide, loadPathways, loadTopics } from './guides.mjs';
import { statuses } from './status.mjs';

/** Validation gives the full list of problems; here the first one stops the build. */
const stop = (file: string, message: string): never => {
  throw new Error(`${path.relative('.', file)}: ${message}. Run pnpm validate.`);
};

type Loaded = ReturnType<typeof loadGuide>;
export type Guide = { [Key in keyof Loaded]: NonNullable<Loaded[Key]> };

export const allGuides = () => listGuides().map((slug) => loadGuide(slug, stop) as Guide);

/** Published guides, newest first. */
export const publishedGuides = () => sortByUpdate(allGuides().filter((guide) => !guide.data.draft));

/** Guides shown in lists on the site. Feeds and the catalog always use publishedGuides. */
export const listedGuides = () => sortByUpdate(allGuides().filter((guide) => SHOW_DRAFTS || !guide.data.draft));

export const topics = () => loadTopics(stop);
export const listedPathways = () => loadPathways(stop).filter((pathway) => SHOW_DRAFTS || !pathway.data.draft);

export const updated = (guide: Guide): string => guide.data.version_history[0]?.date ?? guide.data.date;
export const published = (guide: Guide): string => guide.data.version_history.at(-1)?.date ?? guide.data.date;

const sortByUpdate = (guides: Guide[]) => guides.sort((a, b) => updated(b).localeCompare(updated(a)));

export const absolute = (url: string) => new URL(url, SITE.url).href;

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function formatDuration(estimate: string) {
  const [, hours, minutes] = /^(?:(\d+)H)?(?:(\d+)M)?$/.exec(estimate)!;
  const count = (n: string | undefined, unit: string) => (n ? `${n} ${unit}${n === '1' ? '' : 's'}` : '');
  return [count(hours, 'hour'), count(minutes, 'minute')].filter(Boolean).join(' ');
}

const gtn = loadGtn();

export const loadPerson = (id: string): { name: string; kind: string; orcid?: string } =>
  gtn.people[id] ?? { name: id, kind: 'person' };

export const personName = (id: string) => loadPerson(id).name;

type Related = Guide['data']['requirements'][number];

/** Requirements and follow-up items as links. Guides that don't exist yet are left out. */
export function relatedLinks(items: Related[], guides: Guide[]) {
  return items.flatMap((item): { title: string; href?: string; from?: string }[] => {
    if (item.type === 'none') return [{ title: item.title }];
    if (item.type === 'external') return [{ title: item.title, href: item.link }];
    if (item.type === 'field_guide') {
      return item.guides.flatMap((slug: string) => {
        const guide = guides.find((g) => g.slug === slug);
        return guide ? [{ title: guide.data.title, href: guide.url }] : [];
      });
    }
    const base = `https://training.galaxyproject.org/training-material/topics/${item.topic_name}`;
    if (!item.tutorials)
      return [{ title: gtn.topics[item.topic_name] ?? item.topic_name, href: `${base}/`, from: 'GTN' }];
    return item.tutorials.map((name: string) => gtnTutorial(item.topic_name, name));
  });
}

export const gtnTutorial = (topic: string, name: string) => ({
  title: gtn.tutorials[`${topic}/${name}`] ?? name,
  href: `https://training.galaxyproject.org/training-material/topics/${topic}/tutorials/${name}/tutorial.html`,
  from: 'GTN',
});

export function guideFiles(guide: Guide) {
  return guide.depends.files.map((file) => ({
    ...file,
    name: path.basename(file.path),
    size: formatBytes(fs.statSync(path.join(guide.dir, file.path)).size),
  }));
}

const formatBytes = (bytes: number) =>
  bytes < 1000 ? `${bytes} bytes` : bytes < 1e6 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;

export function citation(guide: Guide) {
  const authors = (guide.data.contributions.authorship ?? []).map(personName);
  const version = guide.data.version_history[0]?.version;
  const year = published(guide).slice(0, 4);
  const url = absolute(guide.url);
  const who = authors.length ? authors.join(', ') : SITE.name;
  return {
    text: `${who} (${year}). ${guide.data.title}. ${authors.length ? `${SITE.name}. ` : ''}${version ? `Version ${version}. ` : ''}${url}`,
    bibtex: [
      `@misc{field-guides-${guide.slug},`,
      `  author = {${authors.length ? authors.join(' and ') : `{${SITE.name}}`}},`,
      `  title = {${guide.data.title}},`,
      `  year = {${year}},`,
      ...(version ? [`  note = {Version ${version}},`] : []),
      `  howpublished = {\\url{${url}}}`,
      '}',
    ].join('\n'),
  };
}

/** The public facts about a guide: the catalog entry, and part of its record. */
export function catalogEntry(guide: Guide) {
  const { data } = guide;
  return {
    slug: guide.slug,
    url: absolute(guide.url),
    markdown: absolute(`${guide.url}index.md`),
    record: absolute(`${guide.url}record.json`),
    title: data.title,
    tease: data.tease,
    draft: data.draft,
    guide_type: data.guide_type,
    topic: data.topic,
    tags: data.tags,
    level: data.level,
    time_estimation: data.time_estimation,
    questions: data.questions,
    objectives: data.objectives,
    key_points: data.key_points,
    edam_ontology: data.edam_ontology,
    zenodo_link: data.zenodo_link ?? null,
    galaxy: guide.depends.galaxy,
    servers: guide.depends.servers.map(({ name, url, status, checked }) => ({ name, url, status, checked })),
    license: data.license,
    published: data.draft ? null : published(guide),
    updated: data.draft ? null : updated(guide),
    version: data.version_history[0]?.version ?? null,
    statuses: statuses(guide),
  };
}
