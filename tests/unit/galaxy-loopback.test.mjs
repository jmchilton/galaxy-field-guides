import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const transport = new URL('../../scripts/lib/galaxy-loopback.mjs', import.meta.url).href;
const cookie = 'fabricated-cookie-debug-canary';
const key = 'fabricated+key';
const csrf = 'fabricated-csrf-debug-canary';
const encodedKey = encodeURIComponent(key);
const blocked = 'Disable Node network debugging for private Galaxy requests and restart the launcher.';
const configBlocked = 'Private Galaxy requests require Node startup without a config file.';
const nodeHelp = spawnSync(process.execPath, ['--help'], { encoding: 'utf8' }).stdout;

function node(code, { args = [], cwd, env } = {}) {
  return spawnSync(process.execPath, [...args, '--input-type=module', '-e', code], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NODE_DEBUG: '', NODE_DEBUG_NATIVE: '', NODE_OPTIONS: '', ...env },
    timeout: 5_000,
  });
}

function attempt(scheme, options) {
  return node(
    `
      import http from 'node:http';
      import https from 'node:https';
      import { loopbackJson } from ${JSON.stringify(transport)};
      const unexpected = () => {
        console.error('request construction reached');
        throw new Error('test sentinel');
      };
      http.request = unexpected;
      https.request = unexpected;
      // Node already activated these loggers at startup. Clearing the variable must not bypass the guard.
      delete process.env.NODE_DEBUG;
      try {
        await loopbackJson('${scheme}//127.0.0.1:1/user/logout', {
          method: 'POST',
          headers: { Cookie: 'galaxysession=${cookie}', 'x-api-key': '${key}' },
          body: 'session_csrf_token=${csrf}',
        });
      } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
      }
    `,
    options
  );
}

function expectBlocked(result, message) {
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toContain(message);
  expect(result.stderr).not.toContain('request construction reached');
  for (const canary of [cookie, key, csrf]) expect(result.stderr).not.toContain(canary);
}

describe('private loopback transport under Node debugging', () => {
  it.each([
    ['HTTP socket debug', 'http:', { NODE_DEBUG: 'nEt' }],
    ['HTTPS debug', 'https:', { NODE_DEBUG: 'HTTPS' }],
    ['wildcard HTTP debug', 'https:', { NODE_DEBUG: 'unrelated,http*' }],
    ['TLS debug', 'https:', { NODE_DEBUG: 'tls' }],
    ['native network debug', 'https:', { NODE_DEBUG_NATIVE: 'NET' }],
    ['TLS tracing', 'https:', { NODE_OPTIONS: '--trace-tls' }],
    ['TLS key logging', 'https:', { NODE_OPTIONS: '--tls-keylog=unused-keys.log' }],
  ])('refuses %s before constructing a request or logging credentials', (_, scheme, env) => {
    expectBlocked(attempt(scheme, { env }), blocked);
  });

  it.each(
    [
      ['--experimental-config-file', '--experimental-config-file=node.config.json', { 'trace-tls': true }],
      ['--experimental-default-config-file', '--experimental-default-config-file', { 'tls-keylog': 'unused-keys.log' }],
      ['--config-file', '--config-file=node.config.json', { 'tls-keylog': 'unused-keys.log' }],
      ['--experimental-config-file', '--experimental_config_file=node.config.json', { 'trace-tls': true }],
    ].filter(
      ([flag]) => nodeHelp.includes(`${flag},`) || nodeHelp.includes(`${flag}=...`) || nodeHelp.includes(`${flag} `)
    )
  )('refuses Node startup config passed as %s (%s)', (_, arg, configuration) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'gfg-loopback-config-'));
    try {
      fs.writeFileSync(path.join(cwd, 'node.config.json'), JSON.stringify({ nodeOptions: configuration }));
      expectBlocked(attempt('https:', { args: [arg], cwd }), configBlocked);
      expect(fs.existsSync(path.join(cwd, 'unused-keys.log'))).toBe(false);
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('drops malformed response text and parser cause from the reported error', () => {
    const result = node(`
      import http from 'node:http';
      import { EventEmitter } from 'node:events';
      import { Readable } from 'node:stream';
      import { loopbackJson } from ${JSON.stringify(transport)};
      http.request = (_address, _options, onResponse) => {
        const request = new EventEmitter();
        request.setHeader = () => {};
        request.end = () => {
          const response = Readable.from([${JSON.stringify(encodedKey)}]);
          response.statusCode = 200;
          onResponse(response);
        };
        return request;
      };
      try {
        await loopbackJson('http://127.0.0.1:1/api/histories', { headers: { 'x-api-key': ${JSON.stringify(key)} } });
      } catch (error) {
        console.log(JSON.stringify({ message: error.message, hasCause: Object.hasOwn(error, 'cause') }));
      }
    `);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(JSON.parse(result.stdout)).toEqual({
      message: 'Private Galaxy returned an unreadable response.',
      hasCause: false,
    });
    expect(result.stdout).not.toContain(encodedKey);
    expect(result.stdout).not.toContain(key);
  });
});
