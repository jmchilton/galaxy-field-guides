import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { readRoute, routeTarget } from '../../scripts/lib/orbit.mjs';
import { gtnOrbitFingerprint } from '../../src/lib/gtn-orbit-route.mjs';

const CLI = fileURLToPath(new URL('../../scripts/orbit.mjs', import.meta.url));
const KEY = 'gtn/statistics/machinelearning';
const FOLDER = `orbit/${KEY}`;
const OBJECTIVE = 'Compare held-out predictions with their labels';
const ROUTE = {
  guide: KEY,
  summary: 'Check a classifier',
  turns: [{ id: 'compare', says: 'Compare the predictions.', teaches: [OBJECTIVE] }],
  galaxy: { grade: true },
};

let root;

function write(file, text) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
}

function cli(...args) {
  const offline = path.join(root, 'offline.mjs');
  const inject = fs.existsSync(offline) ? ['--import', offline] : [];
  return spawnSync(process.execPath, [...inject, CLI, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      GFG_RUNTIME: path.join(root, 'runtime'),
      PATH: `${path.join(root, 'bin')}:${process.env.PATH}`,
    },
  });
}

const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const readJson = (name) => JSON.parse(read(name));

function writePage(...ids) {
  const frontmatter = stringify({
    title: 'Classify parcels',
    tease: 'Check a model on rows it has never seen before.',
    draft: true,
  });
  write(
    `${FOLDER}/guided.md`,
    `---\n${frontmatter}---\n\n${ids.map((id) => `\`\`\`orbit\n${id}\n\`\`\`\n`).join('\n')}`
  );
}

function mockRunner() {
  const account = path.join(root, 'mock-account.json');
  write('mock-account.json', JSON.stringify({ url: 'https://mock.invalid', api_key: 'mock-key' }));
  write('runtime/orbit/agent/auth.json', JSON.stringify({ 'openai-codex': true }));
  write(
    'offline.mjs',
    `globalThis.fetch = async (url) => {
      if (!url.startsWith('https://mock.invalid/api/')) throw new Error('Unexpected URL in runner test');
      return new Response('[]');
    };
    const timeout = globalThis.setTimeout;
    globalThis.setTimeout = (fn, milliseconds, ...args) => timeout(fn, milliseconds === 3000 ? 1 : milliseconds, ...args);
    `
  );
  write(
    'bin/uv',
    `#!${process.execPath}\nconsole.log(process.argv.includes('status') ? '{"version":"mock"}' : ${JSON.stringify(account)});\n`
  );
  write(
    'bin/docker',
    `#!${process.execPath}
     if (process.argv[2] === 'run') {
       const failed = process.argv.includes('Interrupt this turn.');
       console.log(JSON.stringify({ type: 'turn_end', message: {
         role: 'assistant', content: failed ? '' : 'Compared.', stopReason: failed ? 'error' : 'stop',
         errorMessage: 'Scripted interruption'
       } }));
     }
    `
  );
  for (const name of ['uv', 'docker']) fs.chmodSync(path.join(root, 'bin', name), 0o700);
}

function runFolder() {
  const base = 'runtime/orbit/runs';
  const [name] = fs.readdirSync(path.join(root, base));
  return `${base}/${name}`;
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-runner-'));
  write(`${FOLDER}/guided.yml`, stringify(ROUTE));
  write(`${FOLDER}/objectives.yml`, stringify([OBJECTIVE]));
  write(`${FOLDER}/checks.py`, '');
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('GTN route keys', () => {
  it.each([
    'gtn',
    'gtn/statistics',
    'gtn/statistics/machinelearning/extra',
    'training/statistics/machinelearning',
    '../workbook-import',
    'gtn/statistics/../../workbook-import',
    'gtn/../machinelearning',
    '/gtn/statistics/machinelearning',
    'gtn//machinelearning',
    'gtn/statistics/machinelearning\n',
    'gtn\\statistics\\machinelearning',
    'gtn/statistics/%2e%2e',
  ])('refuses %j before loading it', (key) => {
    expect(routeTarget(key)).toBeNull();
    expect(readRoute(root, key).route).toBeNull();
  });

  it('refuses an unsupported key and a traversal key through the CLI', () => {
    for (const key of ['training/statistics/machinelearning', 'gtn/statistics/../../workbook-import']) {
      const checked = cli('check', key);
      expect(checked.status).toBe(1);
      expect(checked.stdout).toContain('use a guide slug or gtn/<topic>/<name>');
    }
  });

  it('keeps guide alternatives and restricts the GTN counterpart to guided', () => {
    expect(routeTarget('sample-sheet-rnaseq', 'swapped-labels').checker).toBe('evals/sample-sheet-rnaseq/checks.py');
    expect(routeTarget(KEY).checker).toBe(`${FOLDER}/checks.py`);
    expect(routeTarget(KEY, 'other')).toBeNull();
    expect(routeTarget('sample-sheet-rnaseq', '../other')).toBeNull();
    expect(routeTarget('sample-sheet-rnaseq', 'Mixed_Case')).toBeNull();
    expect(routeTarget('fine_tuning_protTrans')).toBeNull();
  });
});

describe('GTN route checks', () => {
  it('checks and prints a route without a local guide or reader page', () => {
    const checked = cli('check', KEY);
    expect(checked.status).toBe(0);
    expect(checked.stdout).toContain(`ok    ${FOLDER}/guided.yml`);
    expect(cli('say', KEY).stdout).toContain('--- compare\nCompare the predictions.');
  });

  it('discovers the nested counterpart and still checks guide alternatives and page coverage', () => {
    write('content/guides/legacy/index.md', `---\n${stringify({ objectives: [OBJECTIVE] })}---\n`);
    write('orbit/legacy/alternative.yml', stringify({ ...ROUTE, guide: 'legacy' }));
    const upcoming = 'gtn/example_topic/fine_tuning_protTrans';
    write(`orbit/${upcoming}/guided.yml`, stringify({ ...ROUTE, guide: upcoming }));
    write(`orbit/${upcoming}/objectives.yml`, stringify([OBJECTIVE]));
    write(`orbit/${upcoming}/checks.py`, '');
    write(`${FOLDER}/runs/example/result.json`, '{}');
    writePage('wrong');
    const checked = cli('check');
    expect(checked.status).toBe(1);
    expect(checked.stdout).toContain(`ERROR ${FOLDER}/guided.yml: the page shows the messages wrong`);
    expect(checked.stdout).toContain('ok    orbit/legacy/alternative.yml');
    expect(checked.stdout).toContain(`ok    orbit/${upcoming}/guided.yml`);
    expect(checked.stdout).toContain('No page for Orbit yet (skills/orbit-page): legacy');
  });

  it.each([
    ['an empty objectives file', 'objectives.yml', '[]', 'nonempty list'],
    ['a missing objective', 'objectives.yml', stringify(['Inspect the model']), 'no turn teaches the objective'],
    ['a wrong guide key', 'guided.yml', stringify({ ...ROUTE, guide: 'machinelearning' }), 'guide: is machinelearning'],
    ['disabled state checks', 'guided.yml', stringify({ ...ROUTE, galaxy: { grade: false } }), 'galaxy.grade'],
    ['a duplicate turn', 'guided.yml', stringify({ ...ROUTE, turns: [...ROUTE.turns, ...ROUTE.turns] }), 'there twice'],
    ['a missing route file', 'guided.yml', stringify({ ...ROUTE, files: ['missing.tsv'] }), 'files: no missing.tsv'],
  ])('rejects %s', (_, file, text, message) => {
    write(`${FOLDER}/${file}`, text);
    expect(readRoute(root, KEY).problems.join('\n')).toContain(message);
  });

  it('requires the lesson checker', () => {
    fs.rmSync(path.join(root, FOLDER, 'checks.py'));
    expect(readRoute(root, KEY).problems).toContain(`there is no checker at ${FOLDER}/checks.py`);
  });
});

describe('GTN Galaxy grading', () => {
  beforeEach(mockRunner);

  it('dispatches to the lesson checker to save state and uses the saved state on regrade', () => {
    write(
      `${FOLDER}/checks.py`,
      `import argparse, json, os
from pathlib import Path

parser = argparse.ArgumentParser()
source = parser.add_mutually_exclusive_group(required=True)
source.add_argument('--account', type=Path)
source.add_argument('--state', type=Path)
parser.add_argument('--save', type=Path)
args = parser.parse_args()
if args.account:
    assert args.account.name == 'mock-account.json'
    args.save.write_text(json.dumps({'prediction': 1}))
    state = json.loads(args.save.read_text())
    source = 'mock capture'
else:
    state = json.loads(args.state.read_text())
    source = 'saved state'
passed = state['prediction'] == 1
Path(os.environ['CHECKS_JSON']).write_text(json.dumps([{'check': source, 'passed': passed}]))
raise SystemExit(0 if passed else 1)
`
    );
    const first = cli('run', KEY);
    expect(first.stderr).toBe('');
    expect(first.status).toBe(0);
    expect(first.stdout).toContain('galaxy: 1 of 1 checks passed');
    const folder = runFolder();
    const provenance = read(`${folder}/about.json`);
    const original = read(`${folder}/result.json`);
    const transcript = read(`${folder}/transcript.md`);
    expect(JSON.parse(original).execution).toEqual({
      status: 'complete',
      expected: ['compare'],
      completed: ['compare'],
      requested_stop: null,
      galaxy_checked: true,
      fingerprint: gtnOrbitFingerprint(root, KEY, readRoute(root, KEY).route),
    });
    write(`${folder}/state.json`, JSON.stringify({ prediction: 0 }));
    const regrade = cli('grade', folder);
    expect(regrade.status).toBe(1);
    expect(regrade.stdout).toContain('FAIL saved state');
    const result = readJson(`${folder}/regrade.json`);
    expect(result.guide).toBe(KEY);
    expect(result.galaxy).toEqual([{ check: 'saved state', passed: false }]);
    expect(result.execution).toEqual(JSON.parse(original).execution);
    expect(read(`${folder}/result.json`)).toBe(original);
    expect(read(`${folder}/about.json`)).toBe(provenance);
    expect(read(`${folder}/transcript.md`)).toBe(transcript);
  });

  it.each([
    ['an empty check list', '[]', 'reported no checks'],
    ['a string result', '[{"check":"mock check","passed":"false"}]', 'boolean results'],
    ['a pass without state', '[{"check":"mock pass","passed":true}]', 'did not save Galaxy state'],
  ])('refuses %s', (_, results, message) => {
    write(
      `${FOLDER}/checks.py`,
      `import os\nfrom pathlib import Path\nPath(os.environ['CHECKS_JSON']).write_text('${results}')\n`
    );
    const graded = cli('run', KEY);
    expect(graded.status).toBe(1);
    expect(graded.stdout).toContain(message);
    expect(readJson(`${runFolder()}/result.json`).execution.galaxy_checked).toBe(false);
  });

  it.each([
    ['a truncated check report', '[{"check":', '{}', 'did not write a readable JSON check report'],
    [
      'an invalid saved state',
      '[{"check":"mock pass","passed":true}]',
      'not JSON',
      'saved unreadable JSON in state.json',
    ],
  ])('saves an unchecked summary for %s', (_, checks, state, message) => {
    write(
      `${FOLDER}/checks.py`,
      `import os, sys
from pathlib import Path

Path(sys.argv[sys.argv.index('--save') + 1]).write_text(${JSON.stringify(state)})
Path(os.environ['CHECKS_JSON']).write_text(${JSON.stringify(checks)})
`
    );
    const graded = cli('run', KEY);
    expect(graded.status).toBe(1);
    expect(graded.stderr).toBe('');
    expect(graded.stdout).toContain(message);
    const result = readJson(`${runFolder()}/result.json`);
    expect(result.execution).toMatchObject({ status: 'complete', galaxy_checked: false });
    expect(result.galaxy).toEqual([]);
    expect(result.galaxy_error).toContain(message);
  });
});

describe('GTN execution provenance', () => {
  beforeEach(() => {
    mockRunner();
    const next = { id: 'reflect', says: 'Interrupt this turn.' };
    write(`${FOLDER}/guided.yml`, stringify({ ...ROUTE, turns: [...ROUTE.turns, next] }));
    writePage('compare', 'reflect');
  });

  it.each([
    ['partial', ['--until', 'compare'], 'compare', 0],
    ['interrupted', [], null, 1],
    ['interrupted', ['--until', 'reflect'], 'reflect', 1],
  ])('marks %s execution and preserves the requested stop', (status, options, stop, code) => {
    const ran = cli('run', KEY, ...options);
    expect(ran.status).toBe(code);
    const folder = runFolder();
    const result = readJson(`${folder}/result.json`);
    expect(result.execution).toMatchObject({
      status,
      expected: ['compare', 'reflect'],
      completed: ['compare'],
      requested_stop: stop,
      galaxy_checked: false,
    });
    expect(result.galaxy).toEqual([]);
    expect(fs.existsSync(path.join(root, folder, 'state.json'))).toBe(false);
  });

  it.each(['reader page', 'checker', 'removed stop turn'])('rejects regrading after changing the %s', (changed) => {
    const ran = cli('run', KEY, '--until', 'reflect');
    expect(ran.status).toBe(1);
    const folder = runFolder();
    const original = read(`${folder}/result.json`);
    const transcript = read(`${folder}/transcript.md`);
    if (changed === 'reader page')
      write(`${FOLDER}/guided.md`, `${read(`${FOLDER}/guided.md`)}\nAnother instruction.\n`);
    if (changed === 'checker') write(`${FOLDER}/checks.py`, '# New checker implementation\n');
    if (changed === 'removed stop turn') {
      write(`${FOLDER}/guided.yml`, stringify(ROUTE));
      writePage('compare');
    }
    const graded = cli('grade', folder);
    expect(graded.status).toBe(1);
    expect(graded.stderr).toContain('GTN route sources changed since execution');
    expect(read(`${folder}/result.json`)).toBe(original);
    expect(read(`${folder}/transcript.md`)).toBe(transcript);
    expect(fs.existsSync(path.join(root, folder, 'regrade.json'))).toBe(false);
  });

  it('fingerprints declared tool dependencies and copied input data', () => {
    write(`${FOLDER}/guided.yml`, stringify({ ...ROUTE, files: ['inputs.tsv'] }));
    writePage('compare');
    write('inputs.tsv', 'x\ty\n');
    const fingerprint = () => gtnOrbitFingerprint(root, KEY, readRoute(root, KEY).route);
    const first = fingerprint();
    write(`${FOLDER}/depends.yml`, 'tools: []\n');
    const withDependencies = fingerprint();
    expect(withDependencies).not.toBe(first);
    write('inputs.tsv', 'x\ty\n1\t2\n');
    expect(fingerprint()).not.toBe(withDependencies);
  });
});
