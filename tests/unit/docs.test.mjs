/** The skills and docs tell agents what to run and read. These tests fail when they name something that isn't there. */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { formatDuration } from '../../src/lib/site-data.ts';
import { SITE } from '../../src/site.config.mjs';

const { scripts } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const skills = fs.readdirSync('skills').filter((name) => name !== 'shared');
const files = [
  'AGENTS.md',
  'README.md',
  ...fs.readdirSync('docs').map((name) => `docs/${name}`),
  ...fs.readdirSync('skills/shared').map((name) => `skills/shared/${name}`),
  ...skills.map((name) => `skills/${name}/SKILL.md`),
].filter((file) => file.endsWith('.md') && !file.endsWith('prose-rules.md'));

const BUILT_IN = new Set(['install', 'exec', 'add']);

describe.each(files)('%s', (file) => {
  const text = fs.readFileSync(file, 'utf8');

  test('names commands that exist', () => {
    const commands = [...text.matchAll(/(?:^|[`&|] ?)pnpm ([a-z][\w:-]*)/gm)].map((match) => match[1]);
    expect(commands.filter((name) => !BUILT_IN.has(name) && !(name in scripts))).toEqual([]);
  });

  test('names files that exist', () => {
    const named = [
      ...text.matchAll(/(?<![\w/.-])((?:docs|skills|schemas|src|scripts|tests|planning|templates)\/[\w./-]*\w)/g),
    ];
    const linked = [
      ...text.replace(/```[\s\S]*?```|`[^`]*`/g, '').matchAll(/\]\((?!https?:|#|files\/|images\/|\/)([^)#]+)/g),
    ].map(({ 1: target }) => path.join(path.dirname(file), target));
    const missing = [...named.map((match) => match[1]), ...linked].filter((name) => !fs.existsSync(name));
    expect([...new Set(missing)]).toEqual([]);
  });
});

const guides = fs.readdirSync('content/guides').filter((name) => fs.existsSync(`content/guides/${name}/index.md`));
test.each(guides)('the table in README.md has the guide %s as it is now', (slug) => {
  const { data } = matter(fs.readFileSync(`content/guides/${slug}/index.md`, 'utf8'), { engines: { yaml: parse } });
  const row = fs
    .readFileSync('README.md', 'utf8')
    .split('\n')
    .find((line) => line.startsWith('| [') && line.includes(`(${SITE.url}/guides/${slug}/)`));
  expect(row, 'its row, with a link to the page').toBeDefined();
  const [title, , time, status] = row.slice(2, -2).split(' | ');
  expect(title).toContain(`[${data.title}]`);
  expect(time).toBe(formatDuration(data.time_estimation));
  expect(status).toBe(data.draft ? 'Draft' : 'Published');
});

test.each(skills)('the skill %s says what it is for', (name) => {
  const { data } = matter(fs.readFileSync(`skills/${name}/SKILL.md`, 'utf8'), { engines: { yaml: parse } });
  expect(data.name).toBe(name);
  expect(data.description).toMatch(/\bUse /);
  expect(fs.readFileSync('AGENTS.md', 'utf8')).toContain(name);
});
