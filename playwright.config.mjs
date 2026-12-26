/**
 * Browser tests on a site built from tests/fixtures. With SITE_DIR=dist they run on the real guides instead.
 */
import { defineConfig } from '@playwright/test';

const port = 4702;
const outDir = process.env.SITE_DIR ?? '.cache/test-site';
// --force, because Astro keeps rendered Markdown and doesn't notice a change to a plugin
const build = process.env.SITE_DIR
  ? ''
  : 'SHOW_DRAFTS=1 ID_AUTHORITY=fixtures.invalid,2026-01-01 FIELD_GUIDES_ROOT=tests/fixtures astro build --force && node scripts/check-site.mjs .cache/test-site && ';

export default defineConfig({
  testDir: 'tests/site',
  outputDir: '.cache/test-results',
  workers: 3,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `${build}node scripts/serve.mjs ${outDir} ${port}`,
    env: { OUT_DIR: outDir },
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
