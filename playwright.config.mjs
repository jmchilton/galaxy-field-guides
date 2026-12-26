/**
 * Browser tests on a site built from tests/fixtures. With SITE_DIR=dist they run on the real guides instead.
 * Astro starts its servers in the background when an agent runs it, so ASTRO_PREVIEW_BACKGROUND=0 keeps ours in front.
 */
import { defineConfig } from '@playwright/test';

const port = 4702;
const outDir = process.env.SITE_DIR ?? '.cache/test-site';
const build = process.env.SITE_DIR
  ? ''
  : 'SHOW_DRAFTS=1 ID_AUTHORITY=fixtures.invalid,2026-01-01 FIELD_GUIDES_ROOT=tests/fixtures astro build && node scripts/check-site.mjs .cache/test-site && ';

export default defineConfig({
  testDir: 'tests/site',
  outputDir: '.cache/test-results',
  workers: 3,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `${build}astro preview --port ${port}`,
    env: { OUT_DIR: outDir, ASTRO_PREVIEW_BACKGROUND: '0' },
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
