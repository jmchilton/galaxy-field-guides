#!/usr/bin/env node
/**
 * Does a guide's analysis by talking to Orbit, Galaxy's agent, and checks what came of it. See docs/ORBIT.md.
 *
 *   pnpm orbit setup                       build the container that holds Orbit
 *   pnpm orbit login                       sign in to ChatGPT, once. Orbit keeps a login of its own
 *   pnpm orbit status                      what is ready
 *   pnpm orbit smoke                       Orbit, its container and Galaxy together, without a language model
 *   pnpm orbit check [key]                 compare the routes with their source objectives. Needs nothing
 *   pnpm orbit say <key> [route]           print the learner's messages
 *   pnpm orbit try <key>                   talk to Orbit yourself, with a fresh account and the route's files
 *   pnpm orbit run <key> [route] [--model <id>] [--until <turn>]
 *                                          send the messages one by one, then check Galaxy and the answers
 *   pnpm orbit grade <folder of a run>     check a run again
 *
 * A key is a guide slug or gtn/<topic>/<name>. A GTN counterpart uses the guided route.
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
  routeKeys,
  routeTarget,
  transcript,
  turnArgs,
  untilQuiet,
  withoutPage,
  withoutSkipped,
} from './lib/orbit.mjs';
import { gtnOrbitFingerprint } from '../src/lib/gtn-orbit-route.mjs';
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
const writeJson = (file, data) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
const ask = (command, args) => spawnSync(command, args, { encoding: 'utf8' });
const signedIn = () => {
  const file = path.join(AGENT, 'auth.json');
  return fs.existsSync(file) && Boolean(readJson(file)['openai-codex']);
};
const hasImage = () => ask('docker', ['image', 'inspect', IMAGE]).status === 0;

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
  const local = new Set();
  child.stdout.on('data', (data) => {
    output += data;
    const lines = (line + data).split('\n');
    line = lines.pop();
    if (lines.filter((whole) => mayHaveAskedGalaxy(whole, local)).length) looked = Date.now();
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
async function byHand(account, { history, tool, datasets, settings, result }, minutes) {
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
  const get = (where) => askGalaxy(account, where);
  if ((await untilQuiet(get, Date.now(), minutes)) === 'late') return `${tool} took more than ${minutes} minutes`;
  const output = `histories/${found.id}/contents/datasets/${outputs[0].id}`;
  await askGalaxy(account, output, 'PUT', { name: result });
  const { state } = await askGalaxy(account, output);
  return state === 'ok' ? '' : `${tool} ended as ${state}`;
}

/**
 * One message of a route and what follows from it. Orbit starts no run by itself: it proposes one, and the learner
 * compares it with what they asked for and approves it. Then Orbit hands back until Galaxy has finished.
 */
async function takeTurn(run, { id, says, minutes, approves, only_looks, by_hand }, { model, first }) {
  const steps = [];
  const trouble = by_hand && (await byHand(run.account, by_hand, minutes).catch(({ message }) => message));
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
    const galaxy = await untilQuiet((where) => askGalaxy(run.account, where), looked, minutes);
    if (galaxy === 'late') step.errors.push(`Galaxy was still working ${minutes} minutes later`);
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

/** Run the route's checker on Galaxy itself (--account) or on a saved state (--state). */
function gradeGalaxy(target, route, folder, from, regrading) {
  if (!route.galaxy.grade) return { checks: [], checked: false };
  const results = path.join(folder, regrading ? 'galaxy-regrade-checks.json' : 'galaxy-checks.json');
  fs.rmSync(results, { force: true });
  const { stdout, stderr, status } = spawnSync('python3', [target.checker, ...from, ...route.galaxy.args], {
    encoding: 'utf8',
    env: { ...process.env, CHECKS_JSON: results },
  });
  const unchecked = (detail) => ({
    checked: false,
    checks: target.gtn ? [] : [{ check: 'Galaxy holds something to check', passed: false, detail }],
    error: detail || 'The checker produced no Galaxy evidence.',
  });
  if (!fs.existsSync(results)) {
    // Such as "this account has no history named ...": Orbit made nothing that could be checked
    return unchecked(`${stdout}${stderr}`.trim().slice(-600));
  }
  let reported;
  try {
    reported = readJson(results);
  } catch (error) {
    if (!target.gtn) throw error;
    return unchecked('The GTN checker did not write a readable JSON check report.');
  }
  if (
    target.gtn &&
    (!Array.isArray(reported) ||
      reported.some((entry) => typeof entry?.check !== 'string' || typeof entry.passed !== 'boolean'))
  ) {
    return unchecked('The GTN checker must report named checks with boolean results.');
  }
  const checks = withoutSkipped(reported, route.galaxy.skip);
  if (target.gtn) {
    if (!checks.length) return unchecked('The GTN checker reported no checks after skips.');
    // Checks.report() can exit 1 for a failed check that the route explicitly skips.
    if (status !== 0 && !(status === 1 && reported.some(({ passed }) => passed === false))) {
      return unchecked(`The GTN checker exited with status ${status}.`);
    }
    const stateFile = path.join(folder, 'state.json');
    const saved = fs.statSync(stateFile, { throwIfNoEntry: false });
    if (!saved?.isFile() || !saved.size) {
      return unchecked('The GTN checker did not save Galaxy state to state.json.');
    }
    try {
      const state = readJson(stateFile);
      if (!state || typeof state !== 'object' || Array.isArray(state)) {
        return unchecked('The GTN checker must save Galaxy state as a JSON object.');
      }
    } catch {
      return unchecked('The GTN checker saved unreadable JSON in state.json.');
    }
  }
  return { checks, checked: true };
}

function report(folder, summary, regrading) {
  writeJson(path.join(folder, regrading ? 'regrade.json' : 'result.json'), summary);
  for (const part of ['learning', 'galaxy']) {
    const passed = summary[part].filter((check) => check.passed).length;
    console.log(`${part}: ${passed} of ${summary[part].length} checks passed`);
    for (const { check, detail } of summary[part].filter((check) => !check.passed))
      console.log(`  FAIL ${check}: ${detail ?? ''}`);
  }
  if (summary.galaxy_error) {
    console.log(`  FAIL Galaxy evidence: ${summary.galaxy_error}`);
    process.exitCode = 1;
  }
  if (![...summary.learning, ...summary.galaxy].every(({ passed }) => passed)) process.exitCode = 1;
}

function goodRoute(key, name) {
  const { target, route, problems } = readRoute(ROOT, key, name);
  if (problems.length) fail(`${target?.file ?? `Orbit route ${key ?? '(missing)'}`}:\n  ${problems.join('\n  ')}`);
  return { target, route };
}

function gtnProgress({ expected, requested_stop }, turns) {
  const count = requested_stop === null ? expected.length : expected.indexOf(requested_stop) + 1;
  if (!count || turns.length > count || turns.some(({ id }, index) => id !== expected[index])) {
    fail('The saved GTN turns or requested stop do not match the execution plan.');
  }
  const stopped = turns.findIndex(({ said, errors }) => !said.length || errors.length);
  const completed = turns.slice(0, stopped < 0 ? turns.length : stopped).map(({ id }) => id);
  const status = completed.length < count ? 'interrupted' : requested_stop === null ? 'complete' : 'partial';
  return { status, completed };
}

function gradeRun(folder, original = false) {
  const aboutFile = path.join(folder, 'about.json');
  const { until, execution, ...about } = readJson(aboutFile);
  const { target, route } = goodRoute(about.guide, about.route);
  const turns = readJson(path.join(folder, 'turns.json'));
  const regrading = target.gtn && !original;
  if (target.gtn) {
    if (!execution?.fingerprint) fail('This GTN run has no execution fingerprint. Its evidence is historical.');
    if (execution.fingerprint !== gtnOrbitFingerprint(ROOT, about.guide, route)) {
      fail('GTN route sources changed since execution. Use the original sources to regrade this run.');
    }
    if (
      execution.expected?.join() !== route.turns.map(({ id }) => id).join() ||
      execution.requested_stop !== (until ?? null)
    ) {
      fail('The saved GTN execution plan does not match the route and requested stop.');
    }
    const progress = gtnProgress(execution, turns);
    if (progress.status !== execution.status || progress.completed.join() !== execution.completed?.join()) {
      fail('The saved GTN turn events do not match the recorded execution progress.');
    }
  }
  const file = path.join(folder, 'work/notebook.md');
  const notebook = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const sliced = target.gtn && execution.status !== 'complete';
  const part = sliced
    ? { ...route, notebook: [], turns: route.turns.slice(0, turns.length) }
    : until
      ? { ...route, notebook: [], turns: route.turns.slice(0, route.turns.findIndex(({ id }) => id === until) + 1) }
      : route;
  const accountFile = fs.readFileSync(path.join(folder, 'account'), 'utf8');
  const state = path.join(folder, 'state.json');
  const hasState = fs.existsSync(state);
  if (regrading && !sliced && !hasState) fail('GTN regrading needs the state.json captured during execution.');
  const from = hasState ? ['--state', state] : ['--account', accountFile, '--save', state];
  const account = readJson(accountFile);
  const clean = (text) => redact(text, account, os.homedir());
  if (!regrading) {
    fs.writeFileSync(path.join(folder, 'transcript.md'), clean(transcript(part, turns)));
    fs.writeFileSync(path.join(folder, 'notebook.md'), clean(notebook));
  }
  const galaxy = sliced || until ? { checks: [], checked: false } : gradeGalaxy(target, route, folder, from, regrading);
  if (target.gtn && original) {
    execution.galaxy_checked = galaxy.checked;
    writeJson(aboutFile, { ...about, until, execution });
  }
  const checkText = (checks) =>
    target.gtn
      ? checks.map(({ check, detail, passed }) => ({
          check: clean(check),
          detail: detail && clean(String(detail)),
          passed,
        }))
      : checks;
  const summary = {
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
      errors: target.gtn ? errors.map(clean) : errors,
    })),
    learning: checkText(checkLearning(part, turns, notebook)),
    galaxy: checkText(galaxy.checks),
  };
  if (target.gtn) {
    summary.execution = execution;
    if (galaxy.error) summary.galaxy_error = clean(galaxy.error);
    if (execution.status === 'interrupted') process.exitCode = 1;
    if (regrading) {
      summary.regrade = {
        date: new Date().toISOString(),
        fingerprint: execution.fingerprint,
        galaxy_checked: galaxy.checked,
      };
    }
  }
  report(folder, summary, regrading);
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

  async check(key) {
    let failed = 0;
    for (const candidate of key === undefined ? routeKeys(ROOT) : [key]) {
      const target = routeTarget(candidate);
      if (!target) {
        console.log(`ERROR ${candidate}: use a guide slug or gtn/<topic>/<name>`);
        failed++;
        continue;
      }
      const names = target.gtn ? ['guided'] : [];
      if (!target.gtn && fs.statSync(target.folder, { throwIfNoEntry: false })?.isDirectory()) {
        names.push(
          ...fs
            .readdirSync(target.folder)
            .filter((file) => file.endsWith('.yml'))
            .map((file) => path.basename(file, '.yml'))
        );
      }
      if (key !== undefined && !names.length) {
        console.log(`ERROR ${target.folder}: no routes found`);
        failed++;
      }
      for (const name of names) {
        const { route, problems } = readRoute(ROOT, candidate, name);
        const file = path.join(target.folder, `${name}.yml`);
        const page = path.join(target.folder, `${name}.md`);
        if (!target.gtn && route && fs.existsSync(page)) {
          problems.push(...pageProblems(fs.readFileSync(page, 'utf8'), route));
        }
        for (const problem of problems) console.log(`ERROR ${file}: ${problem}`);
        if (!problems.length) console.log(`ok    ${file}`);
        failed += problems.length;
      }
    }
    const without = key === undefined ? withoutPage(ROOT) : [];
    if (without.length) console.log(`\nNo page for Orbit yet (skills/orbit-page): ${without.join(', ')}`);
    process.exitCode = failed ? 1 : 0;
  },

  async say(key, name = 'guided') {
    const { route } = goodRoute(key, name);
    for (const { id, says } of route.turns) console.log(`--- ${id}\n${says.trim()}\n`);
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

  async try(key, name = 'guided') {
    const { route } = goodRoute(key, name);
    if (!signedIn()) fail('Orbit has no ChatGPT login. Run: pnpm orbit login');
    const run = prepare(key.replaceAll('/', '.'), route.files);
    const { username, password, url } = run.account;
    console.log(
      `Galaxy: ${url}, user ${username}, password ${password}\nFolder: ${run.folder}/work\nMessages to send: pnpm orbit say ${key}${name === 'guided' ? '' : ` ${name}`}\n`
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

  async run(key, name = 'guided', { model, until } = {}) {
    const { target, route } = goodRoute(key, name);
    if (!signedIn()) fail('Orbit has no ChatGPT login. Run: pnpm orbit login');
    if (until && !route.turns.some(({ id }) => id === until)) fail(`The route has no turn ${until}`);
    const execution = target.gtn
      ? {
          status: 'interrupted',
          expected: route.turns.map(({ id }) => id),
          completed: [],
          requested_stop: until ?? null,
          galaxy_checked: false,
          fingerprint: gtnOrbitFingerprint(ROOT, key, route),
        }
      : null;
    const run = prepare(`${key.replaceAll('/', '.')}-${name}`, route.files);
    console.log(`Run ${run.folder}`);
    const turns = [];
    const { version, commit } = run.galaxy;
    const about = {
      guide: key,
      route: name,
      date: new Date().toISOString().slice(0, 10),
      orbit: ORBIT_VERSION,
      server: { version, commit },
      wording: wording(route),
      until: until ?? null,
    };
    const saveRun = () => {
      writeJson(path.join(run.folder, 'turns.json'), turns);
      writeJson(path.join(run.folder, 'about.json'), execution ? { ...about, execution } : about);
    };
    const saveAccount = () => fs.writeFileSync(path.join(run.folder, 'account'), run.accountFile, { mode: 0o600 });
    if (execution) {
      saveAccount();
      saveRun();
    }
    for (const wanted of route.turns) {
      const { id } = wanted;
      const started = Date.now();
      const turn = joinSteps(id, await takeTurn(run, wanted, { model, first: !turns.length }));
      if (execution && !turn.said.length && !turn.errors.length) turn.errors.push('Orbit returned no answer');
      turn.seconds = Math.round((Date.now() - started) / 1000);
      turns.push(turn);
      console.log(
        `${id}: ${turn.seconds} s, ${turn.steps.length} messages, ${turn.calls.length} calls${turn.declined.length ? `, declined ${turn.declined.length}` : ''}${turn.errors.length ? `, ERROR ${turn.errors.join('. ')}` : ''}`
      );
      if (execution) {
        Object.assign(execution, gtnProgress(execution, turns));
        saveRun();
      }
      // Without an answer the next message makes no sense
      if (turn.errors.length || id === until) break;
    }
    if (!execution) {
      about.date = new Date().toISOString().slice(0, 10);
      saveAccount();
      saveRun();
    }
    gradeRun(run.folder, true);
  },

  async grade(folder) {
    gradeRun(folder);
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
