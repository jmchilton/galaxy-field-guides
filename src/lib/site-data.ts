/** What the pages, feeds and catalog show about each guide. */
import fs from 'node:fs';
import path from 'node:path';
import { SHOW_DRAFTS, SITE } from '../site.config.mjs';
import { listGuides, loadGtn, loadGuide, loadPathways, loadTopics } from './guides.mjs';
import { loadRoute, orbitRuns, orbitSlugs, orbitUrl } from './orbit.mjs';
import { loadPhone, phoneMarkdown, phoneRuns, phoneSlugs, phoneUrl } from './phone.mjs';
import { approvedBy, failedReplay, serverStatus, statuses } from './status.mjs';

/** Validation gives the full list of problems; here the first one stops the build. */
const stop = (file: string, message: string): never => {
  throw new Error(`${path.relative('.', file)}: ${message}. Run pnpm validate.`);
};

/** True for datasets and collections in Galaxy 26.2: the message is the name of the icon that a finished item lacks. */
export const SCREEN_READER_NOTE =
  'In your history, the name of an item begins with a message until it is done, such as "This job is currently running." If it fails, the message is "An error occurred with this dataset." A finished item begins with its number.';

/** Trouble that readers can meet in every guide. Bold as in Markdown. */
export const GALAXY_NOTES = [
  'If a file turns red in your history, click its name to see why. "Failed to fetch" with the number 504 means that the server with the files was too slow. Delete the red item, wait a few minutes and do the step again, unless the step says otherwise.',
  // At 200% in a window of 1280 pixels, two open panels leave no room between them
  'If you zoom in and the middle of Galaxy gets too narrow, click **Tools** on the left and **History** at the top right to close these panels.',
];

type Loaded = ReturnType<typeof loadGuide>;
export type Guide = { [Key in keyof Loaded]: NonNullable<Loaded[Key]> };

export const allGuides = () => listGuides().map((slug) => loadGuide(slug, stop) as Guide);

/** Published guides, newest first. */
export const publishedGuides = () => sortByUpdate(allGuides().filter((guide) => !guide.data.draft));

/** Guides shown in lists on the site. Feeds and the catalog always use publishedGuides. */
export const listedGuides = () => sortByUpdate(allGuides().filter((guide) => SHOW_DRAFTS || !guide.data.draft));

export const topics = () => loadTopics(stop);
export const listedPathways = () => loadPathways(stop).filter((pathway) => SHOW_DRAFTS || !pathway.data.draft);

/** The guide's page for Orbit, or null if there is none to show in lists. All of them are drafts. */
export const orbitLink = (slug: string) => (SHOW_DRAFTS && orbitSlugs().includes(slug) ? orbitUrl(slug) : null);

/** The guide's page for a phone, or null if there is none to show. All of them are drafts. */
export const phoneLink = (slug: string) => (SHOW_DRAFTS && phoneSlugs().includes(slug) ? phoneUrl(slug) : null);

/** What our newest replay on an emulated phone showed, in words. */
export function phoneStatus(guide: Guide) {
  const runs = phoneRuns(guide.slug, phoneMarkdown(guide.body, loadPhone(guide.slug)).markdown);
  const run = runs.find(({ current }) => current) ?? runs[0];
  if (!run) return null;
  const passed = run.checks.filter((check: { passed: boolean }) => check.passed).length;
  return {
    source: `${SITE.repository}/blob/main/phone/${guide.slug}/runs/${run.id}/result.json`,
    who: `On ${formatDate(run.date)}, a script followed ${run.current ? 'the steps on this page' : 'an earlier version of these steps'} on an emulated phone with a screen of ${run.screen.width} by ${run.screen.height} pixels, on our own server with Galaxy ${run.galaxy.version}${run.galaxy.patches.map(({ branch }: { branch: string }) => ` and the proposed change ${branch}`).join('')}.`,
    result:
      run.result === 'pass'
        ? `It got to the end, and Galaxy then held the right results in ${passed} of ${run.checks.length} checks.`
        : `It didn't get to the end${run.failure ? `: ${run.failure}` : ''}.`,
  };
}

/** What our newest run with Orbit showed, in words. Says when the messages have changed since. */
export function orbitStatus(slug: string) {
  const route = loadRoute(slug)!;
  const runs = orbitRuns(slug, route);
  const run = runs.find(({ current }) => current) ?? runs[0];
  if (!run) return null;
  const count = ({ passed, all }: { passed: number; all: number }) => `${passed} of ${all}`;
  const model = run.models.map((name: string) => name.split('/').at(-1)).join(' and ');
  const server = run.server ? ` with Galaxy ${run.server}` : '';
  const destination = run.savedState
    ? `, against saved state${server}`
    : run.server
      ? `, on our own server${server}`
      : '';
  return {
    ...run,
    source: `${SITE.repository}/blob/main/orbit/${slug}/runs/${run.id}/transcript.md`,
    who: `On ${formatDate(run.date)}, a script sent ${run.current ? 'these messages' : 'an earlier version of these messages'} to Orbit ${run.orbit} with the model ${model}${destination}.`,
    result: `${run.savedState ? 'The saved Galaxy state passed' : 'Galaxy then held the right results in'} ${count(run.results)} checks, and Orbit's answers passed ${count(run.answers)}.`,
    cost: `A script's run took ${run.minutes} minutes and ${(run.tokens / 1e6).toFixed(1)} million tokens by Orbit's own count.`,
  };
}

export const updated = (guide: Guide): string => guide.data.version_history[0]?.date ?? guide.data.date;
export const published = (guide: Guide): string => guide.data.version_history.at(-1)?.date ?? guide.data.date;

const sortByUpdate = (guides: Guide[]) => guides.sort((a, b) => updated(b).localeCompare(updated(a)));

/** With the domain. Give it a `url` of a guide or a `sitePath`, not a bare path. */
export const absolute = (url: string) => new URL(url, SITE.url).href;

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function formatDuration(estimate: string) {
  const [, hours, minutes] = /^(?:(\d+)H)?(?:(\d+)M)?$/.exec(estimate)!;
  const count = (n: string | undefined, unit: string) => (n ? `${n} ${unit}${n === '1' ? '' : 's'}` : '');
  return [count(hours, 'hour'), count(minutes, 'minute')].filter(Boolean).join(' ');
}

const gtn = loadGtn();

export const loadPerson = (id: string) => gtn.people[id] ?? { name: id, kind: 'person' };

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

const SERVER = {
  passed: 'An agent finished this guide here',
  failed: "An agent couldn't finish this guide here",
  expected: 'Should work, not tried yet',
  unavailable: "Doesn't work here",
  unknown: 'Not checked',
};

/** What we know about each server the guide names, in words. */
export const serverNotes = (guide: Guide) =>
  guide.depends.servers.map((server) => {
    const toolName = (id: string) => guide.depends.tools.find((tool) => tool.id === id)?.name ?? id;
    const own = server.tools?.map((tool) => `It has ${toolName(tool.id)} ${tool.version}.`) ?? [];
    const accounts = server.open_accounts ? 'Anyone can register.' : "You can't register freely.";
    return {
      name: server.name,
      url: server.url,
      status: SERVER[serverStatus(guide, server)],
      details: [server.note, ...own, accounts, `Checked ${formatDate(server.checked)}.`].join(' '),
    };
  });

/** What a draft says about itself, or null. */
export const draftNotice = (guide: Guide) =>
  guide.data.draft
    ? {
        title: 'This is a draft.',
        text: approver(guide)
          ? 'It is approved but not published yet.'
          : 'Nobody has approved it, and parts may be wrong or missing.',
      }
    : null;

/** Says that Galaxy may have changed since the steps last worked, or null. */
export function replayNotice(guide: Guide) {
  const run = failedReplay(guide);
  return run
    ? {
        title: 'Some steps may no longer work.',
        text: `A script couldn't repeat them on Galaxy ${run.galaxy.version} on ${formatDate(run.date)}.`,
      }
    : null;
}

const LICENSES: Record<string, string> = { 'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/' };

export const licenseUrl = (id: string) => LICENSES[id] ?? `https://spdx.org/licenses/${id}.html`;

/** How far each source was read. */
export const READ = { full: 'read in full', partial: 'read in part', abstract: 'abstract only', record: 'record only' };

/** The person who approved this version. Null for a draft that nobody has approved, or that changed since. */
export function approver(guide: Guide) {
  const id = approvedBy(guide);
  return id && loadPerson(id).kind === 'person' ? id : null;
}

/** Who wrote it and who approved it, for places away from the page. */
export function credit(guide: Guide) {
  const id = approver(guide);
  const authors = (guide.data.contributions.authorship ?? []).map(personName);
  const writers = authors.length ? `${authors.join(', ')} and AI agents` : 'AI agents';
  return `Written by ${writers}${id ? `, approved by ${personName(id)}` : '. No person has approved it yet'}`;
}

export function citation(guide: Guide) {
  const authors = (guide.data.contributions.authorship ?? []).map(personName);
  const version = guide.data.version_history[0]?.version;
  const year = updated(guide).slice(0, 4);
  const url = absolute(guide.url);
  const who = authors.length ? authors.join(', ') : SITE.name;
  return {
    text: `${who} (${year}). ${guide.data.title}. ${authors.length ? `${SITE.name}. ` : ''}${version ? `Version ${version}. ` : ''}${credit(guide)}. ${url}`,
    bibtex: [
      `@misc{field-guides-${guide.slug},`,
      `  author = {${authors.length ? authors.join(' and ') : `{${SITE.name}}`}},`,
      `  title = {${guide.data.title}},`,
      `  year = {${year}},`,
      `  note = {${version ? `Version ${version}. ` : ''}${credit(guide)}},`,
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
    credit: credit(guide),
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
    servers: guide.depends.servers.map((server) => ({
      name: server.name,
      url: server.url,
      status: serverStatus(guide, server),
      checked: server.checked,
    })),
    license: data.license,
    published: data.draft ? null : published(guide),
    updated: data.draft ? null : updated(guide),
    version: data.version_history[0]?.version ?? null,
    statuses: statuses(guide),
  };
}
