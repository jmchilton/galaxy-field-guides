#!/usr/bin/env node
/**
 * Copies GTN FAQs into content/gtn-faqs/ as plain Markdown, with their authors, license and source.
 * pnpm faqs add <name> [parameter=value ...]   for example: pnpm faqs add datasets_import_via_link format=xlsx
 * pnpm faqs check                              converts each FAQ again from its pinned commit and compares
 * pnpm faqs update                             moves every FAQ to the newest GTN commit
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parse, stringify } from 'yaml';
import { FAQ_DIR } from '../src/lib/paths.mjs';
import { convertFaq, GTN_SITE } from './lib/convert-faq.mjs';
import { latestCommit, rawFile } from './lib/github.mjs';

const REPO = 'galaxyproject/training-material';
const [action, name, ...pairs] = process.argv.slice(2);

const names = new Map();
const contributorNames = (commit) =>
  names.get(commit) ??
  names
    .set(
      commit,
      rawFile(REPO, commit, 'CONTRIBUTORS.yaml').then((text) => parse(text))
    )
    .get(commit);

async function render(name, commit, parameters) {
  const file = `faqs/galaxy/${name}.md`;
  const { title, contributors, body } = convertFaq(await rawFile(REPO, commit, file), parameters);
  const people = await contributorNames(commit);
  const authors = contributors.map((id) => people[id]?.name ?? id);
  const source = `${GTN_SITE}/training-material/faqs/galaxy/${name}.html`;
  const record = {
    title,
    authors,
    license: 'CC-BY-4.0',
    source,
    path: file,
    commit,
    ...(Object.keys(parameters).length && { parameters }),
  };
  // The credit is part of the text, so it survives wherever the FAQ is embedded
  const credit =
    `From the Galaxy Training Network: [${title}](${source}), by ${authors.join(', ')}. ` +
    `[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), converted to plain Markdown.`;
  return (
    `---\n${stringify(record, { lineWidth: 0 })}---\n\n` +
    `<details>\n<summary>${title}</summary>\n\n${body}\n${credit}\n\n</details>\n`
  );
}

const target = (name) => path.join(FAQ_DIR, `${name}.md`);
const vendored = () =>
  (fs.existsSync(FAQ_DIR) ? fs.readdirSync(FAQ_DIR) : [])
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const text = fs.readFileSync(path.join(FAQ_DIR, file), 'utf8');
      const { commit, parameters = {} } = matter(text).data;
      return { name: path.basename(file, '.md'), text, commit, parameters };
    });

if (action === 'add' && name) {
  const parameters = Object.fromEntries(pairs.map((pair) => [pair.split('=')[0], pair.split('=').slice(1).join('=')]));
  fs.mkdirSync(FAQ_DIR, { recursive: true });
  fs.writeFileSync(target(name), await render(name, await latestCommit(REPO), parameters));
  console.log(`Wrote ${target(name)}. Embed it with: <slot name="/gtn-faqs/${name}" />`);
} else if (action === 'check' || action === 'update') {
  const newest = action === 'update' ? await latestCommit(REPO) : null;
  for (const faq of vendored()) {
    const text = await render(faq.name, newest ?? faq.commit, faq.parameters);
    if (newest) fs.writeFileSync(target(faq.name), text);
    else if (text !== faq.text) {
      console.log(`ERROR ${target(faq.name)} was edited, or the converter changed. Run: pnpm faqs update`);
      process.exitCode = 1;
    }
  }
  console.log(`${vendored().length} FAQ(s) ${newest ? 'updated' : 'checked'}`);
} else {
  console.error('Usage: pnpm faqs add <name> [parameter=value ...] | check | update');
  process.exitCode = 1;
}
