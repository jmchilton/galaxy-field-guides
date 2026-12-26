/** Reads public GitHub files at a fixed commit. Sends no account details. */
async function get(url, accept) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'galaxy-field-guides', ...(accept && { Accept: accept }) },
  });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response;
}

export const latestCommit = async (repo, ref = 'HEAD') =>
  (await get(`https://api.github.com/repos/${repo}/commits/${ref}`, 'application/vnd.github.sha')).text();

export const rawFile = async (repo, commit, file) =>
  (await get(`https://raw.githubusercontent.com/${repo}/${commit}/${file}`)).text();

export const rawBytes = async (repo, commit, file) =>
  Buffer.from(await (await get(`https://raw.githubusercontent.com/${repo}/${commit}/${file}`)).arrayBuffer());
