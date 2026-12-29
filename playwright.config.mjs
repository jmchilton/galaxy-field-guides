/**
 * Browser tests on a site built from tests/fixtures. With SITE_DIR=dist they run on the real guides instead.
 */
import { defineConfig } from '@playwright/test';
import { SITE } from './src/site.config.mjs';

const port = 4702;
// With the site's path. The tests open addresses without a slash at the start, so they stay in it
const baseURL = `http://localhost:${port}${SITE.base}/`;
const outDir = process.env.SITE_DIR ?? process.env.OUT_DIR ?? '.cache/test-site';
// --force, because Astro keeps rendered Markdown and doesn't notice a change to a plugin
const build = process.env.SITE_DIR ? '' : 'astro build --force && node scripts/check-site.mjs "$OUT_DIR" && ';

export default defineConfig({
  testDir: 'tests/site',
  outputDir: '.cache/test-results',
  workers: 3,
  reporter: 'list',
  use: { baseURL },
  webServer: {
    command: `${build}node scripts/serve.mjs "$OUT_DIR" ${port}`,
    env: {
      FIELD_GUIDES_ROOT: process.env.FIELD_GUIDES_ROOT ?? 'tests/fixtures',
      ID_AUTHORITY: process.env.ID_AUTHORITY ?? 'fixtures.invalid,2026-01-01',
      OUT_DIR: outDir,
      SHOW_DRAFTS: process.env.SHOW_DRAFTS ?? '1',
    },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
