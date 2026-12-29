import http from 'node:http';
import https from 'node:https';
import { json as readResponseJson } from 'node:stream/consumers';
import { debuglog } from 'node:util';

const networkDebug = ['net', 'socket', 'http', 'https', 'http2', 'tls'].map((name) => debuglog(name));
const tlsDebugFlag = /^--(?:trace[-_]tls|tls[-_]keylog)(?:=|$)/;
const tlsDebugOption = /(?:^|[\s"'])--(?:trace[-_]tls|tls[-_]keylog)(?=[=\s"']|$)/;

const startupConfigFlag = /^--(?:experimental[-_](?:default[-_])?)?config[-_]file(?:=|$)/;

export function requireQuietLoopback() {
  // Node can enable TLS diagnostics from a config file without listing those flags in execArgv.
  if (process.execArgv.some((arg) => startupConfigFlag.test(arg))) {
    throw new Error(
      'Private Galaxy requests require Node startup without a config file. Remove the config-file option and restart the launcher.'
    );
  }
  // Node snapshots NODE_DEBUG at startup. Checking debuglog handles wildcard selectors and later env changes.
  if (
    networkDebug.some((logger) => logger.enabled) ||
    process.env.NODE_DEBUG_NATIVE?.trim() ||
    process.execArgv.some((arg) => tlsDebugFlag.test(arg)) ||
    tlsDebugOption.test(process.env.NODE_OPTIONS ?? '')
  ) {
    throw new Error(
      'Disable Node network debugging for private Galaxy requests and restart the launcher. Check NODE_DEBUG, NODE_DEBUG_NATIVE and TLS trace or keylog flags.'
    );
  }
}

/** Require the literal address before URL parsing can normalize another spelling to loopback. */
export function trustedLoopbackUrl(address) {
  const url = URL.parse(address);
  const loopback = /^https?:\/\/(?:127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/.test(address);
  if (
    !url ||
    !loopback ||
    !['127.0.0.1', '[::1]'].includes(url.hostname) ||
    /[\\\s?#]/.test(address) ||
    url.username ||
    url.password
  ) {
    return null;
  }
  return url;
}

/** The supplied-account path uses its own direct transport, including when Node enables environment proxies. */
async function loopbackRequest(
  address,
  { method = 'GET', headers, body, signal = AbortSignal.timeout(60_000), status },
  read
) {
  requireQuietLoopback();
  const transport = address.startsWith('https:') ? https : http;
  const agent = new transport.Agent({ proxyEnv: {} });
  return new Promise((resolve, reject) => {
    const request = transport.request(address, { method, agent, signal }, (response) => {
      if (
        response.statusCode < 200 ||
        response.statusCode >= 300 ||
        (status !== undefined && response.statusCode !== status)
      ) {
        response.destroy();
        reject(new Error(`Galaxy returned HTTP ${response.statusCode}`));
      } else {
        read(response).then(resolve, () => {
          // JSON parsing errors can quote the response, including an encoded credential.
          reject(new Error('Private Galaxy returned an unreadable response.'));
        });
      }
    });
    request.once('error', reject);
    try {
      // Node may log connection options during ClientRequest construction. Keep all headers out of those options.
      for (const [name, value] of Object.entries(headers ?? {})) request.setHeader(name, value);
      request.end(body);
    } catch {
      request.destroy();
      reject(new Error('Could not prepare the private Galaxy request.'));
    }
  });
}

export function loopbackJson(address, options = {}) {
  return loopbackRequest(address, options, readResponseJson);
}

/** Verify the status without reading an unexpected response body or following a redirect. */
export function loopbackNoContent(address, options) {
  return loopbackRequest(address, { ...options, status: 204 }, async (response) => {
    response.destroy();
  });
}
