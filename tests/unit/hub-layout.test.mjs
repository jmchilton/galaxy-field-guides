import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { datasetProblems, placeGuide } from '../../scripts/lib/hub-layout.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-layout-'));
afterAll(() => fs.rmSync(root, { recursive: true }));

const write = (file, text = 'a: 1\n') => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
};
for (const slug of ['one', 'two']) {
  write(`guides/${slug}/index.md`, '# Page\n');
  write(`guides/${slug}/steps.yml`, `slug: ${slug}\n`);
  write(`guides/${slug}/files/data.tsv`, '1\n');
  write(`guides/${slug}/files/nested.yaml`);
}
const problemsOf = (content, own = []) => datasetProblems(path.join(root, content), 'guides', own);

describe('a guide in the hub', () => {
  test('is complete, with no YAML file in content/', () => {
    for (const slug of ['one', 'two'])
      placeGuide(path.join(root, 'guides', slug), {
        page: path.join(root, 'content/guides', slug),
        records: path.join(root, 'data', slug),
      });
    const files = (folder) => fs.readdirSync(path.join(root, folder), { recursive: true }).sort();
    expect(files('content/guides/two')).toEqual(['files', 'files/data.tsv', 'index.md']);
    expect(files('data/two')).toEqual(['files', 'files/nested.yaml', 'steps.yml']);
    expect(fs.readFileSync(path.join(root, 'data/two/steps.yml'), 'utf8')).toBe('slug: two\n');
    expect(problemsOf('content')).toEqual([]);
  });

  test('is an error with records in content/, and the message names the files that overwrite each other', () => {
    const problems = problemsOf('.');
    expect(problems).toHaveLength(2);
    const steps = problems.find((text) => text.includes('steps.yml'));
    expect(steps).toContain('Only one of these files would be left: ');
    for (const slug of ['one', 'two']) expect(steps).toContain(`content/guides/${slug}/steps.yml`);
  });

  test("is an error with one of the hub's own names, and with a name that nobody else has", () => {
    write('single/guides/one/people.yml');
    write('single/guides/one/new.yml');
    const problems = problemsOf('single', ['content/about/people.yml']);
    expect(problems).toHaveLength(2);
    expect(problems.find((text) => text.includes('people'))).toContain('one/people.yml, content/about/people.yml');
    expect(problems.find((text) => text.includes('new'))).toContain('This file belongs outside content/: ');
  });
});
