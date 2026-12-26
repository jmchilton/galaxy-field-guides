#!/usr/bin/env node
/**
 * pnpm grade <slug> <run-id> [arguments]   runs evals/<slug>/checks.py on the state saved with a run, and writes the
 *                                          result into run.yml. The arguments go to the checker, such as --stage quality
 * pnpm grade [slug]                        grades every run that counts again. It must give what run.yml says
 *
 * So nobody types what a checker found, and a better checker finds out if an earlier run shouldn't have passed.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { listGuides, loadGuide } from '../src/lib/guides.mjs';
import { ROOT } from '../src/lib/paths.mjs';
import { isCurrent } from '../src/lib/status.mjs';

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

/** What the checker finds in the saved state: [{ check, passed, detail }] */
function grade(slug, id, args) {
  const checker = path.join(ROOT, 'evals', slug, 'checks.py');
  const state = path.join(ROOT, 'runs', slug, id, 'state.json');
  for (const file of [checker, state]) if (!fs.existsSync(file)) fail(`${file} doesn't exist. See docs/EVALS.md`);
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-'));
  const results = path.join(folder, 'checks.json');
  const { stdout, stderr } = spawnSync('python3', [checker, '--state', state, ...args], {
    encoding: 'utf8',
    env: { ...process.env, CHECKS_JSON: results, PYTHONPATH: path.resolve('scripts/galaxy') },
  });
  const found = fs.existsSync(results) ? JSON.parse(fs.readFileSync(results, 'utf8')) : null;
  fs.rmSync(folder, { recursive: true });
  // Checks.report() in scripts/galaxy/state.py writes them
  if (!found?.length) fail(`${checker} gave no results for ${id}:\n${stdout}${stderr}`);
  return found;
}

const [slug, id, ...args] = process.argv.slice(2);
if (id) {
  const file = path.join(ROOT, 'runs', slug, id, 'run.yml');
  if (!fs.existsSync(file)) fail(`${file} doesn't exist`);
  const found = grade(slug, id, args);
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  const checks = document.createNode(found.map(({ check, passed }) => ({ check, passed })));
  for (const item of checks.items) item.flow = true;
  document.set('checks', checks);
  if (args.length) {
    const node = document.createNode(args);
    node.flow = true;
    document.set('graded_with', node);
  } else document.delete('graded_with');
  fs.writeFileSync(file, document.toString({ lineWidth: 0, flowCollectionPadding: false }));
  const failed = found.filter((check) => !check.passed);
  for (const { check, detail } of failed) console.log(`FAIL ${check}: ${detail}`);
  console.log(`Wrote ${found.length} checks to ${path.relative('.', file)}, ${failed.length} failed`);
  if (failed.length && String(document.get('result')).startsWith('pass')) fail('But result says that the run passed');
} else {
  const stop = (file, message) => fail(`${file}: ${message}`);
  let graded = 0;
  for (const guide of (slug ? [slug] : listGuides()).map((name) => loadGuide(name, stop))) {
    // Runs of earlier steps don't count any more, and today's checker may ask for something else
    const counting = guide.runs.filter(
      (run) => run.kind !== 'exploratory' && run.result.startsWith('pass') && isCurrent(guide, run)
    );
    for (const run of counting) {
      const said = JSON.stringify(run.checks);
      const found = grade(guide.slug, run.id, run.graded_with).map(({ check, passed }) => ({ check, passed }));
      if (JSON.stringify(found) !== said) {
        console.log(`ERROR ${guide.slug}/${run.id}: the checker finds something else than run.yml says`);
        for (const { check } of found.filter(({ passed }) => !passed)) console.log(`  fails now: ${check}`);
        console.log(`  To write down what it finds: pnpm grade ${[guide.slug, run.id, ...run.graded_with].join(' ')}`);
        process.exitCode = 1;
      }
      graded++;
    }
  }
  console.log(`Graded ${graded} run(s) again`);
}
