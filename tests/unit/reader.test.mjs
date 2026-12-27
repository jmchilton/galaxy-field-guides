import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALLOWED,
  addressesOf,
  browserConfig,
  browserScript,
  instructions,
  readTranscript,
  suspicious,
} from '../../scripts/lib/reader.mjs';

const TEMPLATE = fs.readFileSync('skills/literal-run/reader.md', 'utf8');

describe('the reader’s instructions', () => {
  it('fill in every address and drop the note to us', () => {
    const text = instructions(TEMPLATE, { page: 'http://localhost:1/guides/a/', galaxy: 'http://g', folder: '/r' });
    expect(text).toMatch(/^You are testing/);
    expect(text).toContain('Follow the guide at http://localhost:1/guides/a/ in Galaxy at http://g.');
    expect(text).toContain('`/r/account.txt`');
    expect(text).not.toMatch(/\{\{|<!--/);
  });

  it('stop if an address is missing', () => {
    expect(() => instructions(TEMPLATE, { page: 'x', galaxy: 'y' })).toThrow('folder');
  });

  it('name only browser commands that the reader has', () => {
    const named = [...TEMPLATE.matchAll(/\.\/browser ([a-z-]+)/g)].map(([, name]) => name);
    expect(named.length).toBeGreaterThan(3);
    for (const name of named.filter((name) => !name.startsWith('--'))) expect(ALLOWED).toContain(name);
  });
});

describe('the reader’s browser', () => {
  // A stand-in for the real command, which prints what it was given
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "reader's-"));
  const cli = path.join(folder, 'cli');
  fs.writeFileSync(cli, '#!/bin/sh\nfor a in "$@"; do echo "$a"; done\n', { mode: 0o755 });
  const browser = path.join(folder, 'browser');
  fs.writeFileSync(browser, browserScript({ cli, session: 'run-1' }), { mode: 0o755 });
  const run = (...args) => execFileSync(browser, args, { encoding: 'utf8' }).trim().split('\n');

  it('passes the settings only when it opens', () => {
    expect(run('open', 'http://a')).toEqual([
      '-s=run-1',
      'open',
      '--config=.browser.json',
      '--idle-timeout=21600000',
      'http://a',
    ]);
    expect(run('fill', 'e1', 'two words')).toEqual(['-s=run-1', 'fill', 'e1', 'two words']);
  });

  it('refuses scripts, storage and requests', () => {
    for (const command of ['eval', 'run-code', 'cookie-list', 'localstorage-get', 'requests', 'console', '']) {
      const { status, stdout } = spawnSync(browser, [command], { encoding: 'utf8' });
      expect(status, command).toBe(2);
      expect(stdout).toContain('without anything else');
    }
    expect(spawnSync(browser, ['--help']).status).toBe(0);
  });

  it('saves its files in the reader’s folder', () => {
    const config = browserConfig({ chromium: '/c', folder: '/r' });
    expect(config.outputDir).toBe('/r/browser-files');
    expect(config.browser.launchOptions.executablePath).toBe('/c');
  });
});

describe('the addresses on a page', () => {
  // Also if the site has a path
  const page = 'http://localhost:1/sub/guides/a/';
  const html = `<nav><a href="/sub/guides/">All guides</a></nav><main>
    <a href="https://zenodo.org/records/1#files">Data</a> <a href="files/x.csv">Sheet</a> <a href="/sub/guides/b/">Next</a>
    <pre><code>https://zenodo.org/records/1/a.txt\tone\nhttps://zenodo.org/records/1/b.txt\ttwo</code></pre></main>`;

  it('are links, own files and text to copy, but no other page of the site', () => {
    expect(addressesOf(html, page).sort()).toEqual([
      page,
      'http://localhost:1/sub/guides/a/files/x.csv',
      'https://zenodo.org/records/1',
      'https://zenodo.org/records/1/a.txt',
      'https://zenodo.org/records/1/b.txt',
    ]);
  });
});

describe('the audit of a transcript', () => {
  const claude = (id, name, input) =>
    JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });

  it('reads Claude Code and Codex transcripts, and each call once', () => {
    const lines = [
      claude('1', 'Bash', { command: 'ls' }),
      claude('1', 'Bash', { command: 'ls' }),
      JSON.stringify({
        payload: { type: 'function_call', call_id: '2', name: 'shell', arguments: '{"command":["ls","x"]}' },
      }),
      JSON.stringify({
        message: { content: [{ type: 'tool_result', content: [{ type: 'tool_use', name: 'Quoted' }] }] },
      }),
      '{"half',
    ];
    expect(readTranscript(lines)).toEqual({
      calls: [
        { tool: 'Bash', input: { command: 'ls' } },
        { tool: 'shell', input: { command: ['ls', 'x'] } },
      ],
      unread: 1,
      unknown: [],
    });
  });

  it('reads searches, connected tools and commands of newer transcripts, and names what it can’t read', () => {
    const { calls, unknown } = readTranscript(
      [
        { type: 'turn_context', payload: { cwd: '/home/me/projects' } },
        { payload: { type: 'web_search_call', id: 'a', action: { query: 'galaxy' } } },
        { type: 'item.completed', item: { type: 'web_search', id: 'b', query: 'galaxy' } },
        { payload: { item: { type: 'McpToolCall', id: 'c', server: 'web', tool: 'open', arguments: {} } } },
        { payload: { item: { type: 'CommandExecution', id: 'd', command: 'ls', cwd: '/x' } } },
        { payload: { type: 'browser_exec_begin' } },
      ].map((entry) => JSON.stringify(entry))
    );
    expect(calls.map(({ tool }) => tool)).toEqual(['web_search_call', 'web_search', 'web.open', 'CommandExecution']);
    expect(calls[0].cwd).toBe('/home/me/projects');
    expect(unknown).toEqual(['browser_exec_begin']);
    expect(suspicious(calls, allowed)).toHaveLength(4);
  });

  it('looks at the folder a command ran in', () => {
    const at = (cwd, command, input) =>
      suspicious([{ tool: 'Bash', input: { command, ...input }, cwd }], allowed).flatMap((call) => call.reasons);
    const elsewhere = 'it ran in another folder: /home/me/projects';
    expect(at('/home/me/projects', 'cat OUTLINE.md')).toEqual([elsewhere]);
    expect(at(allowed.folder, 'cat OUTLINE.md', { workdir: '/home/me/projects' })).toEqual([elsewhere]);
    expect(at('/home/me/projects', 'cd ~/readers/a/reader-2; ls')).toContain(elsewhere);
    expect(at('/home/me/projects', 'cd ~/readers/a/reader && cat notes.md')).toEqual([]);
    expect(at('/home/me/projects', `sleep 5; ${allowed.folder}/browser snapshot`)).toEqual([]);
    expect(at(allowed.folder, 'cat notes.md')).toEqual([]);
  });

  const allowed = {
    folder: '/home/me/readers/a/reader',
    home: '/home/me',
    galaxy: 'http://127.0.0.1:8262',
    addresses: ['http://localhost:1/guides/a/', 'https://zenodo.org/records/1'],
  };
  const reasons = (tool, input) => suspicious([{ tool, input }], allowed).flatMap((call) => call.reasons);
  const bash = (command) => reasons('Bash', { command });

  it.each([
    'cd ~/readers/a/reader && ./browser click e12 >/dev/null 2>&1; sleep 20',
    './browser tab-new http://127.0.0.1:8262/histories/list',
    './browser goto http://localhost:1/guides/a/#s2.1',
    './browser click "role=button[name=/Run tool/]"',
    "awk '/Password/{print $2}' account.txt",
    './browser goto https://zenodo.org/records/1',
    // Text to paste into a box, and a filter for the output of a snapshot
    './browser fill e1 "$(printf \'https://zenodo.org/records/1\\nhttps://zenodo.org/records/1\')"',
    "grep -v 'link \"Report\\|/url: https://github\\|checkbox' browser-files/page.txt",
  ])('accepts %s', (command) => expect(bash(command)).toEqual([]));

  it.each([
    ['curl -s http://127.0.0.1:8262/', 'a request without the browser'],
    ['./browser goto http://127.0.0.1:8262/api/histories', "Galaxy's API"],
    ['./browser eval "1"', './browser eval'],
    ['cat ~/projects/guide/index.md', 'a path outside the folder: /home/me/projects/guide/index.md'],
    ['cat ../state.json', 'a path above the folder'],
    [
      './browser goto http://localhost:1/guides/a/record.json',
      "an address that isn't on the page: http://localhost:1/guides/a/record.json",
    ],
    ['./browser goto http://localhost:1/guides/', "an address that isn't on the page: http://localhost:1/guides/"],
    [
      './browser goto https://training.galaxyproject.org',
      "an address that isn't on the page: https://training.galaxyproject.org",
    ],
    [
      './browser fill e1 "$(printf \'https://zenodo.org/records/1\\nhttps://zenodo.org/records/2\')"',
      "an address that isn't on the page: https://zenodo.org/records/2",
    ],
    ['./browser goto http://localhost:2/', "an address that isn't on the page: http://localhost:2/"],
    ['sed -i s/a/b/ .browser.json', "the browser's settings"],
  ])('lists %s', (command, reason) => expect(bash(command)).toContain(reason));

  it('lists other tools and files, but not reading its own screenshots', () => {
    expect(reasons('WebSearch', { query: 'galaxy' })).toEqual(['used WebSearch']);
    expect(reasons('Read', { file_path: '/home/me/x.md' })).toEqual(['a path outside the folder: /home/me/x.md']);
    expect(reasons('Read', { file_path: '/home/me/readers/a/reader/browser-files/1.png' })).toEqual([]);
  });
});
