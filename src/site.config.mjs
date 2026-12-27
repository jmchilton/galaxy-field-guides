/**
 * Starts the ID of every feed entry: a domain the project owns, and a day on which it owned it (RFC 4151). Unlike the
 * address of the site it can never change, or readers get every guide again. Guides can't be published before it is set.
 */
const idAuthority = process.env.ID_AUTHORITY ?? 'example.org,2026-12-26';

/** Where the site is, without a slash at the end. A path in it works too: every link then starts with that path. */
const url = (process.env.SITE_URL ?? 'https://jmchilton.github.io/galaxy-field-guides').replace(/\/+$/, '');
const base = new URL(url).pathname.replace(/\/$/, '');

/** The address of a page or file of this site, as links need it: "/guides/" becomes "/galaxy-field-guides/guides/". */
export const sitePath = (path) => base + path;

export const SITE = {
  name: 'Galaxy Field Guides',
  description:
    'Hands-on Galaxy tutorials for scientists, written by AI agents. A person approves each one before it is published.',
  url,
  base,
  urlIsPlaceholder: /(^|\.)example\.\w+$/.test(new URL(url).hostname),
  idAuthority,
  idAuthorityIsPlaceholder:
    !/^([a-z0-9-]+\.)+[a-z]+,\d{4}-\d{2}-\d{2}$/.test(idAuthority) || /(^|\.)example\./.test(idAuthority),
  /** The Git repository. Reports of problems open an issue here. */
  repository: process.env.REPOSITORY_URL ?? 'https://github.com/jmchilton/galaxy-field-guides',
};

/** Drafts are always built, but only listed while developing or when a build asks for them. */
export const SHOW_DRAFTS = process.env.SHOW_DRAFTS
  ? process.env.SHOW_DRAFTS === '1'
  : process.env.NODE_ENV === 'development';

/** A new issue with the guide and step filled in. If the site's address is a placeholder, it links to the guide's source. */
export function reportUrl(slug, step) {
  const title = step ? `${slug}: step ${step.slice(1)} didn't work` : `${slug}: `;
  const guide = SITE.urlIsPlaceholder
    ? `${SITE.repository}/blob/main/content/guides/${slug}/index.md`
    : `${SITE.url}/guides/${slug}/`;
  const body = [
    `Guide: ${guide}${step ? `#${step}` : ''}`,
    'Galaxy server: ',
    '',
    step ? 'What happened instead:' : 'What should change:',
    '',
  ].join('\n');
  return `${SITE.repository}/issues/new?${new URLSearchParams({ title, body })}`;
}
