import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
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
  return cliWithEnv({}, ...args);
}

function cliWithEnv(env, ...args) {
  const offline = path.join(root, 'offline.mjs');
  const inject = fs.existsSync(offline) ? ['--import', offline] : [];
  return spawnSync(process.execPath, [...inject, CLI, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      GFG_RUNTIME: path.join(root, 'runtime'),
      PATH: `${path.join(root, 'bin')}:${process.env.PATH}`,
      ...env,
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
  write('bin/package.json', JSON.stringify({ type: 'commonjs' }));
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
    `#!${process.execPath}
     require('node:fs').appendFileSync('uv-calls.txt', process.argv.slice(2).join(' ') + '\\n');
     console.log(process.argv.includes('status') ? '{"version":"mock"}' : ${JSON.stringify(account)});
    `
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
    expect(read('uv-calls.txt').trim().split('\n')).toEqual([
      'run -q scripts/galaxy/server.py status',
      'run -q scripts/galaxy/server.py new-account orbit',
    ]);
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

describe('a caller-provided Orbit account', () => {
  const file = 'private account.json';
  const key = 'synthetic+key';
  const url = 'http://127.0.0.1:18263';
  const guide = 'test-guide';

  beforeEach(() => {
    mockRunner();
    write(file, JSON.stringify({ url: url + '/', api_key: key }));
    fs.chmodSync(path.join(root, file), 0o600);
    write(
      'offline.mjs',
      `import assert from 'node:assert/strict';
       import { EventEmitter } from 'node:events';
       import { appendFileSync } from 'node:fs';
       import http from 'node:http';
       import https from 'node:https';
       import { Readable } from 'node:stream';
       const reply = (address, request, headers) => {
         assert.ok(address.startsWith(${JSON.stringify(url + '/api/')}));
         assert.equal(request.method ?? 'GET', 'GET');
         assert.ok(request.signal instanceof AbortSignal);
         appendFileSync('fetch-paths.txt', new URL(address).pathname + '\\n');
         if (address.endsWith('/version')) {
           assert.equal(headers['x-api-key'], undefined);
           return Response.json({ version_major: '26.2', version_minor: 'rc1' });
         }
         assert.equal(headers['x-api-key'], ${JSON.stringify(key)});
         if (address.endsWith('/users/current')) {
           return Response.json({ id: 'stub-user-id', is_admin: false, username: 'stub-private-identity' });
         }
         assert.match(address, /\\/api\\/(jobs|invocations)\\?/);
         return Response.json([]);
       };
       function stubRequest(Agent) {
         return (address, request, respond) => {
           assert.ok(request.agent instanceof Agent);
           assert.deepEqual(request.agent.options.proxyEnv, {});
           assert.equal(request.headers, undefined);
           const output = new EventEmitter();
           const headers = {};
           output.setHeader = (name, value) => { headers[name.toLowerCase()] = value; };
           output.end = async () => {
             try {
               const answer = reply(address, request, headers);
               const body = Readable.from([Buffer.from(await answer.arrayBuffer())]);
               body.statusCode = answer.status;
               respond(body);
             } catch (error) {
               output.emit('error', error);
             }
           };
           return output;
         };
       }
       http.request = stubRequest(http.Agent);
       https.request = stubRequest(https.Agent);
       globalThis.fetch = () => { throw new Error('Caller-supplied loopback must use a direct transport'); };
       const timeout = globalThis.setTimeout;
       globalThis.setTimeout = (fn, milliseconds, ...args) => timeout(fn, milliseconds === 3000 ? 1 : milliseconds, ...args);
      `
    );
    write(
      'bin/docker',
      `#!${process.execPath}
       const assert = require('node:assert/strict');
       const fs = require('node:fs');
       if (process.argv[2] === 'run') {
         const key = process.env.GALAXY_API_KEY;
         assert.equal(key, ${JSON.stringify(key)});
         const expectedUrl = fs.existsSync('expected-url.txt') ? fs.readFileSync('expected-url.txt', 'utf8') : ${JSON.stringify(url)};
         assert.equal(process.env.GALAXY_URL, expectedUrl);
         assert.ok(process.argv.includes('GALAXY_API_KEY'));
         assert.ok(process.argv.every((arg) => !arg.includes(key) && !arg.includes(${JSON.stringify(file)})));
         if (fs.existsSync('account-change.txt')) {
           const file = ${JSON.stringify(file)};
           if (fs.readFileSync('account-change.txt', 'utf8') === 'in place') {
             fs.appendFileSync(file, '\\n');
           } else {
             fs.writeFileSync('replacement', fs.readFileSync(file), { mode: 0o600 });
             fs.renameSync('replacement', file);
           }
         }
         console.error('Synthetic Docker warning for ' + key);
         console.log(JSON.stringify({type: 'turn_end', message: {
           role: 'assistant', content: 'Compared ' + key, stopReason: 'stop'
         }}));
       }
      `
    );
    write('orbit/test-guide/guided.yml', stringify({ ...ROUTE, guide }));
    write('content/guides/test-guide/index.md', `---\n${stringify({ objectives: [OBJECTIVE] })}---\n`);
    write(
      'evals/test-guide/checks.py',
      `import json, os, sys
from pathlib import Path

if '--account' in sys.argv:
    account = Path(sys.argv[sys.argv.index('--account') + 1])
    assert account == Path('/proc/self/fd/3')
    assert account.samefile(Path.cwd() / ${JSON.stringify(file)})
    assert json.loads(account.read_text())['api_key'] == ${JSON.stringify(key)}
    Path(sys.argv[sys.argv.index('--save') + 1]).write_text('{}')
    check = 'used bound caller account'
else:
    assert not (Path.cwd() / ${JSON.stringify(file)}).exists()
    state = json.loads(Path(sys.argv[sys.argv.index('--state') + 1]).read_text())
    diagnostic = state['diagnostic']
    print(diagnostic, file=sys.stderr)
    Path(os.environ['CHECKS_JSON']).write_text(json.dumps([
        {'check': 'label ' + diagnostic, 'detail': 'detail ' + diagnostic, 'passed': False}
    ]))
    sys.exit(1)
Path(os.environ['CHECKS_JSON']).write_text(json.dumps([{'check': check, 'passed': True}]))
`
    );
  });

  it('reports how to disable network debug before any request with the synthetic API key', () => {
    const ran = cliWithEnv({ NODE_DEBUG: 'http*,net' }, 'run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain(
      'Disable Node network debugging for private Galaxy requests and restart the launcher.'
    );
    expect(ran.stderr + ran.stdout).not.toContain(key);
    expect(fs.existsSync(path.join(root, 'fetch-paths.txt'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'uv-calls.txt'))).toBe(false);
  });

  it('keeps a malformed response with an encoded synthetic key out of the turn report', () => {
    const encoded = encodeURIComponent(key);
    write(
      'orbit/test-guide/guided.yml',
      stringify({
        ...ROUTE,
        guide,
        turns: [
          {
            ...ROUTE.turns[0],
            by_hand: {
              history: 'Fixture',
              tool: 'test_tool',
              datasets: {},
              result: 'Fixture output',
              why: 'Use the fixture',
            },
          },
        ],
      })
    );
    write(
      'offline.mjs',
      read('offline.mjs').replace(
        "if (address.endsWith('/users/current')) {",
        `if (address.endsWith('/histories')) return new Response(${JSON.stringify(encoded)});
         if (address.endsWith('/users/current')) {`
      )
    );
    const ran = cli('run', guide, '--account', file);
    const diagnostic = "The learner's own step failed: Private Galaxy returned an unreadable response.";
    expect(ran.stdout).toContain(diagnostic);
    expect(read('fetch-paths.txt')).toContain('/api/histories');
    const folder = runFolder();
    expect(readJson(`${folder}/turns.json`)[0].errors).toContain(diagnostic);
    for (const output of [ran.stdout, ran.stderr, read(`${folder}/turns.json`), read(`${folder}/transcript.md`)]) {
      expect(output).not.toContain(encoded);
      expect(output).not.toContain(key);
    }
  });

  it('uses the chosen Galaxy and keeps the credential out of the CLI arguments and runner files', () => {
    const original = read(file);
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(0);
    expect(ran.stderr).toBe('');
    expect(ran.stdout).not.toContain(key);
    expect(fs.existsSync(path.join(root, 'uv-calls.txt'))).toBe(false);
    expect(read('fetch-paths.txt').split('\n').slice(0, 2)).toEqual(['/api/version', '/api/users/current']);
    expect(read(file)).toBe(original);

    const folder = runFolder();
    const runPath = path.join(root, folder);
    expect(read(`${folder}/account`)).toBe(path.join(root, file));
    expect(fs.statSync(path.join(runPath, 'account')).mode & 0o777).toBe(0o600);
    const result = readJson(`${folder}/result.json`);
    expect(result.server).toEqual({ version: '26.2.rc1' });
    expect(result.galaxy).toEqual([{ check: 'used bound caller account', passed: true }]);
    for (const entry of fs.readdirSync(runPath, { recursive: true })) {
      if (fs.statSync(path.join(runPath, entry)).isFile()) {
        expect(read(path.join(folder, entry))).not.toContain(key);
        expect(read(path.join(folder, entry))).not.toContain('stub-private-identity');
      }
    }
    expect(read(`${folder}/compare.errors.txt`)).toContain('<api_key>');
  });

  it('rejects a readable-by-others account before any Galaxy request or default provisioning', () => {
    fs.chmodSync(path.join(root, file), 0o644);
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('access limited to you');
    expect(ran.stderr).not.toContain(key);
    expect(fs.existsSync(path.join(root, 'fetch-paths.txt'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'uv-calls.txt'))).toBe(false);
  });

  it('rejects copying the private account into the container work folder as a route input', () => {
    fs.linkSync(path.join(root, file), path.join(root, 'route-input.txt'));
    write('orbit/test-guide/guided.yml', stringify({ ...ROUTE, guide, files: ['route-input.txt'] }));
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('separate from the route inputs');
    expect(fs.existsSync(path.join(root, 'runtime/orbit/runs'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'uv-calls.txt'))).toBe(false);
  });

  it('keeps a failed version response private and never falls back to the default server', () => {
    write(
      'offline.mjs',
      read('offline.mjs').replace(
        "Response.json({ version_major: '26.2', version_minor: 'rc1' })",
        `new Response(${JSON.stringify(key)}, { status: 401 })`
      )
    );
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('Could not read the Galaxy version');
    expect(ran.stderr + ran.stdout).not.toContain(key);
    expect(fs.existsSync(path.join(root, 'uv-calls.txt'))).toBe(false);
  });

  it('assigns a direct HTTPS agent for a TLS loopback Galaxy', () => {
    const secure = url.replace('http:', 'https:');
    write(file, JSON.stringify({ url: secure, api_key: key }));
    write('expected-url.txt', secure);
    write('offline.mjs', read('offline.mjs').replace(url, secure));
    const ran = cli('run', guide, '--account', file, '--until', 'compare');
    expect(ran.status).toBe(0);
    expect(read('fetch-paths.txt').split('\n').slice(0, 2)).toEqual(['/api/version', '/api/users/current']);
  });

  it('keeps all supplied-account requests away from inherited environment proxies', async ({ onTestFinished }) => {
    const targetRequests = [];
    const proxyRequests = [];
    async function listen(handler, onConnect) {
      const server = createServer(handler);
      if (onConnect) server.on('connect', onConnect);
      await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
      onTestFinished(() => new Promise((resolve) => server.close(resolve)));
      return `http://127.0.0.1:${server.address().port}`;
    }
    const galaxy = await listen((request, response) => {
      const endpoint = new URL(request.url, url).pathname;
      targetRequests.push({ endpoint, authorized: request.headers['x-api-key'] === key });
      let content = [];
      if (endpoint === '/api/version') content = { version_major: '26.2', version_minor: 'rc1' };
      if (endpoint === '/api/users/current') content = { id: 'stub-user-id', is_admin: false };
      response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(content));
    });
    const recordProxy = (request) => proxyRequests.push(Boolean(request.headers['x-api-key']));
    const proxy = await listen(
      (request, response) => {
        recordProxy(request);
        response.writeHead(204).end();
      },
      (request, socket) => {
        recordProxy(request);
        socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
      }
    );
    const env = {
      ...process.env,
      GFG_RUNTIME: path.join(root, 'runtime'),
      PATH: `${path.join(root, 'bin')}:${process.env.PATH}`,
      NODE_USE_ENV_PROXY: '1',
      HTTP_PROXY: proxy,
      http_proxy: proxy,
      HTTPS_PROXY: proxy,
      https_proxy: proxy,
      NO_PROXY: '',
      no_proxy: '',
    };
    const run = promisify(execFile);
    // Confirm that ordinary fetch really uses the configured proxy before measuring the runner.
    const controlUrl = `${galaxy}/proxy-control`;
    await run(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        'await fetch(process.argv[1], {signal: AbortSignal.timeout(3000)}).catch(() => {});',
        controlUrl,
      ],
      { cwd: root, env, timeout: 5_000 }
    );
    const controlRequests = proxyRequests.splice(0);
    expect(controlRequests.length).toBeGreaterThan(0);
    expect(controlRequests.every((authorized) => !authorized)).toBe(true);
    expect(targetRequests).toEqual([]);
    write(file, JSON.stringify({ url: galaxy, api_key: key }));
    write('expected-url.txt', galaxy);
    write(
      'offline.mjs',
      `const timeout = globalThis.setTimeout;
       globalThis.setTimeout = (fn, ms, ...args) => timeout(fn, ms === 3000 ? 1 : ms, ...args);
      `
    );
    const result = await run(
      process.execPath,
      ['--import', path.join(root, 'offline.mjs'), CLI, 'run', guide, '--account', file, '--until', 'compare'],
      { cwd: root, env, timeout: 15_000 }
    );
    expect(result.stdout).toContain('learning: 1 of 1 checks passed');
    expect(proxyRequests).toEqual([]);
    expect(targetRequests.slice(0, 2)).toEqual([
      { endpoint: '/api/version', authorized: false },
      { endpoint: '/api/users/current', authorized: true },
    ]);
    expect(targetRequests.slice(2).length).toBeGreaterThan(0);
    expect(targetRequests.slice(2).every(({ authorized }) => authorized)).toBe(true);
  });

  it('rejects non-loopback HTTPS before a request or default provisioning', () => {
    write(file, JSON.stringify({ url: 'https://galaxy.example.invalid', api_key: key }));
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('trusted Galaxy loopback URL');
    expect(fs.existsSync(path.join(root, 'fetch-paths.txt'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'uv-calls.txt'))).toBe(false);
  });

  it.each([
    ['an unauthorized key', "new Response('stub-private-identity', { status: 401 })"],
    ['an anonymous response', "Response.json({ id: null, username: 'stub-private-identity' })"],
    ['an admin account', "Response.json({ id: 'stub-user-id', is_admin: true })"],
    ['a redirected identity check', "Response.redirect('http://elsewhere.invalid')"],
  ])('rejects %s at preflight without exposing the response', (_, response) => {
    const source = read('offline.mjs');
    write(
      'offline.mjs',
      source.replace(
        "Response.json({ id: 'stub-user-id', is_admin: false, username: 'stub-private-identity' })",
        response
      )
    );
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('Could not verify a registered non-admin user');
    expect(ran.stderr + ran.stdout).not.toContain('stub-private-identity');
    expect(fs.existsSync(path.join(root, 'runtime/orbit/runs'))).toBe(false);
  });

  it.each(['in place', 'by replacement'])('rejects an account file changed %s before live grading', (change) => {
    write('account-change.txt', change);
    const ran = cli('run', guide, '--account', file);
    expect(ran.status).toBe(1);
    expect(ran.stderr).toContain('private Orbit account file changed since execution');
    expect(fs.existsSync(path.join(root, runFolder(), 'galaxy-checks.json'))).toBe(false);
  });

  it('keeps account-free checker diagnostics private and preserves original run evidence', () => {
    expect(cli('run', guide, '--account', file).status).toBe(0);
    const folder = runFolder();
    const original = read(`${folder}/result.json`);
    const transcript = read(`${folder}/transcript.md`);
    const sentinel = 'synthetic-state-secret-sentinel';
    write(`${folder}/state.json`, JSON.stringify({ diagnostic: sentinel }));
    fs.rmSync(path.join(root, file));

    const graded = cli('grade', folder);
    expect(graded.status).toBe(1);
    expect(graded.stdout).toContain('FAIL Saved-state check 1');
    expect(graded.stdout + graded.stderr).not.toContain(sentinel);
    expect(read(`${folder}/regrade.json`)).not.toContain(sentinel);
    expect(readJson(`${folder}/regrade.json`).galaxy).toEqual([{ check: 'Saved-state check 1', passed: false }]);
    const privateReport = `${folder}/galaxy-regrade-checks.json`;
    expect(read(privateReport)).toContain(sentinel);
    expect(fs.statSync(path.join(root, privateReport)).mode & 0o777).toBe(0o600);
    expect(read(`${folder}/result.json`)).toBe(original);
    expect(read(`${folder}/transcript.md`)).toBe(transcript);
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
