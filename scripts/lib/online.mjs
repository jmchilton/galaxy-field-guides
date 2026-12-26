/** Compares what a guide depends on with what is out there now. `get(url)` returns `{ ok, status, json }`. */
import { atLeast } from '../../src/lib/versions.mjs';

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
  const missing = [];
  await Promise.all(
    wanted.map(async (tool) => {
      const found = await get(`${base}/api/tools/${tool.id}`);
      // Galaxy answers with another version when the one asked for isn't installed
      if (!found.ok) missing.push(`${tool.name} ${tool.version} isn't installed`);
      else if (found.json.version !== tool.version) {
        missing.push(`${tool.name} is ${found.json.version}, not ${tool.version}`);
      }
    })
  );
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
