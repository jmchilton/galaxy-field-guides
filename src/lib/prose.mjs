/** Finds words that skills/shared/prose-rules.md bans, and semicolons, in the text of a guide. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKIP, visit } from 'unist-util-visit';

const RULES = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../skills/shared/prose-rules.md');

/** We write about agent harnesses, so Foundry's ban on the word doesn't fit here. */
const ALLOWED = new Set(['harness']);

function bannedWords() {
  const [, list = ''] = fs.readFileSync(RULES, 'utf8').split('Treat these words and phrases as banned');
  const lines = list.split('\n').filter((line) => line.startsWith('- ') && !line.startsWith('- Formulaic'));
  // Only the lists of plain words: "- Puffery: `pivotal`, `paramount`."
  const words = lines
    .filter((line) => /^- [\w -]+: `/.test(line))
    .flatMap((line) => [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1].toLowerCase()));
  if (words.length < 20)
    throw new Error(`the list of banned words in ${RULES} has changed shape. Fix src/lib/prose.mjs`);
  return words.filter((word) => !ALLOWED.has(word));
}

const pattern = new RegExp(`\\b(${bannedWords().join('|')})\\b`, 'gi');

/** Returns `[{ line, message }]`. Code, quotation marks and on-screen labels (bold) are left alone. */
export function proseProblems(tree) {
  const problems = [];
  visit(tree, (node) => {
    if (node.type === 'strong') return SKIP;
    if (node.type !== 'text') return;
    const text = node.value.replace(/"[^"]*"|“[^”]*”/g, (quoted) => ' '.repeat(quoted.length));
    const line = node.position.start.line;
    for (const [word] of text.matchAll(pattern)) problems.push({ line, message: `"${word}" is a banned word` });
    if (text.includes(';')) problems.push({ line, message: 'use a period or a comma, not a semicolon' });
  });
  return problems;
}
