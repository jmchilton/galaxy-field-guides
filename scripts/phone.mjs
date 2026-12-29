#!/usr/bin/env node
/**
 * The guides on a phone. See docs/PHONE.md.
 *
 *   pnpm phone check [slug]     compare the changes for phones with their guides. Needs no Galaxy
 *   pnpm phone show <slug>      print the phone page as Markdown
 *   pnpm phone steps <slug>     print its steps and the hash of their wording as JSON, for the replay
 */
import { stepRecords } from '../src/lib/check-guide.mjs';
import { loadGuide } from '../src/lib/guides.mjs';
import { loadPhone, phoneMarkdown, phoneProblems, phoneSlugs, phoneWording } from '../src/lib/phone.mjs';
import { readGuide } from '../src/markdown/guide-syntax.mjs';

const [command, slug] = process.argv.slice(2);
const load = (name) =>
  loadGuide(name, (file, message) => {
    throw new Error(`${file}: ${message}`);
  });

if (command === 'check') {
  const problems = (slug ? [slug] : phoneSlugs()).flatMap((name) =>
    phoneProblems(load(name), loadPhone(name)).map((problem) => `phone/${name}: ${problem}`)
  );
  console.log(problems.join('\n') || `${slug ? 1 : phoneSlugs().length} phone page(s) fit their guides`);
  process.exitCode = problems.length ? 1 : 0;
} else if (['show', 'steps'].includes(command) && slug) {
  const guide = load(slug);
  const phone = loadPhone(slug);
  const { markdown, problems } = phoneMarkdown(guide.body, phone);
  if (problems.length) throw new Error(problems.join('\n'));
  if (command === 'show') process.stdout.write(markdown);
  // In the shape of steps.yml
  else {
    const steps = stepRecords(readGuide(markdown), guide.steps);
    console.log(JSON.stringify({ wording: phoneWording(markdown), steps }));
  }
} else {
  console.error('usage: pnpm phone check [slug] | show <slug> | steps <slug>');
  process.exitCode = 1;
}
