/**
 * Settings to change before the site goes public. The addresses here are placeholders, not real sites.
 */
export const SITE = {
  name: 'Galaxy Field Guides',
  description: 'Hands-on Galaxy tutorials for scientists, written by agents and approved by people.',
  url: process.env.SITE_URL ?? 'https://field-guides.example.org',
  /** The Git repository. Reports of problems open an issue here. */
  repository: process.env.REPOSITORY_URL ?? 'https://field-guides.example.org/repository',
};

/** Drafts are always built, but only listed while developing or when a build asks for them. */
export const SHOW_DRAFTS = process.env.SHOW_DRAFTS
  ? process.env.SHOW_DRAFTS === '1'
  : process.env.NODE_ENV === 'development';

/** A new issue with the guide, step and version filled in. */
export function reportUrl(slug, step) {
  const title = step ? `${slug}: step ${step.slice(1)} didn't work` : `${slug}: `;
  const body = [
    `Guide: ${SITE.url}/guides/${slug}/${step ? `#${step}` : ''}`,
    'Galaxy server: ',
    '',
    step ? 'What happened instead:' : 'What should change:',
    '',
  ].join('\n');
  return `${SITE.repository}/issues/new?${new URLSearchParams({ title, body })}`;
}
