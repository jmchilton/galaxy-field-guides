#!/usr/bin/env node
/**
 * pnpm test:workflow <slug> [name]: runs the tests of a guide's workflows on the local Galaxy with Planemo, and records
 * the result beside each test file. The workflow is the one in depends.yml: a file kept with the guide, or an address
 * that names a commit. Needs uv, a running server and the guide's tools (docs/GALAXY_SERVER.md).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sha256 } from '../src/lib/fingerprint.mjs';
import { loadGuide } from '../src/lib/guides.mjs';
import { ROOT } from '../src/lib/paths.mjs';
import { resultFile, testProblem } from '../src/lib/workflow.mjs';

const PLANEMO = 'planemo==0.75.48';
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const server = (...args) =>
  execFileSync('uv', ['run', '-q', 'scripts/galaxy/server.py', ...args], { encoding: 'utf8' });

const [slug, name] = process.argv.slice(2);
if (!slug) fail('Usage: pnpm test:workflow <slug> [name]');
const guide = loadGuide(slug, (file, message) => fail(`${file}: ${message}`));
const workflows = guide.depends.workflows.filter((workflow) => !name || workflow.name === name);
if (!workflows.length) fail(`depends.yml of ${slug} has no such workflow`);
for (const workflow of workflows) {
  if (!workflow.test) fail(`The workflow "${workflow.name}" has no test`);
  const problem = testProblem(path.join(ROOT, workflow.test));
  if (problem) fail(`${workflow.test} ${problem}`);
}

let facts;
try {
  facts = JSON.parse(server('status'));
} catch (error) {
  fail(`Galaxy isn't ready:\n${error.stdout}${error.stderr}`);
}
if (facts.patches)
  fail('Galaxy runs with unreleased fixes. Readers have none, so stop it and start it without --fixes');
const account = JSON.parse(fs.readFileSync(server('new-account', 'workflow-test').trim(), 'utf8'));

for (const workflow of workflows) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'workflow-'));
  try {
    // The test may read files beside it. Planemo finds it by its name
    fs.cpSync(path.dirname(path.join(ROOT, workflow.test)), folder, { recursive: true });
    const file = path.join(folder, `workflow-under-test${path.extname(workflow.path ?? workflow.url)}`);
    fs.copyFileSync(path.join(ROOT, workflow.test), path.join(folder, 'workflow-under-test-tests.yml'));
    if (workflow.path) fs.copyFileSync(path.join(guide.dir, workflow.path), file);
    else {
      const raw = workflow.url.replace(
        /^https:\/\/github\.com\/(.+?)\/blob\//,
        'https://raw.githubusercontent.com/$1/'
      );
      const response = await fetch(raw, { headers: { 'User-Agent': 'galaxy-field-guides' } });
      if (!response.ok) fail(`${workflow.url} returned ${response.status}`);
      fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
    }
    const report = path.join(folder, 'report.json');
    const args = ['test', '--engine', 'external_galaxy', '--galaxy_url', facts.url, '--no_shed_install'];
    const outputs = ['--test_output', path.join(folder, 'report.html'), '--test_output_json', report];
    spawnSync('uvx', ['--from', PLANEMO, 'planemo', ...args, ...outputs, file], {
      cwd: folder,
      stdio: ['ignore', 'inherit', 'inherit'],
      // Not as an argument, because other people on this machine can read those
      env: { ...process.env, PLANEMO_GALAXY_USER_KEY: account.api_key },
    });
    if (!fs.existsSync(report)) fail('Planemo stopped before it had a result');
    const { tests } = JSON.parse(fs.readFileSync(report, 'utf8'));
    const result = {
      workflow: workflow.name,
      source: workflow.path ?? workflow.url,
      workflow_sha256: sha256(file),
      test_sha256: sha256(path.join(ROOT, workflow.test)),
      date: new Date().toISOString().slice(0, 10),
      galaxy: { version: facts.version, commit: facts.commit },
      planemo: PLANEMO.split('==')[1],
      tests: tests.map(({ id, data }) => ({ test: id, status: data.status })),
    };
    const target = resultFile(workflow.test);
    fs.writeFileSync(path.join(ROOT, target), `${JSON.stringify(result, null, 2)}\n`);
    const passed = result.tests.filter(({ status }) => status === 'success').length;
    console.log(`${workflow.name}: ${passed} of ${result.tests.length} tests passed. Wrote ${target}`);
    if (passed !== result.tests.length || !passed) process.exitCode = 1;
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
}
