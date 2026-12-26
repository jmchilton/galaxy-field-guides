import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { describe, it } from 'vitest';

// Each guide tests its own state checks on good and wrong histories: evals/<slug>/test_checks.py.
const withTests = readdirSync('evals').filter((slug) => existsSync(`evals/${slug}/test_checks.py`));

describe('state checks', () => {
  it('follow the links in a captured state', () => {
    execFileSync('python3', ['tests/galaxy/test_capture.py'], { stdio: 'pipe' });
  });

  it.each(withTests)('notice wrong histories: %s', (slug) => {
    execFileSync('python3', [`evals/${slug}/test_checks.py`], { stdio: 'pipe' });
  });
});
