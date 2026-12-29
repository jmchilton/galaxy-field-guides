import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const launcher = fileURLToPath(new URL('../../scripts/reader.mjs', import.meta.url));
const pin = 'fe84c387a65aa249dfb8adf522ada0bf52cb0323';
const pageCommit = 'a'.repeat(12);
const url = 'http://127.0.0.1:18263';
const account = {
  url,
  username: 'synthetic-reader-login',
  password: 'synthetic-reader-password',
  session_cookie: '15'.repeat(40),
  session_csrf_token: 'd12f'.repeat(4),
  user_id: 'e29f'.repeat(4),
};
const activeKey = 'synthetic-existing+key';
const dependencies = `galaxy: {minimum: '26.1'}
tools:
  - {id: test_tool, name: Test Tool, version: '2.7.1+galaxy1'}
  - {id: shed.invalid/repos/owner/repo/check, name: Check, version: '1.0'}
`;

let temp;
let checkout;
let privateFile;
let runtime;
const write = (file, contents, mode) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents, { mode });
};

beforeEach(() => {
  temp = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-unit-'));
  checkout = path.join(temp, 'checkout');
  runtime = path.join(temp, 'runtime');
  privateFile = path.join(temp, 'private-reader.json');
  write(path.join(checkout, 'content/guides/demo/index.md'), 'Fixture');
  write(path.join(checkout, 'content/guides/demo/depends.yml'), dependencies);
  write(path.join(checkout, 'skills/literal-run/reader.md'), 'Read {{page}} at {{galaxy}} and use {{folder}}');
  write(path.join(runtime, 'tools/pwcli/node_modules/.bin/playwright-cli'), '');
  write(path.join(runtime, 'tools/pwcli/chromium'), '');
  write(
    path.join(runtime, 'tools/pwcli/node_modules/playwright-core/index.js'),
    "exports.chromium = { executablePath: () => require('node:path').resolve('../runtime/tools/pwcli/chromium') };"
  );
  write(path.join(runtime, 'tools/pwcli/package.json'), '{}');
  write(privateFile, JSON.stringify(account), 0o600);
  write(
    path.join(temp, 'offline.mjs'),
    `
    import assert from 'node:assert/strict';
    import children from 'node:child_process';
    import { EventEmitter } from 'node:events';
    import fs from 'node:fs';
    import http from 'node:http';
    import { syncBuiltinESMExports } from 'node:module';
    import net from 'node:net';
    import path from 'node:path';
    import { Readable } from 'node:stream';

    const log = (...values) => fs.appendFileSync('../calls.jsonl', JSON.stringify(values) + '\\n');
    const scenario = process.env.READER_SCENARIO;
    const account = ${JSON.stringify(account)};
    let openedPage;
    let originalSessionEnded = false;
    let preflightSignal;
    children.execFileSync = (name, args, options) => {
      log(name, ...args);
      if (name === 'git' && args[0] === 'status') return '';
      if (name === 'git' && args[0] === 'rev-parse') return '${pageCommit}';
      if (name === 'git' && args[0] === 'show') {
        assert.equal(args[1], '${pageCommit}:content/guides/demo/depends.yml');
        return ${JSON.stringify(dependencies)};
      }
      if (name === 'git' && args[0] === 'archive') {
        assert.equal(args[1], '${pageCommit}');
        return Buffer.alloc(0);
      }
      if (name === 'tar' || name === 'ps') return '';
      if (name === 'node' && args.includes('build')) {
        if (scenario !== 'default') assert.equal(options.env.FIELD_GUIDES_ROOT, options.cwd);
        for (const name of [
          'guides/demo/index.html', 'guides/demo/files/demo.txt', 'guides/demo/images/demo.png',
          'guides/demo/record.json', 'guides/demo/index.md', 'guides/demo/phone/index.html',
          'guides/demo/orbit/index.html', 'guides/other/index.html', '_astro/main.css',
        ]) {
          const file = path.join(options.env.OUT_DIR, name);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, '<main><p>Fixture page</p></main>');
        }
        return '';
      }
      if (name === 'uv' && scenario === 'default') {
        return args.includes('status') ? JSON.stringify({ url: 'http://localhost:8262', version: '26.2', commit: 'local-pin' })
          : path.resolve('../private-reader.json');
      }
      if (name === './browser') {
        if (args[0] === 'open') openedPage = args[1];
        return args[0] === 'snapshot' ? openedPage : '';
      }
      throw new Error('Unexpected child command');
    };
    children.spawn = (name, args) => {
      log(name, ...args);
      assert.equal(args[0], 'scripts/serve.mjs');
      return { pid: 123456, unref() {} };
    };
    net.createServer = () => ({
      listen(_port, _host, ready) { queueMicrotask(ready); return this; },
      address: () => ({ port: 12345 }),
      close: (done) => done(),
    });
    syncBuiltinESMExports();
    globalThis.fetch = async (address) => {
      log('fetch', address);
      const url = new URL(address);
      if (scenario === 'default' && url.port === '8262') {
        return Response.json({ version: url.searchParams.get('tool_version') });
      }
      assert.equal(url.port, '12345');
      return new Response('page');
    };

    http.request = (address, options, respond) => {
      const url = new URL(address);
      const endpoint = url.pathname;
      const keyStatus = '/api/users/' + account.user_id + '/api_key/detailed';
      assert.equal(options.headers, undefined);
      assert.equal(url.origin, account.url);
      assert.ok(options.agent instanceof http.Agent);
      assert.deepEqual(options.agent.options.proxyEnv, {});
      assert.ok(options.signal instanceof AbortSignal);
      assert.equal(options.method, endpoint === '/user/logout' ? 'POST' : 'GET');
      const matches = {
        '/api/version': { version_major: '26.2', version_minor: 'rc1' },
        '/api/users/current': { username: account.username, id: account.user_id, is_admin: false },
        [keyStatus]: { key: ${JSON.stringify(activeKey)} },
        '/api/histories': [{ name: 'Unnamed history', count: 0 }],
        '/api/workflows': [],
        '/api/tools/test_tool': { id: 'test_tool', version: '2.7.1+galaxy1' },
        '/api/tools/shed.invalid/repos/owner/repo/check': { id: 'shed.invalid/repos/owner/repo/check/1.0', version: '1.0' },
        '/user/logout': { message: 'Success.' },
      };
      assert.ok(Object.hasOwn(matches, endpoint));
      if (endpoint === '/api/version') {
        preflightSignal = options.signal;
        if (scenario === 'wrong-galaxy') matches[endpoint].version_minor = 'rc2';
      }
      if (scenario === 'wrong-user') matches['/api/users/current'].username = account.password;
      if (scenario === 'admin') matches['/api/users/current'].is_admin = true;
      if (scenario === 'history') matches['/api/histories'][0].count = 1;
      if (scenario === 'workflow') matches['/api/workflows'] = [{ name: account.password }];
      if (scenario === 'wrong-tool') matches['/api/tools/test_tool'].id = account.session_cookie;
      if (scenario === 'wrong-version') matches['/api/tools/test_tool'].version = account.session_cookie;

      let status = 200;
      if (endpoint === keyStatus) {
        if (scenario === 'key-status-redirect') status = 302;
        else if (scenario !== 'active-key') status = 204;
      }
      if (endpoint === '/api/users/current' && !originalSessionEnded && scenario === 'redirect') status = 302;
      if (endpoint === '/user/logout') {
        assert.equal(url.search, '');
        assert.notEqual(options.signal, preflightSignal);
        if (scenario === 'logout-error') status = 500;
        if (scenario === 'logout-redirect') status = 302;
        if (scenario === 'logout-bad-response') matches[endpoint] = { message: account.session_csrf_token };
      }
      if (endpoint === '/api/users/current' && originalSessionEnded) {
        assert.notEqual(options.signal, preflightSignal);
        if (scenario !== 'cookie-still-active') {
          matches[endpoint] = { total_disk_usage: 0, nice_total_disk_usage: '0 bytes', quota_percent: null };
        }
        if (scenario === 'replay-invalid') delete matches[endpoint].quota_percent;
        if (scenario === 'replay-redirect') status = 302;
        if (scenario === 'replay-error') status = 503;
      }
      const response = Readable.from(status === 204 ? [] : [JSON.stringify(matches[endpoint])]);
      response.statusCode = status;
      if (status === 302) response.headers = { location: 'https://redirect.invalid/' };
      if (endpoint === keyStatus && status === 200) {
        response[Symbol.asyncIterator] = () => {
          log('active-key-body-read');
          throw new Error('An active key response body must not be read');
        };
      }
      if (endpoint === '/user/logout' && status === 200) {
        response.headers = { 'set-cookie': ['galaxysession=replacement'] };
      }
      const request = new EventEmitter();
      const headers = {};
      request.setHeader = (name, value) => { headers[name.toLowerCase()] = value; };
      request.end = (body) => {
        log('request', options.method, endpoint + url.search, Boolean(headers.cookie));
        assert.equal(headers['x-api-key'], undefined);
        assert.equal(headers.cookie, endpoint === '/api/version' ? undefined : 'galaxysession=' + account.session_cookie);
        if (endpoint === '/user/logout') {
          assert.equal(headers['content-type'], 'application/x-www-form-urlencoded');
          assert.equal(headers['content-length'], Buffer.byteLength(body));
          assert.deepEqual([...new URLSearchParams(body)], [['session_csrf_token', account.session_csrf_token]]);
          if (status === 200) originalSessionEnded = true;
        } else assert.equal(body, undefined);
        respond(response);
      };
      return request;
    };
  `
  );
});

afterEach(() => fs.rmSync(temp, { recursive: true, force: true }));

function cli(scenario, ...args) {
  return cliWithEnv({}, scenario, ...args);
}

function cliWithEnv(env, scenario, ...args) {
  return spawnSync(process.execPath, ['--import', path.join(temp, 'offline.mjs'), launcher, ...args], {
    cwd: checkout,
    encoding: 'utf8',
    env: { ...process.env, GFG_RUNTIME: runtime, READER_SCENARIO: scenario, ...env },
  });
}

const selected = (scenario, commit = pin) => cli(scenario, 'demo', '--account', privateFile, '--galaxy-commit', commit);
const calls = () => fs.readFileSync(path.join(temp, 'calls.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const readers = () => path.join(runtime, 'readers');

function expectNoSecrets(run) {
  for (const secret of [
    privateFile,
    account.username,
    account.password,
    account.session_cookie,
    account.session_csrf_token,
    activeKey,
    account.user_id,
  ]) {
    expect(run.stdout + run.stderr).not.toContain(secret);
  }
}

describe('private reader launcher', () => {
  it('reports how to disable network debug before any request with the synthetic session', () => {
    const result = cliWithEnv(
      { NODE_DEBUG: 'nEt,HttPs' },
      'private',
      'demo',
      '--account',
      privateFile,
      '--galaxy-commit',
      pin
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'Disable Node network debugging for private Galaxy requests and restart the launcher.'
    );
    expectNoSecrets(result);
    expect(fs.existsSync(readers())).toBe(false);
    expect(calls().some(([name]) => name === 'request' || name === 'uv')).toBe(false);
  });

  it('checks committed pins and verifies logout before creating the blind-reader artifacts', () => {
    write(path.join(checkout, 'content/guides/demo/depends.yml'), 'tools: []');
    const started = selected('private');
    expect(started.stderr).toBe('');
    expect(started.status).toBe(0);
    expect(started.stdout).toContain(`galaxy: {version: 26.2.rc1, commit: ${pin}, server: local}`);
    expectNoSecrets(started);
    const allCalls = calls();
    expect(allCalls.some(([command]) => command === 'uv')).toBe(false);
    const requests = allCalls.filter(([command]) => command === 'request');
    expect(requests).toEqual([
      ['request', 'GET', '/api/version', false],
      ['request', 'GET', '/api/users/current', true],
      ['request', 'GET', `/api/users/${account.user_id}/api_key/detailed`, true],
      ['request', 'GET', '/api/histories?view=summary', true],
      ['request', 'GET', '/api/workflows?show_shared=false&show_published=false', true],
      ['request', 'GET', '/api/tools/test_tool?tool_version=2.7.1%2Bgalaxy1', true],
      ['request', 'GET', '/api/tools/shed.invalid/repos/owner/repo/check?tool_version=1.0', true],
      ['request', 'POST', '/user/logout', true],
      ['request', 'GET', '/api/users/current', true],
    ]);
    expect(allCalls.indexOf(requests.at(-1))).toBeLessThan(
      allCalls.findIndex(([name, cmd]) => name === 'git' && cmd === 'archive')
    );

    const [run] = fs.readdirSync(readers());
    const folder = path.join(readers(), run);
    const state = JSON.parse(fs.readFileSync(path.join(folder, 'state.json'), 'utf8'));
    expect(state).toMatchObject({ suppliedAccount: true, galaxy: url, commit: pageCommit, galaxyCommit: pin });
    expect(state).not.toHaveProperty('account');
    expectNoSecrets({ stdout: JSON.stringify(state), stderr: '' });
    const readerFiles = fs.readdirSync(state.reader).sort();
    expect(readerFiles).toEqual(['.browser.json', 'account.txt', 'browser', 'browser-files']);
    const loginFile = path.join(state.reader, 'account.txt');
    expect(fs.statSync(loginFile).mode & 0o777).toBe(0o600);
    expect(fs.readFileSync(loginFile, 'utf8')).toBe(`Username: ${account.username}\nPassword: ${account.password}\n`);
    const guide = path.join(state.site, 'guides/demo');
    const pageFiles = fs
      .readdirSync(guide, { withFileTypes: true, recursive: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.relative(guide, path.join(entry.parentPath, entry.name)))
      .sort();
    expect(pageFiles).toEqual(['files/demo.txt', 'images/demo.png', 'index.html']);
    const instructions = fs.readFileSync(path.join(folder, 'instructions.md'), 'utf8');
    expect(instructions).toContain(state.page);
    expect(instructions).toContain(url);
    expectNoSecrets({ stdout: instructions, stderr: '' });

    const transcript = path.join(temp, 'transcript.jsonl');
    const encoded = Buffer.from(account.session_cookie).toString('base64');
    const copiedPath = `/tmp/session-${encoded}`;
    const copiedUrl = 'https://off-page.invalid/private';
    const unknown = 'exec_unknown_' + encoded;
    const tool = 'synthetic-tool-' + encoded;
    write(
      transcript,
      [
        JSON.stringify({
          type: 'command_execution',
          command: `curl ${url}/api/${encodeURIComponent(activeKey)} ${copiedUrl} ${copiedPath}`,
          workdir: copiedPath,
        }),
        JSON.stringify({ type: 'tool_use', name: tool, input: { command: account.password } }),
        JSON.stringify({ type: unknown }),
        'not-json',
      ].join('\n')
    );
    fs.unlinkSync(privateFile);
    const audit = cli('private', 'audit', run, transcript);
    expect(audit.status).toBe(0);
    expect(JSON.parse(audit.stdout)).toEqual({
      calls: 2,
      flagged: 2,
      unreadLines: 1,
      unknownTypes: 1,
      findings: [
        { call: 1, reasons: ['outside_path', 'outside_workdir', 'nonbrowser_request', 'galaxy_api', 'outside_url'] },
        { call: 2, reasons: ['other_tool'] },
      ],
    });
    expectNoSecrets(audit);
    for (const text of [encoded, copiedPath, copiedUrl, unknown, tool, transcript, encodeURIComponent(activeKey)]) {
      expect(audit.stdout + audit.stderr).not.toContain(text);
    }
    write(transcript, JSON.stringify({ type: unknown }));
    const empty = cli('private', 'audit', run, transcript);
    expect(empty.status).toBe(1);
    expect(JSON.parse(empty.stdout)).toEqual({ calls: 0, flagged: 0, unreadLines: 0, unknownTypes: 1, findings: [] });
    expect(empty.stdout + empty.stderr).not.toContain(unknown);
    const stopped = cli('private', 'stop', run);
    expect(stopped.status).toBe(0);
    expect(fs.existsSync(state.site)).toBe(false);
  });

  it('uses ordinary status, tools and new-account provisioning without the paired flags', () => {
    const started = cli('default', 'demo');
    expect(started.stderr).toBe('');
    expect(started.status).toBe(0);
    expect(started.stdout).toContain('galaxy: {version: 26.2, commit: local-pin, server: local}');
    expect(calls().filter(([command]) => command === 'uv')).toEqual([
      ['uv', 'run', '-q', 'scripts/galaxy/server.py', 'status'],
      ['uv', 'run', '-q', 'scripts/galaxy/server.py', 'new-account', 'reader'],
    ]);
    expect(calls().filter(([name]) => name === 'request')).toEqual([]);
    const [run] = fs.readdirSync(readers());
    const transcript = path.join(temp, 'default-transcript.jsonl');
    write(
      transcript,
      JSON.stringify({
        type: 'command_execution',
        command: `curl http://localhost:8262/api/test ${account.password}`,
      })
    );
    const audit = cli('default', 'audit', run, transcript);
    expect(audit.status).toBe(0);
    expect(audit.stdout).toContain("a request without the browser; Galaxy's API");
    expect(audit.stdout).toContain('curl http://localhost:8262/api/test <password>');
    expect(audit.stdout).not.toContain(account.password);
  });

  it.each([
    ['wrong-galaxy', 'Could not verify Galaxy 26.2.rc1', false],
    ['redirect', 'Could not verify that the coordinator session belongs', false],
    ['wrong-user', 'Could not verify that the coordinator session belongs', false],
    ['admin', 'Could not verify that the coordinator session belongs', false],
    ['active-key', 'has no active API key', true],
    ['key-status-redirect', 'has no active API key', true],
    ['history', 'Could not verify a fresh reader account', true],
    ['workflow', 'Could not verify a fresh reader account', true],
    ['wrong-tool', 'test_tool 2.7.1+galaxy1', true],
    ['wrong-version', 'test_tool 2.7.1+galaxy1', true],
    ['logout-error', 'Could not verify that the coordinator session ended', true],
    ['logout-redirect', 'Could not verify that the coordinator session ended', true],
    ['logout-bad-response', 'Could not verify that the coordinator session ended', true],
    ['replay-invalid', 'Could not verify that the coordinator session ended', true],
    ['replay-redirect', 'Could not verify that the coordinator session ended', true],
    ['replay-error', 'Could not verify that the coordinator session ended', true],
    ['cookie-still-active', 'Could not verify that the coordinator session ended', true],
  ])('fails closed before creating a run for %s', (scenario, message, logsOut) => {
    const result = selected(scenario);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
    expectNoSecrets(result);
    expect(fs.existsSync(readers())).toBe(false);
    const actual = calls();
    expect(actual.some(([name]) => name === 'active-key-body-read')).toBe(false);
    expect(actual.some(([name, arg]) => name === 'uv' || (name === 'git' && arg === 'archive'))).toBe(false);
    expect(actual.filter(([name, method]) => name === 'request' && method === 'POST')).toEqual(
      logsOut ? [['request', 'POST', '/user/logout', true]] : []
    );
    expect(
      actual.some(
        ([name, method, endpoint]) =>
          name === 'request' && endpoint.includes('/api_key') && (method !== 'GET' || !endpoint.endsWith('/detailed'))
      )
    ).toBe(false);
  });

  it('refuses to write login artifacts into the checkout through a runtime symlink', () => {
    fs.symlinkSync(checkout, readers(), 'dir');
    const result = selected('private');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('runtime outside the checkout');
    expectNoSecrets(result);
    expect(calls().some(([name, arg]) => name === 'git' && arg === 'archive')).toBe(false);
  });

  it('rejects an incomplete pair, short pin, unsafe file permissions and nonliteral address', () => {
    for (const result of [
      cli('private', 'demo', '--account', privateFile),
      cli('private', 'demo', '--galaxy-commit', pin),
      cli('private', 'demo', '--account', privateFile, '--galaxy-commit', pin, '--content', checkout),
      selected('private', 'e5e65ce'),
      selected('private', 'e'.repeat(40)),
    ]) {
      expect(result.status).toBe(1);
      expectNoSecrets(result);
    }
    fs.chmodSync(privateFile, 0o644);
    expect(selected('private').stderr).toContain('chmod 600');
    fs.chmodSync(privateFile, 0o600);
    write(privateFile, JSON.stringify({ ...account, api_key: activeKey }));
    expect(selected('private').stderr).toContain('Omit api_key');
    write(privateFile, JSON.stringify({ ...account, session_cookie: account.session_cookie + '; other=bad' }));
    expect(selected('private').stderr).toContain('session_cookie');
    write(privateFile, JSON.stringify({ ...account, url: 'http://127.1:18263' }));
    expect(selected('private').stderr).toContain('literal 127.0.0.1');
    expect(calls().filter(([name]) => name === 'request')).toEqual([]);
    expect(fs.existsSync(readers())).toBe(false);
  });
});
