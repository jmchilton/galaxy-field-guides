#!/usr/bin/env node
/** pnpm validate [slug...]: checks guides against docs/CONTENT.md. Exits 1 if there are errors. */
import path from 'node:path';
import { listGuides } from '../src/lib/guides.mjs';
import { describe, findProblems } from '../src/lib/validate.mjs';

const wanted = process.argv.slice(2);
const all = listGuides();
const problems = findProblems(wanted.length ? wanted : undefined);
for (const slug of wanted.filter((slug) => !all.includes(slug))) {
  problems.push({ level: 'error', file: `content/guides/${slug}`, message: 'no such guide' });
}

const gaps = new Map();
for (const problem of problems) {
  if (problem.level !== 'gap') console.log(describe(problem));
  else gaps.set(problem.file, (gaps.get(problem.file) ?? new Set()).add(problem.message));
}
for (const [file, messages] of gaps) {
  console.log(`DRAFT ${path.relative('.', file)}\n  Before publishing:`);
  for (const message of messages) console.log(`  - ${message}`);
}
const count = (level) => problems.filter((problem) => problem.level === level).length;
console.log(
  `${wanted.length || all.length} guide(s) checked: ${count('error')} error(s), ${count('warning')} warning(s)`
);
process.exitCode = count('error') ? 1 : 0;
