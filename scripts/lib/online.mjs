/** Compares what a guide depends on with what is out there now. `get(url)` returns `{ ok, status, json }`. */
import { atLeast } from '../../src/lib/versions.mjs';
import { setTimeout as wait } from 'node:timers/promises';

/** ENA can refuse simultaneous FASTQ downloads. Check one link at a time per host, keeping other hosts independent. */
export async function checkLinks(links, get, pause = wait) {
  const urls = new Set(links.map((url) => url.split('#')[0]));
  const groups = Map.groupBy(urls, (url) => new URL(url).host);
  const answers = await Promise.all(
    Array.from(groups.values(), async (group) => {
      const results = [];
      for (const url of group) {
        // Finish a one-byte read so the next mate can reuse the connection.
        const options = { json: false };
        if (url.endsWith('.fastq.gz')) options.headers = { Range: 'bytes=0-0' };
        let result = await get(url, options);
        for (const delay of [1000, 3000, 7000]) {
          if (result.status !== 'ECONNREFUSED') break;
          await pause(delay);
          result = await get(url, options);
        }
        results.push({ url, ...result });
      }
      return results;
    })
  );
  return answers.flat();
}

/**
 * The tools that a Galaxy doesn't have in exactly the version given. The question names the version, because a server
 * can have several and then answers with the newest. Without that version Galaxy answers with a near one.
 */
export async function missingTools(base, tools, get) {
  const answers = await Promise.all(
    tools.map(async ({ id, name, version }) => {
      const found = await get(`${base}/api/tools/${id}?${new URLSearchParams({ tool_version: version })}`);
      if (!found.ok) return `${name} ${version} isn't installed`;
      return found.json.version === String(version) ? null : `${name} is ${found.json.version}, not ${version}`;
    })
  );
  return answers.filter(Boolean);
}

/** Problems break the guide for a reader. News needs an edit to depends.yml. */
export async function checkServer(server, { galaxy, tools }, get) {
  const problems = [];
  const news = [];
  const base = server.url.replace(/\/$/, '');
  const claimed = server.status === 'expected';
  // A server may have its own version of a tool
  const wanted = tools.map((tool) => ({ ...tool, ...server.tools?.find(({ id }) => id === tool.id) }));
  const answer = await get(`${base}/api/version`);
  if (!answer.ok) return { problems: claimed ? [`${server.name} doesn't answer (${answer.status})`] : [], news };
  const { version_major: major, version_minor: minor } = answer.json;
  const version = [major, minor].filter(Boolean).join('.');
  if (version !== server.galaxy_version) news.push(`${server.name} now runs ${version}, not ${server.galaxy_version}`);
  if (!atLeast(version, galaxy.minimum)) {
    if (claimed) problems.push(`${server.name} runs ${version}, but the guide needs ${galaxy.minimum}`);
    return { problems, news };
  }
  const missing = await missingTools(base, wanted, get);
  if (claimed) problems.push(...missing.map((message) => `${server.name}: ${message}`));
  else if (!missing.length) news.push(`${server.name} now has the version and tools the guide needs. Try it there`);
  return { problems, news };
}

export async function checkUpstream(item, get) {
  const [, repo, kind, number] = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/(pull|issues)\/(\d+)$/.exec(item.url) ?? [];
  if (!repo) return [];
  const answer = await get(`https://api.github.com/repos/${repo}/${kind === 'pull' ? 'pulls' : 'issues'}/${number}`);
  if (!answer.ok) return [`${item.url} returned ${answer.status}`];
  const now = answer.json.merged_at ? 'merged' : answer.json.state;
  // GitHub can't tell that a fix is released, so "released" agrees with merged
  if (item.status === now || (item.status === 'released' && ['merged', 'closed'].includes(now))) return [];
  return [`"${item.title}" is now ${now}, not ${item.status}`];
}
