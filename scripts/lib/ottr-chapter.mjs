/** Writes a guide as a chapter for an OTTR Quarto book, and lists what the finished chapter must say. */
import { inlineFaqs } from '../../src/lib/guide-markdown.mjs';
import {
  absolute,
  citation,
  credit,
  draftNotice,
  replayNotice,
  SCREEN_READER_NOTE,
  formatDate,
  formatDuration,
  GALAXY_NOTES,
  guideFiles,
  licenseUrl,
  READ,
  relatedLinks,
  serverNotes,
  updated,
} from '../../src/lib/site-data.ts';
import { statuses } from '../../src/lib/status.mjs';
import { readGuide } from '../../src/markdown/guide-syntax.mjs';
import { SITE, reportUrl } from '../../src/site.config.mjs';
import { bodyToQuarto, OTTR_BOX, STEPS_CLASS, TABLE_CLASS } from './to-quarto.mjs';

const START = '<!-- guide starts -->';
const END = '<!-- guide ends -->';

/** How compareContent and missingAround must read the rendered chapter. */
export const comparison = (slug) => ({
  boxes: OTTR_BOX,
  stepsClass: STEPS_CLASS,
  markers: { start: /^ guide starts $/, end: /^ guide ends $/ },
  href: (url) => {
    const files = `resources/files/${slug}/`;
    if (url.startsWith(files)) return `files/${url.slice(files.length)}`;
    return url.startsWith(`${SITE.url}/`) ? url.slice(SITE.url.length) : url;
  },
});

/** The facts around the text, in one place, so the chapter and the check for it use the same list. */
function facts(guide, guides) {
  const { data, depends, provenance } = guide;
  const original = absolute(guide.url);
  return {
    original,
    notices: [draftNotice(guide), replayNotice(guide)].filter(Boolean),
    version: data.version_history[0]?.version,
    needs: [
      { title: `Galaxy ${depends.galaxy.minimum} or later` },
      ...relatedLinks(data.requirements, guides).map((item) => ({ ...item, href: item.href && absolute(item.href) })),
    ],
    next: relatedLinks(data.follow_up_training, guides).map((item) => ({
      ...item,
      href: item.href && absolute(item.href),
    })),
    files: guideFiles(guide),
    servers: serverNotes(guide),
    statuses: statuses(guide).map((status) => status.label),
    sources: provenance.sources.map(({ title, url, read }) => ({ title, url, read: READ[read] })),
    datasets: depends.datasets,
    license: { name: data.license, url: licenseUrl(data.license) },
    report: reportUrl(guide.slug),
  };
}

/** Text from a record, safe in Pandoc's Markdown. */
const escape = (text) => text.replace(/[\\`*_{}[\]<>$@^~#|]/g, '\\$&');
const bullets = (items) => items.map((item) => `- ${item}`).join('\n');
const link = ({ title, href, from }) =>
  (href ? `[${escape(title)}](${href})` : escape(title)) + (from ? ` (${from})` : '');
const section = (title, ...parts) => `## ${title} {.unnumbered}\n\n${parts.filter(Boolean).join('\n\n')}\n`;

export function buildChapter(guide, guides, today) {
  const { data, slug } = guide;
  const about = facts(guide, guides);
  const body = inlineFaqs(guide.body).trim();
  const firstHeading = readGuide(body).headings[0]?.line ?? 1;
  const lines = body.split('\n');
  const convert = (text) => bodyToQuarto(text.trim(), { slug, siteUrl: SITE.url });
  const header = {
    description: data.tease,
    // Quarto shows it as "Published", which a draft isn't
    ...(data.draft ? {} : { date: updated(guide) }),
    keywords: data.tags,
    lightbox: true,
    // Or Pandoc turns tabs into spaces, and Galaxy can't read a pasted table
    'preserve-tabs': true,
    // The template's links beside a chapter would send readers to the course, and changes belong in the guide
    'repo-actions': false,
  };
  return `---
${Object.entries(header)
  .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  .join('\n')}
---

# ${escape(data.title)}

\`\`\`{=html}
<style>
.${STEPS_CLASS} > ol { list-style: none; }
.${TABLE_CLASS} { overflow-x: auto; }
main { overflow-wrap: break-word; }
</style>
\`\`\`

${about.notices.map(({ title, text }) => `::: {.warning}\n**${title}** ${text}\n:::\n\n`).join('')}${escape(data.tease)}

${START}

${convert(lines.slice(0, firstHeading - 1).join('\n'))}

${END}

${section('Learning Objectives', bullets(data.objectives.map(escape)))}
${section(
  'Before You Start',
  `This chapter takes about ${formatDuration(data.time_estimation)}. Its level is ${data.level.toLowerCase()}. It answers:`,
  bullets(data.questions.map(escape)),
  'You need:',
  bullets(about.needs.map(link)),
  about.files.length && 'Files:',
  bullets(
    about.files.map(
      (file) =>
        `[${escape(file.name)}](resources/files/${slug}/${file.name}) (${file.size}): ${escape(file.description)}`
    )
  ),
  about.servers.length ? 'Where it works:' : "We don't know a public server where it works yet.",
  bullets(
    about.servers.map(
      (server) => `[${escape(server.name)}](${server.url}): ${server.status}. ${escape(server.details)}`
    )
  ),
  'If you use a screen reader:',
  bullets([SCREEN_READER_NOTE]),
  'If something goes wrong in Galaxy:',
  bullets(GALAXY_NOTES)
)}
${START}

${convert(lines.slice(firstHeading - 1).join('\n'))}

${END}

${section('Key Points', bullets(data.key_points.map(escape)))}
${about.next.length ? section('Where to Go Next', bullets(about.next.map(link))) : ''}
${section(
  'Sources',
  bullets(about.sources.map((source) => `[${escape(source.title)}](${source.url}) (${source.read})`)),
  about.datasets.length && 'Data:',
  bullets(
    about.datasets.map(
      (data) => `[${escape(data.name)}](${data.url}), from ${escape(data.owner)}. License: ${escape(data.license)}`
    )
  )
)}
${section(
  'About This Chapter',
  `This is a converted copy of [${escape(data.title)}](${about.original}) from ${SITE.name}. ${credit(guide)}. How it was checked:`,
  bullets(about.statuses.map(escape)),
  `[The original page](${about.original}#about-this-guide) has the details, the runs in Galaxy and the version history.`,
  `Converted on ${formatDate(today)} from ${versionText(guide, about)}. Change the original, not this copy. [Report a problem with the guide](${about.report}).`,
  data.draft ? "Please don't cite a draft." : `Cite it as: ${escape(citation(guide).text)}`,
  `License: [${data.license}](${about.license.url})`
)}`.replace(/\n{3,}/g, '\n\n');
}

/** The fingerprint names the exact text, also for a draft. `pnpm fingerprint <slug>` prints the current one. */
const versionText = (guide, { version }) =>
  `${version ? `version ${version}` : 'a draft with no version'}, fingerprint ${guide.fingerprints.page}`;

/** What must stand around the guide's text. Written as readers see it, not as the converter writes it. */
export function requiredParts(guide, guides) {
  const { data } = guide;
  const about = facts(guide, guides);
  const { href } = comparison(guide.slug);
  const listed = (what, items) => items.map((text) => ({ what, text }));
  const linked = (what, items) =>
    items.map(({ title, name, href: to, url }) => ({
      what,
      text: title ?? name,
      href: (to ?? url) && href(to ?? url),
    }));
  return [
    { what: 'the title', text: data.title },
    ...about.notices.map(({ title, text }) => ({ what: 'a notice', text: `${title} ${text}`, box: 'warning' })),
    { what: 'the summary', text: data.tease },
    ...listed('an objective', data.objectives),
    ...listed('a question', data.questions),
    ...listed('a key point', data.key_points),
    { what: 'the time', text: formatDuration(data.time_estimation) },
    ...linked('a requirement', about.needs),
    ...about.files.flatMap((file) => [
      { what: 'a file', text: file.name, href: file.path },
      { what: 'what a file is', text: file.description },
    ]),
    ...linked('a server', about.servers),
    ...listed(
      'what we know of a server',
      about.servers.map((server) => `${server.status}. ${server.details}`)
    ),
    { what: 'the note for screen readers', text: SCREEN_READER_NOTE },
    ...listed(
      'a note on trouble in Galaxy',
      GALAXY_NOTES.map((note) => note.replaceAll('**', ''))
    ),
    ...linked('a follow-up tutorial', about.next),
    ...linked('a source', about.sources),
    ...listed(
      'how far a source was read',
      about.sources.map((source) => `${source.title} (${source.read})`)
    ),
    ...linked('a dataset', about.datasets),
    ...listed(
      'the license of a dataset',
      about.datasets.map((data) => `${data.name}, from ${data.owner}. License: ${data.license}`)
    ),
    { what: 'who wrote it', text: credit(guide) },
    ...listed('how it was checked', about.statuses),
    { what: 'the version', text: versionText(guide, about) },
    { what: 'the license', text: `License: ${about.license.name}`, href: about.license.url },
    { what: 'the link to the original', text: data.title, href: href(about.original) },
    { what: 'the link for reports', text: 'Report a problem', href: about.report },
  ];
}
