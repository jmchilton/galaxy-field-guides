import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { ID_AUTHORITY: 'fixtures.invalid,2026-01-01', FIELD_GUIDES_ROOT: 'tests/fixtures' },
    include: ['tests/unit/**/*.test.mjs'],
    testTimeout: 30_000,
    maxConcurrency: 8,
  },
});
