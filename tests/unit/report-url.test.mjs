import { describe, expect, it } from 'vitest';
import { SITE, reportUrl } from '../../src/site.config.mjs';

describe('the link that reports a problem', () => {
  const body = new URL(reportUrl('a-guide', 's2.1')).searchParams.get('body');

  it('points at the step in the guide’s source while the site has no address', () => {
    expect(SITE.urlIsPlaceholder).toBe(true);
    expect(body).toContain(`${SITE.repository}/blob/main/content/guides/a-guide/index.md#s2.1`);
    expect(body).not.toContain(SITE.url);
  });
});
