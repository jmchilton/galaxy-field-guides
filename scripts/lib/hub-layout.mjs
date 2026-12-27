/**
 * Where a guide's files go in galaxy-hub. docs/HUB.md explains why the records aren't beside the page: the hub makes a
 * dataset of every YAML file in content/ and calls it by its bare name, so one steps.yml overwrites another.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isYaml = (file) => /\.ya?ml$/.test(file);
const filesIn = (folder) =>
  fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));

/** Copies a guide: YAML files to `records`, everything else to `page`. */
export function placeGuide(dir, { page, records }) {
  for (const file of filesIn(dir)) {
    const target = path.join(isYaml(file) ? records : page, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(dir, file), target);
  }
}

/** The YAML files of the hub itself, also those that a sparse checkout leaves out. */
export function hubYaml(hub) {
  const files = execFileSync('git', ['ls-tree', '-r', '-z', '--name-only', 'HEAD', 'content/'], {
    cwd: hub,
    encoding: 'utf8',
    maxBuffer: 1e9,
  });
  return files.split('\0').filter(isYaml);
}

/**
 * What would go wrong with YAML files of ours in the hub's content/. One is already an error, because the build reports
 * two with the same name only when their copies happen to mix.
 */
export function datasetProblems(content, section, own) {
  const ours = filesIn(path.join(content, section))
    .filter(isYaml)
    .map((file) => `content/${section}/${file}`);
  return [...new Set(ours.map((file) => path.basename(file)))].map((name) => {
    const same = [...ours, ...own].filter((file) => path.basename(file) === name);
    const what = same.length > 1 ? 'Only one of these files would be left' : 'This file belongs outside content/';
    return `The hub would make its dataset ${name} of our file. ${what}: ${same.join(', ')}. See docs/HUB.md`;
  });
}
