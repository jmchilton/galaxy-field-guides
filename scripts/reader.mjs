#!/usr/bin/env node
/**
 * Sets up a literal run, so that a fresh agent can follow a guide with only the page and a browser.
 *
 *   pnpm reader <slug> [--content <folder>]   build the committed page, serve it, make an account, a browser and
 *                                             instructions. --content takes a copy with mistakes from pnpm plant
 *   pnpm reader <slug> --account <file> --galaxy-commit <sha>
 *                                            use a coordinator-owned account on trusted loopback Galaxy
 *   pnpm reader stop [run]                    stop the page and the browser. The notes stay. Without a run: list them
 *   pnpm reader audit <run> <transcript>      list what the reader did beyond the page, from its JSON lines
 *
 * Everything goes to readers/<run>/ in the runtime folder (docs/GALAXY_SERVER.md). The reader gets only reader/ in it.
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import { parse as parseYaml } from 'yaml';
import { missingTools } from './lib/online.mjs';
import { preflightReaderAccount, requireOutsideCheckout } from './lib/reader-account.mjs';
import { addressesOf, browserConfig, browserScript, instructions, readTranscript, suspicious } from './lib/reader.mjs';
import { sitePath } from '../src/site.config.mjs';

const RUNTIME = process.env.GFG_RUNTIME ?? path.join(os.homedir(), 'projects/galaxy-field-guides-runtime');
const READERS = path.join(RUNTIME, 'readers');
const CLI_VERSION = '0.1.27';

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const output = (command, args, options) => execFileSync(command, args, { encoding: 'utf8', ...options }).trim();
const writePrivate = (file, text) => fs.writeFileSync(file, text, { mode: 0o600 });
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const stateFile = (run) => path.join(READERS, run, 'state.json');

function readState(run) {
  if (!run || !fs.existsSync(stateFile(run))) fail(`There is no run ${run} in ${READERS}`);
  return readJson(stateFile(run));
}

const freePort = () =>
  new Promise((resolve) => {
    const server = net.createServer().listen(0, 'localhost', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

/** The browser command, and a Chromium for it. Both are downloaded only if they are missing. */
function browserTools() {
  const folder = path.join(RUNTIME, 'tools/pwcli');
  const cli = path.join(folder, 'node_modules/.bin/playwright-cli');
  if (!fs.existsSync(cli)) {
    fs.mkdirSync(folder, { recursive: true });
    execFileSync('npm', ['install', '--prefix', folder, `@playwright/cli@${CLI_VERSION}`], { stdio: 'inherit' });
  }
  const { chromium } = createRequire(path.join(folder, 'package.json'))('playwright-core');
  if (fs.existsSync(chromium.executablePath())) return { cli, chromium: chromium.executablePath() };
  const cache = path.join(os.homedir(), '.cache/ms-playwright');
  const others = fs.existsSync(cache) ? fs.readdirSync(cache).filter((name) => /^chromium-\d+$/.test(name)) : [];
  const found = others
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    .map((name) => path.join(cache, name, 'chrome-linux64/chrome'))
    .find((file) => fs.existsSync(file));
  if (found) return { cli, chromium: found };
  execFileSync(path.join(folder, 'node_modules/.bin/playwright-core'), ['install', 'chromium'], { stdio: 'inherit' });
  return { cli, chromium: chromium.executablePath() };
}

/** A literal run counts only on an unpatched Galaxy that has the guide's tools. */
async function galaxyFacts(slug, content) {
  let facts;
  try {
    facts = JSON.parse(
      output('uv', ['run', '-q', 'scripts/galaxy/server.py', 'status'], { stdio: ['ignore', 'pipe', 'pipe'] })
    );
  } catch (error) {
    fail(`Galaxy isn't ready. ${error.stderr ?? ''}${error.stdout ?? ''}\nSee docs/GALAXY_SERVER.md`);
  }
  if (facts.patches) fail('Galaxy runs with unreleased fixes. Stop it and start it without --fixes');
  const depends = parseYaml(fs.readFileSync(path.join(content, 'content/guides', slug, 'depends.yml'), 'utf8'));
  const missing = await missingTools(facts.url, depends.tools, async (url) => {
    const answer = await fetch(url).catch(() => null);
    return { ok: answer?.ok, json: answer?.ok ? await answer.json() : null };
  });
  if (missing.length) {
    fail(`Galaxy lacks tools: ${missing.join(', ')}. Run: uv run scripts/galaxy/server.py install-tools ${slug}`);
  }
  return facts;
}

/** Leaves the guide's page with its pictures and downloads. The records, the other pages and the feeds hold answers. */
function keepOnlyPage(site, slug, supplied) {
  const folder = path.join('guides', slug);
  for (const entry of fs.readdirSync(site, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.relative(site, path.join(entry.parentPath, entry.name));
    const guideFile = path.relative(folder, file);
    const ours = supplied
      ? guideFile === 'index.html' || /^(files|images)\//.test(guideFile)
      : file.startsWith(folder + path.sep) && !['record.json', 'index.md'].includes(guideFile);
    const look = !file.startsWith(`guides${path.sep}`) && /\.(css|js|svg|png|webp|jpe?g|ico|woff2?)$/.test(file);
    if (!ours && !look && file !== '404.html') fs.rmSync(path.join(site, file));
  }
}

/** Builds from Git, not from the working folder, so nobody's edits can reach the page while it is read. */
function buildPage(folder, slug, content, preflightCommit) {
  const commit = preflightCommit ?? output('git', ['rev-parse', '--short=12', 'HEAD']);
  const source = path.join(folder, 'source');
  fs.mkdirSync(source, { recursive: true });
  const archive = execFileSync('git', ['archive', commit], { maxBuffer: 1e9 });
  execFileSync('tar', ['x', '-C', source], { input: archive });
  fs.symlinkSync(path.resolve('node_modules'), path.join(source, 'node_modules'));
  const env = {
    ...process.env,
    OUT_DIR: path.join(folder, 'site'),
    ...(preflightCommit ? { FIELD_GUIDES_ROOT: source } : content && { FIELD_GUIDES_ROOT: content }),
  };
  try {
    output('node', ['node_modules/astro/bin/astro.mjs', 'build', '--force'], { cwd: source, env });
  } catch (error) {
    fail(`The page doesn't build:\n${`${error.stdout}${error.stderr}`.slice(-3000)}`);
  }
  fs.rmSync(source, { recursive: true });
  keepOnlyPage(path.join(folder, 'site'), slug, Boolean(preflightCommit));
  return commit;
}

async function start(slug, { content, account, 'galaxy-commit': galaxyCommit }) {
  if ((account !== undefined) !== (galaxyCommit !== undefined) || (account !== undefined && content !== undefined)) {
    fail('Use --account and --galaxy-commit together for a committed guide, or use --content for a planted page.');
  }
  const root = path.resolve(content ?? '.');
  if (!slug || !fs.existsSync(path.join(root, 'content/guides', slug, 'index.md'))) fail('Usage: pnpm reader <slug>');
  const uncommitted = output('git', [
    'status',
    '--porcelain',
    '--',
    `content/guides/${slug}`,
    'content/gtn-faqs',
    'src',
  ]);
  if (uncommitted && !content) {
    console.log(
      account === undefined
        ? `WARNING These changes aren't committed, so the reader won't see them:\n ${uncommitted}`
        : 'WARNING Uncommitted guide or site changes are excluded from the frozen page.'
    );
  }
  let supplied;
  let pageCommit;
  if (account !== undefined) {
    let depends;
    try {
      pageCommit = output('git', ['rev-parse', '--short=12', 'HEAD']);
      depends = parseYaml(
        output('git', ['show', `${pageCommit}:content/guides/${slug}/depends.yml`], {
          stdio: ['ignore', 'pipe', 'pipe'],
        })
      );
    } catch {
      fail('Could not read the committed guide’s dependencies.');
    }
    supplied = await preflightReaderAccount(account, galaxyCommit, depends, root).catch(({ message }) => fail(message));
    try {
      fs.mkdirSync(READERS, { recursive: true, mode: 0o700 });
      requireOutsideCheckout(READERS, root, 'private reader runtime');
    } catch {
      fail('Use a writable private reader runtime outside the checkout.');
    }
  }
  const galaxy = supplied?.galaxy ?? (await galaxyFacts(slug, root));
  const tools = browserTools();

  const run = `${slug}-${new Date().toISOString().slice(5, 19).replace(/\D/g, '')}`;
  const folder = path.join(READERS, run);
  const reader = path.join(folder, 'reader');
  if (supplied) fs.mkdirSync(folder, { mode: 0o700 });
  fs.mkdirSync(path.join(reader, 'browser-files'), { recursive: true });
  const commit = buildPage(folder, slug, content && root, pageCommit);

  const accountFile = supplied
    ? undefined
    : output('uv', ['run', '-q', 'scripts/galaxy/server.py', 'new-account', 'reader']);
  const port = await freePort();
  const site = path.join(folder, 'site');
  const server = spawn('node', ['scripts/serve.mjs', site, String(port)], { detached: true, stdio: 'ignore' });
  server.unref();
  const page = `http://localhost:${port}${sitePath(`/guides/${slug}/`)}`;
  const state = {
    run,
    slug,
    commit,
    page,
    galaxy: galaxy.url,
    site,
    reader,
    account: accountFile,
    server: server.pid,
    ...(supplied && { suppliedAccount: true, galaxyCommit: galaxy.commit }),
  };
  writePrivate(path.join(folder, 'state.json'), JSON.stringify(state, null, 2));

  const { username, password } = supplied?.login ?? readJson(accountFile);
  writePrivate(path.join(reader, 'account.txt'), `Username: ${username}\nPassword: ${password}\n`);
  fs.writeFileSync(path.join(reader, '.browser.json'), JSON.stringify(browserConfig({ ...tools, folder: reader })));
  fs.writeFileSync(path.join(reader, 'browser'), browserScript({ ...tools, session: run }), { mode: 0o755 });
  const template = fs.readFileSync('skills/literal-run/reader.md', 'utf8');
  const prompt = path.join(folder, 'instructions.md');
  fs.writeFileSync(prompt, instructions(template, { page, galaxy: galaxy.url, folder: reader }));

  // Try both, so that the reader doesn't lose time on our mistakes
  let answer = null;
  for (let tries = 0; !answer && tries < 60; tries++) {
    answer = await fetch(page).catch(() => new Promise((resolve) => setTimeout(resolve, 500, null)));
  }
  if (!answer?.ok) fail(`${page} doesn't answer. Run: pnpm reader stop ${run}`);
  try {
    output('./browser', ['open', page], { cwd: reader });
    const seen = output('./browser', ['snapshot'], { cwd: reader });
    if (!seen.includes(page)) throw new Error(`it doesn't show the page:\n${seen}`);
  } catch (error) {
    fail(`The browser doesn't work: ${error.stderr || error.message}\nRun: pnpm reader stop ${run}`);
  }
  const capture = supplied
    ? 'Capture Galaxy state separately with the coordinator’s private account before you record a result.'
    : fs.existsSync(`evals/${slug}/checks.py`)
      ? `python3 evals/${slug}/checks.py --account ${accountFile} --save <run folder>/state.json`
      : `Check Galaxy's state. evals/${slug}/checks.py doesn't exist yet. The account is in ${accountFile}`;
  console.log(`Ready: ${run}

Give a new agent the text in ${prompt}
It may see only ${reader}

For run.yml:
  page_commit: ${commit}${content ? '   # with planted mistakes, so not a run to record' : ''}
  galaxy: {version: ${galaxy.version}, commit: ${galaxy.commit}, server: local}

When it has finished:
  ${capture}
  pnpm reader audit ${run} <transcript>
  pnpm reader stop ${run}`);
}

const isOurs = ({ server, site }) => {
  try {
    return output('ps', ['-o', 'args=', '-p', String(server)]).includes(`serve.mjs ${site}`);
  } catch {
    return false;
  }
};

function stop(run) {
  if (!run) {
    const runs = fs.existsSync(READERS) ? fs.readdirSync(READERS).filter((name) => fs.existsSync(stateFile(name))) : [];
    for (const name of runs) console.log(`${name}: ${isOurs(readState(name)) ? 'running' : 'stopped'}`);
    if (!runs.length) console.log('No runs');
    return;
  }
  const state = readState(run);
  try {
    output('./browser', ['close'], { cwd: state.reader, stdio: ['ignore', 'pipe', 'pipe'] });
    console.log('Browser closed');
  } catch {
    console.log('The browser was not open');
  }
  // A process ID can belong to something else by now
  if (isOurs(state)) {
    process.kill(state.server);
    console.log('Page stopped');
  } else console.log('The page was not running');
  fs.rmSync(state.site, { recursive: true, force: true });
  console.log(`The reader's notes are in ${state.reader}`);
}

function audit(run, transcript) {
  const state = readState(run);
  if (!transcript || !fs.existsSync(transcript)) fail('Usage: pnpm reader audit <run> <transcript.jsonl>');
  const file = path.join(state.site, 'guides', state.slug, 'index.html');
  if (!fs.existsSync(file)) fail('The page is gone. Run the audit before pnpm reader stop');
  const supplied = state.suppliedAccount || state.accountBinding;
  let evidence;
  let found;
  try {
    const addresses = addressesOf(fs.readFileSync(file, 'utf8'), state.page);
    evidence = readTranscript(fs.readFileSync(transcript, 'utf8').split('\n'));
    found = suspicious(evidence.calls, { folder: state.reader, home: os.homedir(), galaxy: state.galaxy, addresses });
  } catch (error) {
    if (supplied) fail('Could not read or analyze the private reader transcript.');
    throw error;
  }
  const { calls, unread, unknown } = evidence;
  if (supplied) {
    console.log(
      JSON.stringify(
        {
          calls: calls.length,
          flagged: found.length,
          unreadLines: unread,
          unknownTypes: unknown.length,
          findings: found.map(({ index, reasonCodes }) => ({ call: index, reasons: reasonCodes })),
        },
        null,
        2
      )
    );
    if (!calls.length) process.exitCode = 1;
    return;
  }
  if (!calls.length) fail('No tool calls found. Is this the transcript, as JSON lines?');
  const { password } = readJson(state.account);
  for (const { index, tool, reasons, text } of found) {
    const shown = text.replaceAll(password, '<password>').replace(/\s+/g, ' ').slice(0, 300);
    console.log(`${index}. ${tool}: ${reasons.join('; ')}\n   ${shown}`);
  }
  if (unread) console.log(`${unread} lines can't be read, so the transcript may be incomplete`);
  if (unknown.length) console.log(`Events this audit doesn't know, so look for them yourself: ${unknown.join(', ')}`);
  console.log(
    `${calls.length} tool calls, ${found.length} to look at. A listed call isn't always wrong. This is help for reading the transcript, not proof that the reader used only the page.`
  );
}

const [first, ...rest] = process.argv.slice(2);
if (first === 'stop') stop(rest[0]);
else if (first === 'audit') audit(rest[0], rest[1]);
else {
  let values;
  try {
    ({ values } = parseArgs({
      args: rest,
      options: { content: { type: 'string' }, account: { type: 'string' }, 'galaxy-commit': { type: 'string' } },
    }));
  } catch {
    fail('Usage: pnpm reader <slug> [--content <folder> | --account <file> --galaxy-commit <full SHA>]');
  }
  await start(first, values);
}
