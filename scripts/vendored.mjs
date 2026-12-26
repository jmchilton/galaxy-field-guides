#!/usr/bin/env node
/** pnpm vendored [--update]: checks or refreshes the copies listed in vendored.yml. Exits 1 if a copy was edited. */
import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { latestCommit, rawFile } from './lib/github.mjs';

const update = process.argv.includes('--update');
const document = parseDocument(fs.readFileSync('vendored.yml', 'utf8'));

function excerpt(text, { from, until, path: file }) {
  if (!from) return text;
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith(from));
  const end = lines.findIndex((line, i) => i > start && line.startsWith(until));
  if (start < 0 || end < 0)
    throw new Error(`${file}: "${start < 0 ? from : until}" is no longer there. Fix vendored.yml`);
  return `${lines.slice(start, end).join('\n').trimEnd()}\n`;
}

const heads = new Map();
const head = (repo) => heads.get(repo) ?? heads.set(repo, latestCommit(repo)).get(repo);

for (const item of document.contents.items) {
  const entry = item.toJSON();
  const latest = await head(entry.repo);
  const [pinned, newest] = await Promise.all(
    [entry.commit, latest].map(async (commit) => excerpt(await rawFile(entry.repo, commit, entry.path), entry))
  );
  if (update) {
    fs.mkdirSync(path.dirname(entry.to), { recursive: true });
    fs.writeFileSync(entry.to, newest);
    item.set('commit', latest);
    console.log(`${entry.to}: ${pinned === newest ? 'unchanged' : 'updated'}, now at ${latest.slice(0, 7)}`);
  } else if (!fs.existsSync(entry.to) || fs.readFileSync(entry.to, 'utf8') !== pinned) {
    console.log(
      `ERROR ${entry.to} differs from ${entry.repo}@${entry.commit.slice(0, 7)}. Don't edit copies; run pnpm vendored --update`
    );
    process.exitCode = 1;
  } else if (pinned !== newest) {
    console.log(
      `DRIFT ${entry.to}: changed upstream since ${entry.commit.slice(0, 7)}. Review it, then run pnpm vendored --update`
    );
  } else {
    console.log(`ok ${entry.to}`);
  }
}
if (update) fs.writeFileSync('vendored.yml', document.toString({ lineWidth: 0 }));
