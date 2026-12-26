/**
 * Settings to change before the site goes public. The site's own address is a placeholder.
 */
/**
 * Starts the ID of every feed entry: a domain the project owns, and a day on which it owned it (RFC 4151). Unlike the
 * address of the site it can never change, or readers get every guide again. Guides can't be published before it is set.
 */
const idAuthority = process.env.ID_AUTHORITY ?? 'example.org,2026-12-26';

const url = process.env.SITE_URL ?? 'https://field-guides.example.org';

export const SITE = {
  name: 'Galaxy Field Guides',
  description: 'Hands-on Galaxy tutorials for scientists, written by agents and approved by people.',
  url,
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

/** A new issue with the guide and step filled in. Without a site address yet, it links to the guide's source. */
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
