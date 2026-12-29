/** Coordinator-only preflight for a caller-supplied literal reader account. */
import fs from 'node:fs';
import path from 'node:path';
import { atLeast } from '../../src/lib/versions.mjs';
import { loopbackJson, loopbackNoContent, requireQuietLoopback, trustedLoopbackUrl } from './galaxy-loopback.mjs';

// The session and key-status contracts below were checked on this Galaxy source revision.
const GALAXY_COMMIT = 'fe84c387a65aa249dfb8adf522ada0bf52cb0323';
const GALAXY_VERSION = '26.2.rc1';
const identity = (stat) => [stat.dev, stat.ino, stat.ctimeNs].join(':');
const oneLine = (value) => typeof value === 'string' && value.trim() && !/[\r\n\x00]/.test(value);
const encodedId = (value) =>
  typeof value === 'string' && value.length > 0 && value.length % 16 === 0 && !/[^a-f0-9]/.test(value);

function readReaderAccount(file) {
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
    const stat = fs.fstatSync(fd, { bigint: true });
    if (!stat.isFile() || stat.uid !== BigInt(process.getuid()) || stat.mode & 0o077n) {
      throw new Error('unsafe account file');
    }
    const account = JSON.parse(fs.readFileSync(fd, 'utf8'));
    if (identity(stat) !== identity(fs.fstatSync(fd, { bigint: true }))) throw new Error('account file changed');
    return account;
  } catch {
    throw new Error('Use a private reader account JSON file you own (chmod 600).');
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

export function requireOutsideCheckout(candidate, root, label) {
  const relative = path.relative(fs.realpathSync(root), fs.realpathSync(candidate));
  if (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`)) {
    throw new Error(`Keep the ${label} outside the checkout.`);
  }
}

function anonymousCurrentUser(user) {
  return (
    user &&
    Object.keys(user).length === 3 &&
    Number.isFinite(user.total_disk_usage) &&
    typeof user.nice_total_disk_usage === 'string' &&
    (user.quota_percent === null || Number.isFinite(user.quota_percent))
  );
}

async function endCoordinatorSession(url, headers, csrf) {
  // Use a fresh deadline even if an earlier preflight request timed out.
  const signal = AbortSignal.timeout(15_000);
  const body = new URLSearchParams({ session_csrf_token: csrf }).toString();
  try {
    const logout = await loopbackJson(`${url}/user/logout`, {
      method: 'POST',
      signal,
      status: 200,
      body,
      headers: {
        ...headers,
        'content-type': 'application/x-www-form-urlencoded',
        'content-length': Buffer.byteLength(body),
      },
    });
    if (logout?.message !== 'Success.') throw new Error('logout not confirmed');
    // Replay only the original cookie. A replacement Set-Cookie from logout proves nothing about it.
    const replay = await loopbackJson(`${url}/api/users/current`, { headers, signal, status: 200 });
    if (!anonymousCurrentUser(replay)) throw new Error('original session was not shown to be anonymous');
  } catch {
    throw new Error('Could not verify that the coordinator session ended. Reader setup stopped.');
  }
}

async function checkReader(get, noContent, userId, tools) {
  try {
    // The plain /api_key GET creates a key when none exists. The detailed variant is read-only.
    await noContent(`users/${userId}/api_key/detailed`);
  } catch {
    throw new Error('Could not confirm the fresh reader has no active API key. Reader setup stopped.');
  }
  try {
    const [histories, workflows] = await Promise.all([
      get('histories?view=summary'),
      get('workflows?show_shared=false&show_published=false'),
    ]);
    const freshHistory =
      Array.isArray(histories) &&
      (histories.length === 0 ||
        (histories.length === 1 && histories[0]?.name === 'Unnamed history' && histories[0].count === 0));
    if (!freshHistory || !Array.isArray(workflows) || workflows.length) throw new Error('reader has prior work');
  } catch {
    throw new Error('Could not verify a fresh reader account with no workflows and at most one empty default history.');
  }

  const missing = await Promise.all(
    tools.map(async ({ id, version: wanted }) => {
      const toolPath = id.split('/').map(encodeURIComponent).join('/');
      const toolVersion = String(wanted);
      try {
        const tool = await get(`tools/${toolPath}?${new URLSearchParams({ tool_version: toolVersion })}`);
        // Galaxy appends the version to installed Tool Shed IDs, while depends.yml lists the base ID.
        const exactId = tool?.id === id || (id.includes('/repos/') && tool?.id === `${id}/${toolVersion}`);
        if (exactId && tool?.version === toolVersion) return null;
      } catch {
        // The response may contain private details. Only report the guide's requested pin.
      }
      return `${id} ${toolVersion}`;
    })
  );
  const unavailable = missing.filter(Boolean);
  if (unavailable.length)
    throw new Error(`Private Galaxy lacks the exact tools required by the guide: ${unavailable.join(', ')}`);
}

export async function preflightReaderAccount(file, commit, depends, root) {
  if (commit?.toLowerCase() !== GALAXY_COMMIT) {
    throw new Error(`Supply the verified Galaxy commit ${GALAXY_COMMIT} in --galaxy-commit for session preflight.`);
  }
  requireQuietLoopback();
  let accountFile;
  try {
    accountFile = fs.realpathSync(file);
  } catch {
    throw new Error('Could not locate the private reader account file.');
  }
  requireOutsideCheckout(accountFile, root, 'private reader account file');
  const account = readReaderAccount(accountFile);
  if (
    !oneLine(account?.username) ||
    !oneLine(account?.password) ||
    typeof account?.url !== 'string' ||
    !encodedId(account.session_cookie) ||
    account.session_cookie.length !== 80 ||
    !encodedId(account.session_csrf_token) ||
    (account.user_id !== undefined && !encodedId(account.user_id)) ||
    Object.hasOwn(account, 'api_key')
  ) {
    throw new Error(
      'The private reader file needs url, username, password, session_cookie and session_csrf_token. Omit api_key.'
    );
  }
  const endpoint = trustedLoopbackUrl(account.url);
  if (!endpoint)
    throw new Error(
      'Use a trusted Galaxy URL with literal 127.0.0.1 or [::1], without credentials, query or fragment.'
    );
  const url = endpoint.href.replace(/\/+$/, '');
  const signal = AbortSignal.timeout(15_000);
  try {
    const { version_major: major, version_minor: minor } = await loopbackJson(`${url}/api/version`, {
      signal,
      status: 200,
    });
    if (major !== '26.2' || minor !== 'rc1') throw new Error('wrong Galaxy version');
  } catch {
    throw new Error(`Could not verify Galaxy ${GALAXY_VERSION} at the private loopback URL.`);
  }
  if (!atLeast(GALAXY_VERSION, depends.galaxy.minimum))
    throw new Error('The private Galaxy does not meet this guide’s minimum version.');

  const headers = { cookie: `galaxysession=${account.session_cookie}` };
  const get = (route) => loopbackJson(`${url}/api/${route}`, { signal, headers, status: 200 });
  let user;
  try {
    user = await get('users/current');
    if (
      !encodedId(user?.id) ||
      user.is_admin !== false ||
      user.username !== account.username ||
      (account.user_id !== undefined && account.user_id !== user.id)
    ) {
      throw new Error('wrong reader identity');
    }
  } catch {
    throw new Error('Could not verify that the coordinator session belongs to the supplied non-admin reader.');
  }
  try {
    const noContent = (route) => loopbackNoContent(`${url}/api/${route}`, { signal, headers });
    await checkReader(get, noContent, user.id, depends.tools);
  } finally {
    // Only end a session after confirming it belongs to the requested ordinary reader.
    await endCoordinatorSession(url, headers, account.session_csrf_token);
  }
  return {
    login: { username: account.username, password: account.password },
    galaxy: { url, version: GALAXY_VERSION, commit: GALAXY_COMMIT },
  };
}
