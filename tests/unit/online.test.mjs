import { describe, expect, test } from 'vitest';
import { checkLinks, checkServer, checkUpstream } from '../../scripts/lib/online.mjs';

test('downloads on the same host run in sequence and fragments share a request', async () => {
  const seen = [];
  const get = async (url, options) => {
    expect(options.json).toBe(false);
    expect(options.headers?.Range).toBe(url === a ? 'bytes=0-0' : undefined);
    seen.push(url);
    await Promise.resolve();
    seen.push('done');
    return { ok: true, status: 200 };
  };
  const a = 'https://example.org/a.fastq.gz';
  const b = 'https://example.org/b';
  await checkLinks([a, a + '#top', b], get);
  expect(seen).toEqual([a, 'done', b, 'done']);
});

test('retry refused connections three times at most and keep HTTP failures visible', async () => {
  const urls = ['a', 'b', 'c'].map((name) => 'https://example.org/' + name);
  const refused = 'ECONNREFUSED';
  const statuses = [refused, 200, refused, refused, refused, refused, 404];
  const get = async () => ({ status: statuses.shift() });
  const answers = await checkLinks(urls, get, async () => {});
  expect(answers.map((answer) => answer.status)).toEqual([200, refused, 404]);
  expect(statuses).toEqual([]);
});

const depends = { galaxy: { minimum: '26.2' }, tools: [{ id: 'sort1', name: 'Sort', version: '1.2.0' }] };
const server = { name: 'example', url: 'https://example.org/', status: 'expected', galaxy_version: '26.2.1' };
const answers = (table) => async (url) =>
  url in table ? { ok: true, status: 200, json: table[url] } : { ok: false, status: 404 };
const VERSION = { version_major: '26.2', version_minor: '1' };

describe('servers', () => {
  test('nothing to say when all is well', async () => {
    const get = answers({
      'https://example.org/api/version': VERSION,
      'https://example.org/api/tools/sort1?tool_version=1.2.0': { version: '1.2.0' },
    });
    expect(await checkServer(server, depends, get)).toEqual({ problems: [], news: [] });
  });

  test('another tool version is a problem, because Galaxy swaps versions without saying so', async () => {
    const get = answers({
      'https://example.org/api/version': VERSION,
      'https://example.org/api/tools/sort1?tool_version=1.2.0': { version: '1.3.0' },
    });
    expect((await checkServer(server, depends, get)).problems).toEqual(['example: Sort is 1.3.0, not 1.2.0']);
  });

  test('a server may have its own version of a tool', async () => {
    const get = answers({
      'https://example.org/api/version': VERSION,
      'https://example.org/api/tools/sort1?tool_version=1.1.0': { version: '1.1.0' },
    });
    const own = { ...server, tools: [{ id: 'sort1', version: '1.1.0' }] };
    expect((await checkServer(own, depends, get)).problems).toEqual([]);
  });

  test('an old Galaxy is a problem only where we said the guide works', async () => {
    const get = answers({ 'https://example.org/api/version': { version_major: '26.1', version_minor: '3' } });
    expect((await checkServer(server, depends, get)).problems[0]).toContain('the guide needs 26.2');
    expect((await checkServer({ ...server, status: 'unavailable' }, depends, get)).problems).toEqual([]);
  });

  test('a minimum can be a point release', async () => {
    const get = answers({
      'https://example.org/api/version': VERSION,
      'https://example.org/api/tools/sort1?tool_version=1.2.0': { version: '1.2.0' },
    });
    const needs = (minimum) => checkServer(server, { ...depends, galaxy: { minimum } }, get);
    expect((await needs('26.2.1')).problems).toEqual([]);
    expect((await needs('26.2.2')).problems[0]).toContain('the guide needs 26.2.2');
  });

  test('says when an unavailable server catches up', async () => {
    const get = answers({
      'https://example.org/api/version': VERSION,
      'https://example.org/api/tools/sort1?tool_version=1.2.0': { version: '1.2.0' },
    });
    expect((await checkServer({ ...server, status: 'unavailable' }, depends, get)).news.join()).toContain(
      'Try it there'
    );
  });
});

test('a merged pull request is news, and a released one is not', async () => {
  const get = answers({ 'https://api.github.com/repos/a/b/pulls/1': { state: 'closed', merged_at: '2026-12-01' } });
  const item = { url: 'https://github.com/a/b/pull/1', title: 'Fix', status: 'open' };
  expect(await checkUpstream(item, get)).toEqual(['"Fix" is now merged, not open']);
  expect(await checkUpstream({ ...item, status: 'released' }, get)).toEqual([]);
});
