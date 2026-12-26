import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { ID_AUTHORITY: 'fixtures.invalid,2026-01-01', FIELD_GUIDES_ROOT: 'tests/fixtures' },
    include: ['tests/unit/**/*.test.mjs'],
    testTimeout: 120_000, // Each starts a few programs, which is slow on a busy machine
    maxConcurrency: 4,
  },
});
