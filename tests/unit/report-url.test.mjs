import { afterEach, describe, expect, it, vi } from 'vitest';

async function load(url) {
  vi.resetModules();
  if (url) vi.stubEnv('SITE_URL', url);
  return import('../../src/site.config.mjs');
}
const bodyOf = ({ reportUrl }) => new URL(reportUrl('a-guide', 's2.1')).searchParams.get('body');
afterEach(() => vi.unstubAllEnvs());

describe('the address of the site', () => {
  it('may have a path, which every link then starts with', async () => {
    for (const url of ['https://a.test/some/path', 'https://a.test/some/path/']) {
      const { SITE, sitePath } = await load(url);
      expect(SITE.url).toBe('https://a.test/some/path');
      expect(sitePath('/guides/')).toBe('/some/path/guides/');
    }
  });

  it('may be the top of a domain', async () => {
    for (const url of ['https://a.test', 'https://a.test/']) {
      const { SITE, sitePath } = await load(url);
      expect(SITE.url).toBe('https://a.test');
      expect(sitePath('/guides/')).toBe('/guides/');
    }
  });
});

describe('the link that reports a problem', () => {
  it('names the step on the page', async () => {
    const config = await load();
    expect(config.SITE.urlIsPlaceholder).toBe(false);
    expect(bodyOf(config)).toContain(`Guide: ${config.SITE.url}/guides/a-guide/#s2.1`);
  });

  it('points at the guide’s source if the site’s address is a placeholder', async () => {
    const config = await load('https://field-guides.example.org');
    expect(bodyOf(config)).toContain(`${config.SITE.repository}/blob/main/content/guides/a-guide/index.md#s2.1`);
  });
});
