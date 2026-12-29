#!/usr/bin/env node
/**
 * Does a guide's analysis by talking to Orbit, Galaxy's agent, and checks what came of it. See docs/ORBIT.md.
 *
 *   pnpm orbit setup                       build the container that holds Orbit
 *   pnpm orbit login                       sign in to ChatGPT, once. Orbit keeps a login of its own
 *   pnpm orbit status                      what is ready
 *   pnpm orbit smoke                       Orbit, its container and Galaxy together, without a language model
 *   pnpm orbit check [slug]                compare the routes with their guides. Needs nothing
 *   pnpm orbit say <slug> [route]          print the learner's messages
 *   pnpm orbit try <slug>                  talk to Orbit yourself, with a fresh account and the guide's files
 *   pnpm orbit run <slug> [route] [--model <id>] [--until <turn>]
 *                                          send the messages one by one, then check Galaxy and the answers
 *   pnpm orbit grade <folder of a run>     check a run again
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  FINISHED,
  IMAGE,
  ORBIT_VERSION,
  approve,
  checkLearning,
  containerArgs,
  decline,
  joinSteps,
  mayHaveAskedGalaxy,
  notStarted,
  objection,
  proposals,
  readEvents,
  readRoute,
  redact,
  transcript,
  turnArgs,
  withoutPage,
  withoutSkipped,
} from './lib/orbit.mjs';
import { pageProblems, wording } from '../src/lib/orbit.mjs';

const RUNTIME = process.env.GFG_RUNTIME ?? path.join(os.homedir(), 'projects/galaxy-field-guides-runtime');
const HOME = path.join(RUNTIME, 'orbit');
const AGENT = path.join(HOME, 'agent');
const ROOT = path.resolve('.');
const USER = `${process.getuid()}:${process.getgid()}`;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const ask = (command, args) => spawnSync(command, args, { encoding: 'utf8' });
const signedIn = () => {
  const file = path.join(AGENT, 'auth.json');
  return fs.existsSync(file) && Boolean(readJson(file)['openai-codex']);
};
const hasImage = () => ask('docker', ['image', 'inspect', IMAGE]).status === 0;
const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

function galaxyIsUp() {
  const { status, stdout, stderr } = ask('uv', ['run', '-q', 'scripts/galaxy/server.py', 'status']);
  if (status !== 0) fail(`Galaxy isn't ready. ${stderr}${stdout}\nSee docs/GALAXY_SERVER.md`);
  return JSON.parse(stdout);
}

/** A folder for one run, outside the repository, and a fresh account. Only work/ is what Orbit sees as its folder. */
function prepare(label, files = []) {
  if (!hasImage()) fail('Orbit has no container yet. Run: pnpm orbit setup');
  const galaxy = galaxyIsUp();
  const { status, stdout, stderr } = ask('uv', ['run', '-q', 'scripts/galaxy/server.py', 'new-account', 'orbit']);
  if (status !== 0) fail(stderr);
  const account = readJson(stdout.trim());
  const name = `${label}-${new Date().toISOString().slice(5, 19).replace(/\D/g, '')}`;
  const folder = path.join(HOME, 'runs', name);
  for (const part of ['work', 'sessions', 'orbit'])
    fs.mkdirSync(path.join(folder, part), { recursive: true, mode: 0o700 });
  fs.mkdirSync(AGENT, { recursive: true, mode: 0o700 });
  const llm = { active: 'openai-codex', providers: { 'openai-codex': {} } };
  fs.writeFileSync(path.join(folder, 'orbit/config.json'), JSON.stringify({ llm }));
  for (const file of files) fs.copyFileSync(file, path.join(folder, 'work', path.basename(file)));
  return { name, folder, account, accountFile: stdout.trim(), galaxy };
}

/** Runs Orbit once in its container. Returns what it printed. Stops the container when the time is up. */
function orbit(run, args, { minutes = 5, env = {} } = {}) {
  const name = `gfg-orbit-${run.name}`;
  const child = spawn(
    'docker',
    containerArgs({ name, folder: run.folder, agent: AGENT, user: USER, env, orbit: args }),
    {
      env: { ...process.env, GALAXY_URL: run.account.url, GALAXY_API_KEY: run.account.api_key },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  let output = '';
  let errors = '';
  let looked = Date.now();
  let line = '';
  child.stdout.on('data', (data) => {
    output += data;
    const lines = (line + data).split('\n');
    line = lines.pop();
    if (lines.some(mayHaveAskedGalaxy)) looked = Date.now();
  });
  child.stderr.on('data', (data) => (errors += data));
  return new Promise((resolve) => {
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      spawnSync('docker', ['stop', '--time', '5', name]);
    }, minutes * 60_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, output, errors, late, looked });
    });
  });
}

async function askGalaxy({ url, api_key }, where, method = 'GET', body) {
  const headers = { 'x-api-key': api_key, 'content-type': 'application/json' };
  const answer = await fetch(`${url}/api/${where}`, { method, headers, body: body && JSON.stringify(body) });
  if (!answer.ok) throw new Error(`Galaxy answered ${answer.status} to ${method} ${where}: ${await answer.text()}`);
  return answer.json();
}

/** What the learner runs in Galaxy without Orbit. Returns what went wrong, or nothing. */
async function byHand(account, { history, tool, datasets, settings, result }) {
  const found = (await askGalaxy(account, 'histories')).find(({ name }) => name === history);
  if (!found) return `there is no history called ${history}`;
  const contents = await askGalaxy(account, `histories/${found.id}/contents?v=dev&limit=500`);
  const inputs = { ...settings };
  for (const [input, name] of Object.entries(datasets)) {
    const dataset = contents.findLast((item) => item.name === name && !item.deleted);
    if (!dataset) return `the history has no dataset called ${name}`;
    inputs[input] = { src: 'hda', id: dataset.id };
  }
  const { outputs } = await askGalaxy(account, 'tools', 'POST', { history_id: found.id, tool_id: tool, inputs });
  if ((await untilQuiet(account, Date.now())) === 'late') return `${tool} took more than 15 minutes`;
  const output = `histories/${found.id}/contents/datasets/${outputs[0].id}`;
  await askGalaxy(account, output, 'PUT', { name: result });
  const { state } = await askGalaxy(account, output);
  return state === 'ok' ? '' : `${tool} ended as ${state}`;
}

/**
 * A learner reads a result only when it is green, so wait until nothing of this account is running.
 * `looked` is when Orbit last used a tool that can ask Galaxy.
 * Returns 'finished' if a job has changed since then, so that Orbit can't know its end, 'late' if one is still running,
 * and otherwise 'idle'.
 */
async function untilQuiet(account, looked, minutes = 15) {
  const get = (where) => askGalaxy(account, where);
  const busy = ['new', 'resubmitted', 'upload', 'waiting', 'queued', 'running']
    .map((state) => `state=${state}`)
    .join('&');
  const end = Date.now() + minutes * 60_000;
  for (let quiet = 0; Date.now() < end; await sleep(3)) {
    // Galaxy can freeze for a minute or more on this machine and then go on (docs/GALAXY_SERVER.md)
    const found = await Promise.all([
      get(`jobs?${busy}&limit=1`),
      get('invocations?include_terminal=false&limit=1'),
    ]).catch(() => null);
    quiet = found?.every((list) => list.length === 0) ? quiet + 1 : 0;
    if (quiet < 2) continue;
    const last = await get('jobs?limit=1&order_by=update_time').catch(() => null);
    if (last) return last.some((job) => Date.parse(`${job.update_time}Z`) > looked) ? 'finished' : 'idle';
  }
  return 'late';
}

/**
 * One message of a route and what follows from it. Orbit starts no run by itself: it proposes one, and the learner
 * compares it with what they asked for and approves it. Then Orbit hands back until Galaxy has finished.
 */
async function takeTurn(run, { id, says, minutes, approves, only_looks, by_hand }, { model, first }) {
  const steps = [];
  const trouble = by_hand && (await byHand(run.account, by_hand).catch(({ message }) => message));
  if (trouble) return [{ ...readEvents(''), learner: says, errors: [`The learner's own step failed: ${trouble}`] }];
  let messages = [says];
  let approved = [];
  while (messages && steps.length < 30) {
    const args = turnArgs({ messages, model, first: first && !steps.length });
    const { code, output, errors, late, looked } = await orbit(run, args, { minutes });
    const name = path.join(run.folder, `${id}${steps.length ? `-${steps.length + 1}` : ''}`);
    fs.writeFileSync(`${name}.jsonl`, output);
    fs.writeFileSync(`${name}.errors.txt`, errors);
    const step = { learner: messages.join('\n\n'), ...readEvents(output) };
    steps.push(step);
    if (late) step.errors.push(`it took more than ${minutes} minutes`);
    else if (code !== 0 && !step.errors.length)
      step.errors.push(`Orbit ended with code ${code}: ${errors.trim().slice(-300)}`);
    const galaxy = await untilQuiet(run.account, looked);
    if (galaxy === 'late') step.errors.push('Galaxy was still working 15 minutes later');
    if (approved.length) {
      const log = fs.readFileSync(path.join(run.folder, 'work/activity.jsonl'), 'utf8');
      step.errors.push(...[notStarted(approved, log, step.calls)].filter(Boolean));
    }
    const proposed = only_looks ? [] : proposals(step.calls);
    const good = proposed.filter((proposal) => !objection(approves, proposal));
    step.declined = proposed.map((proposal) => objection(approves, proposal)).filter(Boolean);
    if (steps.flatMap(({ declined }) => declined).length > 3) step.errors.push('the learner declined more than 3 runs');
    if (step.errors.length) break;
    // Orbit hands back while Galaxy works, after a run that was approved and also after an import
    const goOn = approved.length || galaxy === 'finished' ? [FINISHED] : null;
    approved = good.map((proposal) => proposal.id);
    messages = proposed.length
      ? [...approve(approved), ...(step.declined.length ? [decline(step.declined)] : [])]
      : goOn;
  }
  if (messages && steps.length === 30) steps.at(-1).errors.push('there was no end after 30 messages');
  return steps;
}

/** evals/<slug>/checks.py on Galaxy itself (--account) or on a saved state (--state). */
function gradeGalaxy(route, folder, from) {
  if (!route.galaxy.grade) return [];
  const results = path.join(folder, 'galaxy-checks.json');
  fs.rmSync(results, { force: true });
  const { stdout, stderr } = spawnSync('python3', [`evals/${route.guide}/checks.py`, ...from, ...route.galaxy.args], {
    encoding: 'utf8',
    env: { ...process.env, CHECKS_JSON: results },
  });
  if (!fs.existsSync(results)) {
    // Such as "this account has no history named ...": Orbit made nothing that could be checked
    return [
      { check: 'Galaxy holds something to check', passed: false, detail: `${stdout}${stderr}`.trim().slice(-600) },
    ];
  }
  return withoutSkipped(readJson(results), route.galaxy.skip);
}

function report(folder, summary) {
  fs.writeFileSync(path.join(folder, 'result.json'), `${JSON.stringify(summary, null, 2)}\n`);
  for (const part of ['learning', 'galaxy']) {
    const passed = summary[part].filter((check) => check.passed).length;
    console.log(`${part}: ${passed} of ${summary[part].length} checks passed`);
    for (const { check, detail } of summary[part].filter((check) => !check.passed))
      console.log(`  FAIL ${check}: ${detail ?? ''}`);
  }
  if (![...summary.learning, ...summary.galaxy].every(({ passed }) => passed)) process.exitCode = 1;
}

function goodRoute(slug, name) {
  const { route, problems } = readRoute(ROOT, slug ?? '', name);
  if (problems.length) fail(`orbit/${slug}/${name}.yml:\n  ${problems.join('\n  ')}`);
  return route;
}

const commands = {
  async setup() {
    const args = ['build', '--build-arg', `ORBIT_VERSION=${ORBIT_VERSION}`, '-t', IMAGE, 'scripts/orbit'];
    process.exitCode = spawnSync('docker', args, { stdio: 'inherit' }).status;
  },

  async login() {
    fs.mkdirSync(AGENT, { recursive: true, mode: 0o700 });
    // Orbit's own command stops when nobody is signed in, so this asks Pi, which it is built on, for the login
    const pi =
      '/usr/local/lib/node_modules/@galaxyproject/orbit/node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js';
    // Pi asks for a terminal, which some prompts, such as the one of Claude Code, don't have. Docker can make one,
    // and reading isn't needed: the code is entered on OpenAI's page
    const terminal = process.stdin.isTTY ? '-it' : '-t';
    const args = [
      'run',
      '--rm',
      terminal,
      '--name',
      'gfg-orbit-login',
      '--user',
      USER,
      '-e',
      'HOME=/home/node',
      '-e',
      'PI_TELEMETRY=0',
    ];
    args.push(
      '-v',
      `${AGENT}:/home/node/.pi/agent`,
      '--entrypoint',
      'node',
      IMAGE,
      pi,
      'auth',
      'login',
      'openai-codex',
      '--no-browser'
    );
    process.exitCode = spawnSync('docker', args, { stdio: 'inherit' }).status;
  },

  async status() {
    const { status, stdout } = ask('uv', ['run', '-q', 'scripts/galaxy/server.py', 'status']);
    const ready = { container: hasImage(), chatgpt: signedIn(), galaxy: status === 0 };
    console.log(
      `Orbit ${ORBIT_VERSION} in a container: ${ready.container ? 'ready' : 'missing. Run: pnpm orbit setup'}`
    );
    console.log(`ChatGPT login: ${ready.chatgpt ? 'there' : 'missing. Run: pnpm orbit login'}`);
    console.log(`Galaxy: ${ready.galaxy ? JSON.parse(stdout).version : 'not ready. See docs/GALAXY_SERVER.md'}`);
    process.exitCode = Object.values(ready).every(Boolean) ? 0 : 1;
  },

  async check(slug) {
    const names = slug ? [slug] : fs.readdirSync('orbit');
    let failed = 0;
    for (const name of names) {
      for (const file of fs.readdirSync(path.join('orbit', name)).filter((file) => file.endsWith('.yml'))) {
        const { route, problems } = readRoute(ROOT, name, path.basename(file, '.yml'));
        const page = path.join('orbit', name, file.replace(/yml$/, 'md'));
        if (route && fs.existsSync(page)) problems.push(...pageProblems(fs.readFileSync(page, 'utf8'), route));
        for (const problem of problems) console.log(`ERROR orbit/${name}/${file}: ${problem}`);
        if (!problems.length) console.log(`ok    orbit/${name}/${file}`);
        failed += problems.length;
      }
    }
    const without = slug ? [] : withoutPage(ROOT);
    if (without.length) console.log(`\nNo page for Orbit yet (skills/orbit-page): ${without.join(', ')}`);
    process.exitCode = failed ? 1 : 0;
  },

  async say(slug, name = 'guided') {
    for (const { id, says } of goodRoute(slug, name).turns) console.log(`--- ${id}\n${says.trim()}\n`);
  },

  async smoke() {
    const run = prepare('smoke', ['scripts/orbit/smoke.py', 'scripts/orbit/smoke.jsonl']);
    // Orbit wants some key before it starts. With a script it stops every request to a real model
    const env = { ORBIT_MODEL_SCRIPT: 'smoke.jsonl', OPENAI_API_KEY: 'not-a-key' };
    fs.rmSync(path.join(run.folder, 'orbit/config.json'));
    const { output, errors, late } = await orbit(run, turnArgs({ messages: ['Go through the script.'], first: true }), {
      env,
    });
    fs.writeFileSync(path.join(run.folder, 'events.jsonl'), output);
    fs.writeFileSync(path.join(run.folder, 'errors.txt'), errors);
    const turn = readEvents(output);
    const kept = path.join(run.folder, 'sessions');
    const sessions = fs
      .readdirSync(kept)
      .map((file) => fs.readFileSync(path.join(kept, file), 'utf8'))
      .join('');
    const answers = Object.fromEntries(turn.calls.map(({ tool, failed, result }) => [tool, { failed, result }]));
    const checks = {
      'Orbit ran the script to its end': turn.said.at(-1) === 'The script is done.' && !late,
      'its Galaxy tools reach this server':
        answers.get_server_info?.failed === false && /26\.2/.test(answers.get_server_info.result),
      'they can make a history': answers.create_history?.failed === false,
      'its shell can make a sample sheet through the API':
        /sample_sheet ok \{"a": \["wt", 1\], "b": \["mut", 2\]\}/.test(answers.bash?.result ?? ''),
      // Its progress lines do show the key, on this machine only. What the model reads must not
      'it hides the key from the model':
        answers.bash?.result.includes('key [redacted]') === true && !sessions.includes(run.account.api_key),
      'it keeps a notebook': fs.existsSync(path.join(run.folder, 'work/notebook.md')),
    };
    for (const [name, passed] of Object.entries(checks)) console.log(`${passed ? 'ok    ' : 'FAILED'} ${name}`);
    if (!Object.values(checks).every(Boolean)) fail(`See ${run.folder}`);
  },

  async try(slug, name = 'guided') {
    const route = goodRoute(slug, name);
    if (!signedIn()) fail('Orbit has no ChatGPT login. Run: pnpm orbit login');
    const run = prepare(slug, route.files);
    const { username, password, url } = run.account;
    console.log(
      `Galaxy: ${url}, user ${username}, password ${password}\nFolder: ${run.folder}/work\nMessages to send: pnpm orbit say ${slug}\n`
    );
    const args = containerArgs({
      name: `gfg-orbit-${run.name}`,
      folder: run.folder,
      agent: AGENT,
      user: USER,
      interactive: true,
    });
    const env = { ...process.env, GALAXY_URL: url, GALAXY_API_KEY: run.account.api_key };
    process.exitCode = spawnSync('docker', args, { stdio: 'inherit', env }).status;
  },

  async run(slug, name = 'guided', { model, until } = {}) {
    const route = goodRoute(slug, name);
    if (!signedIn()) fail('Orbit has no ChatGPT login. Run: pnpm orbit login');
    if (until && !route.turns.some(({ id }) => id === until)) fail(`The route has no turn ${until}`);
    const run = prepare(`${slug}-${name}`, route.files);
    console.log(`Run ${run.folder}`);
    const turns = [];
    for (const wanted of route.turns) {
      const { id } = wanted;
      const started = Date.now();
      const turn = joinSteps(id, await takeTurn(run, wanted, { model, first: !turns.length }));
      turn.seconds = Math.round((Date.now() - started) / 1000);
      turns.push(turn);
      console.log(
        `${id}: ${turn.seconds} s, ${turn.steps.length} messages, ${turn.calls.length} calls${turn.declined.length ? `, declined ${turn.declined.length}` : ''}${turn.errors.length ? `, ERROR ${turn.errors.join('. ')}` : ''}`
      );
      // Without an answer the next message makes no sense
      if (turn.errors.length || id === until) break;
    }
    fs.writeFileSync(path.join(run.folder, 'turns.json'), JSON.stringify(turns));
    fs.writeFileSync(path.join(run.folder, 'account'), run.accountFile, { mode: 0o600 });
    const { version, commit } = run.galaxy;
    const about = {
      guide: slug,
      route: name,
      date: new Date().toISOString().slice(0, 10),
      orbit: ORBIT_VERSION,
      server: { version, commit },
      wording: wording(route),
    };
    fs.writeFileSync(path.join(run.folder, 'about.json'), JSON.stringify({ ...about, until: until ?? null }));
    await commands.grade(run.folder);
  },

  async grade(folder) {
    const { until, ...about } = readJson(path.join(folder, 'about.json'));
    const route = goodRoute(about.guide, about.route);
    const turns = readJson(path.join(folder, 'turns.json'));
    const file = path.join(folder, 'work/notebook.md');
    const notebook = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const part = until
      ? { ...route, notebook: [], turns: route.turns.slice(0, route.turns.findIndex(({ id }) => id === until) + 1) }
      : route;
    const accountFile = fs.readFileSync(path.join(folder, 'account'), 'utf8');
    const state = path.join(folder, 'state.json');
    const from = fs.existsSync(state) ? ['--state', state] : ['--account', accountFile, '--save', state];
    const account = readJson(accountFile);
    const clean = (text) => redact(text, account, os.homedir());
    fs.writeFileSync(path.join(folder, 'transcript.md'), clean(transcript(part, turns)));
    fs.writeFileSync(path.join(folder, 'notebook.md'), clean(notebook));
    report(folder, {
      ...about,
      models: [...new Set(turns.flatMap(({ models }) => models))],
      turns: turns.map(({ id, seconds, calls, tokens, errors, steps, declined }) => ({
        id,
        seconds,
        calls: calls.length,
        failed_calls: calls.filter(({ failed }) => failed).length,
        messages: steps?.length,
        declined,
        tokens,
        errors,
      })),
      learning: checkLearning(part, turns, notebook),
      galaxy: until ? [] : gradeGalaxy(route, folder, from),
    });
  },
};

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { model: { type: 'string' }, until: { type: 'string' } },
});
const [command, ...rest] = positionals;
if (!Object.hasOwn(commands, command ?? '')) fail(`Use one of: ${Object.keys(commands).join(', ')}. See docs/ORBIT.md`);
if (command === 'grade' && !rest[0]) fail('Usage: pnpm orbit grade <folder of a run>');
await commands[command](...rest, ...(command === 'run' ? [...(rest.length < 2 ? [undefined] : []), values] : []));
