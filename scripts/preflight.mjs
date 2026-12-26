#!/usr/bin/env node
/**
 * node scripts/preflight.mjs: says what this machine lacks, before anything is installed. Needs only Node.
 * Exits 1 if something needed is missing.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { missing } from './lib/preflight.mjs';

const answer = (command, ...args) => {
  const { status, stdout } = spawnSync(command, args, { encoding: 'utf8', timeout: 20_000 });
  return status === 0 ? stdout.trim() : null;
};
const home = (file) => path.join(os.homedir(), file);
const runtime = process.env.GFG_RUNTIME ?? home('projects/galaxy-field-guides-runtime');
/** The nearest folder that exists, because df needs one. */
const existing = (folder) => (fs.existsSync(folder) ? folder : existing(path.dirname(folder)));
const disk = fs.statfsSync(existing(runtime));
const engines = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).engines.node;

const items = missing({
  node: process.versions.node,
  engines,
  platform: process.platform,
  pnpm: answer('pnpm', '--version'),
  git: answer('git', '--version'),
  python: answer('python3', '--version'),
  uv: answer('uv', '--version'),
  // Docker answers only if this user may use it
  docker: answer('docker', 'info', '--format', '{{.ServerVersion}}'),
  mamba: [process.env.GFG_MAMBA, 'mamba', 'micromamba', 'conda', home('miniforge3/bin/mamba')].some(
    (command) => command && answer(command, '--version')
  ),
  quarto: answer(process.env.QUARTO ?? 'quarto', '--version'),
  setUp: fs.existsSync(path.join(runtime, 'secrets.json')),
  memory: os.totalmem() / 1e9,
  disk: (disk.bavail * disk.bsize) / 1e9,
});

for (const { group, name, why, fix, optional } of items) {
  console.log(`${optional ? 'OPTIONAL' : 'MISSING '} ${name} (${group}): ${why}\n         ${fix}`);
}
const needed = items.filter((item) => !item.optional);
console.log(
  needed.length
    ? `${needed.length} missing. The site needs only what is marked (site)`
    : 'Nothing needed is missing. Next: pnpm install && pnpm setup:browser. For Galaxy: docs/GALAXY_SERVER.md'
);
process.exitCode = needed.length ? 1 : 0;
