/** The parts of an Orbit run that need no server: routes, the container's settings, the transcript and its checks. */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { routeSchema } from '../../schemas/orbit.mjs';

export const ORBIT_VERSION = '0.9.1';
export const IMAGE = `field-guides-orbit:${ORBIT_VERSION}`;
/** Orbit's tools that change something in Galaxy. */
const CHANGES = /^(create_|update_|delete_|run_|invoke_|import_|upload_|revert_|cancel_|galaxy_upload|notebook_push)/;

/** Reads orbit/<slug>/<name>.yml and compares it with its guide. Returns { route, problems }. */
export function readRoute(root, slug, name = 'guided') {
  const file = path.join(root, 'orbit', slug, `${name}.yml`);
  if (!fs.existsSync(file)) return { route: null, problems: [`${file} doesn't exist`] };
  const parsed = routeSchema.safeParse(parse(fs.readFileSync(file, 'utf8')));
  if (!parsed.success) {
    return { route: null, problems: parsed.error.issues.map(({ path: at, message }) => `${at.join('.')}: ${message}`) };
  }
  const route = parsed.data;
  const problems = [];
  if (route.guide !== slug) problems.push(`guide: is ${route.guide}, but the folder is ${slug}`);
  const page = path.join(root, 'content/guides', slug, 'index.md');
  if (!fs.existsSync(page)) return { route, problems: [...problems, `there is no guide ${slug}`] };
  const { objectives = [] } = parse(fs.readFileSync(page, 'utf8').split(/^---$/m)[1]);
  problems.push(...objectiveProblems(route, objectives, name === 'guided'));
  for (const wanted of route.files) if (!fs.existsSync(path.join(root, wanted))) problems.push(`files: no ${wanted}`);
  const ids = route.turns.map(({ id }) => id);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) problems.push(`turns: ${id} is there twice`);
  return { route, problems };
}

/** Guides that nobody can do with Orbit yet, because orbit/<slug>/guided.md is missing. */
export function withoutPage(root) {
  const guides = path.join(root, 'content/guides');
  return fs
    .readdirSync(guides)
    .filter((slug) => fs.existsSync(path.join(guides, slug, 'index.md')))
    .filter((slug) => !fs.existsSync(path.join(root, 'orbit', slug, 'guided.md')));
}

/** The guided route has to teach what the guide teaches, or say why it can't. */
export function objectiveProblems(route, objectives, complete) {
  const taught = route.turns.flatMap(({ teaches }) => teaches);
  const excused = route.not_taught.map(({ objective }) => objective);
  const unknown = [...taught, ...excused].filter((name) => !objectives.includes(name));
  const missing = objectives.filter((name) => !taught.includes(name) && !excused.includes(name));
  return [
    ...[...new Set(unknown)].map((name) => `the guide has no objective "${name}"`),
    ...(complete ? missing.map((name) => `no turn teaches the objective "${name}"`) : []),
    ...excused.filter((name) => taught.includes(name)).map((name) => `"${name}" is taught and not taught`),
  ];
}

/**
 * Arguments for `docker run`. The key isn't among them, because other users can read a command line: `-e NAME` takes
 * the value from our own environment.
 */
export function containerArgs({ name, folder, agent, user, interactive = false, env = {}, orbit = [] }) {
  return [
    ...['run', '--rm', '--init', '--name', name],
    // Galaxy listens only on this machine's own address
    ...['--network', 'host', '--memory', '3g', '--cpus', '2', '--pids-limit', '512'],
    ...['--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--user', user],
    ...(interactive ? ['-it'] : []),
    ...['-v', `${folder}/work:/work`, '-v', `${folder}/sessions:/sessions`, '-v', `${folder}/orbit:/home/node/.orbit`],
    ...['-v', `${agent}:/home/node/.pi/agent`],
    ...['-e', 'HOME=/home/node', '-e', 'GALAXY_URL', '-e', 'GALAXY_API_KEY'],
    // Nothing about these runs leaves the machine, apart from what the model has to read
    ...['-e', 'ORBIT_LESSONS=off', '-e', 'ORBIT_OBSERVATIONS=off', '-e', 'ORBIT_NO_UPDATE_CHECK=1'],
    ...['-e', 'PI_TELEMETRY=0', '-e', 'PI_SKIP_VERSION_CHECK=1'],
    ...Object.entries(env).flatMap(([key, value]) => ['-e', `${key}=${value}`]),
    IMAGE,
    ...['--session-dir', '/sessions'],
    ...orbit,
  ];
}

/** Orbit's arguments for one turn without a person. Only the container makes it safe to answer no questions. */
export const turnArgs = ({ messages, model, first }) => [
  ...['--mode', 'json', '--dangerously-bypass-permissions'],
  ...(model ? ['--model', model] : []),
  ...(first ? [] : ['--continue']),
  ...['--', ...messages],
];

const leaves = (value) => (value && typeof value === 'object' ? Object.values(value).flatMap(leaves) : [String(value)]);

/** The runs that Orbit proposed in these calls. A later proposal for the same data replaces an earlier one. */
export function proposals(calls) {
  const found = new Map();
  for (const { tool, input, failed, result } of calls) {
    const id = tool === 'loom_propose' && !failed && result.match(/^Proposed (prop-[\w-]+)/)?.[1];
    if (!id) continue;
    const { target = {}, label = '', inputs = [], overrides = [] } = input;
    found.delete(`${target.id} ${JSON.stringify(inputs)}`);
    found.set(`${target.id} ${JSON.stringify(inputs)}`, {
      id,
      name: [target.kind, target.id, label].filter(Boolean).join(' '),
      values: overrides.flatMap(({ value }) => leaves(value)),
    });
  }
  return [...found.values()];
}

/** Why the learner doesn't approve a proposal, or nothing if it is what they asked for. */
export function objection(approves, { name, values }) {
  const asked = approves.filter(({ run }) => new RegExp(run, 'i').test(name));
  if (!asked.length) return `You proposed "${name}", and I didn't ask for that`;
  const missing = asked.map((entry) => entry.values.filter((value) => !values.includes(value)));
  if (missing.some((list) => !list.length)) return '';
  return `You proposed "${name}" without ${missing[0].join(', ')}. It has ${values.join(', ') || 'no settings'}`;
}

/**
 * What approving means here. With a person at the terminal, Orbit follows /approve with this very note to its model
 * (approvedRunPrompt in its proposal-commands.ts). With --mode json it leaves that to the next message, and the model
 * can't see the approval otherwise.
 */
export const approve = (ids) => [
  ...ids.map((id) => `/approve ${id} --yes`),
  ...ids.map(
    (id) =>
      `[Orbit approval] The user approved ${id}. Submit exactly that run now with the Galaxy tools, then record it with galaxy_job_record (or galaxy_invocation_record for a workflow), passing proposalId: "${id}".`
  ),
];

/** What went wrong after an approval: Orbit's log (activity.jsonl) must have it, and Orbit must have started a run. */
export function notStarted(ids, log, calls) {
  const events = log
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const known = (id) => events.some(({ kind, payload }) => kind === 'proposal.approved' && payload.proposal_id === id);
  const refused = ids.filter((id) => !known(id));
  if (refused.length) return `Orbit didn't accept the approval of ${refused.join(', ')}`;
  const runs = calls.filter(({ tool, failed }) => /^(run_|invoke_)/.test(tool) && !failed).length;
  return runs < ids.length ? `Orbit started ${runs} of ${ids.length} approved runs` : '';
}

/** A person who is offered the wrong run says so, and goes on. */
export const decline = (reasons) =>
  `I don't approve this. ${reasons.join('. ')}. If I asked for this run, propose it again with my settings. If not, leave it out and finish what I asked you.`;

/** What the learner says when Orbit has handed back and Galaxy is done. */
export const FINISHED = 'Galaxy has finished. Go on with what I asked you.';

/** One turn from its steps: [{ learner, …readEvents() }] */
export function joinSteps(id, steps) {
  const all = (key) => steps.flatMap((step) => step[key]);
  const sum = (key) => steps.reduce((total, step) => total + step[key], 0);
  return {
    ...{ id, steps, said: all('said'), calls: all('calls'), errors: all('errors') },
    ...{
      declined: steps.flatMap(({ declined = [] }) => declined),
      models: [...new Set(all('models'))],
      unread: sum('unread'),
      tokens: sum('tokens'),
    },
  };
}

const textOf = (content) =>
  typeof content === 'string'
    ? content
    : (content ?? [])
        .filter(({ type }) => type === 'text')
        .map(({ text }) => text)
        .join('\n');

/** What happened in one turn, from the lines that Orbit prints with --mode json. */
export function readEvents(output) {
  const turn = { said: [], calls: [], errors: [], models: [], unread: 0, tokens: 0 };
  const calls = new Map();
  for (const line of output.split('\n').filter((line) => line.trim().startsWith('{'))) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      turn.unread += 1;
      continue;
    }
    if (event.type === 'tool_execution_start') {
      const call = { tool: event.toolName, input: event.args ?? {}, failed: null, result: '' };
      calls.set(event.toolCallId, call);
      turn.calls.push(call);
    } else if (event.type === 'tool_execution_end') {
      const call = calls.get(event.toolCallId);
      if (call) Object.assign(call, { failed: Boolean(event.isError), result: textOf(event.result?.content) });
    } else if (event.type === 'turn_end' && event.message?.role === 'assistant') {
      const { content, usage, provider, model, stopReason, errorMessage } = event.message;
      const said = textOf(content).trim();
      if (said) turn.said.push(said);
      if (stopReason === 'error' || stopReason === 'aborted') turn.errors.push(errorMessage ?? stopReason);
      if (model && !turn.models.includes(`${provider}/${model}`)) turn.models.push(`${provider}/${model}`);
      turn.tokens += usage?.totalTokens ?? 0;
    }
  }
  return turn;
}

function lookAt(name, entries, text) {
  return entries.map(({ what, has, lacks }) => {
    const missing = has && !new RegExp(has, 'i').test(text);
    const found = lacks && text.match(new RegExp(lacks, 'i'));
    const detail = missing ? `nothing fits ${has}` : found ? `it says "${found[0]}"` : '';
    return { check: `${name}: ${what}`, passed: Boolean(text) && !detail, detail: text ? detail : 'it is empty' };
  });
}

/**
 * A learner reads a result only when it is green, so wait until nothing of this account is running, for as long as
 * the turn allows. `get` asks Galaxy's API.
 * `looked` is when Orbit last used a tool that can ask Galaxy.
 * Returns 'finished' if a job has changed since then, so that Orbit can't know its end, 'late' if one is still running,
 * and otherwise 'idle'.
 */
export async function untilQuiet(get, looked, minutes, pause = 3000) {
  const busy = ['new', 'resubmitted', 'upload', 'waiting', 'queued', 'running']
    .map((state) => `state=${state}`)
    .join('&');
  const end = Date.now() + minutes * 60_000;
  for (let quiet = 0; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, pause))) {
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
 * Whether a line that Orbit prints ends a tool that can have looked at Galaxy. Three tools only touch Orbit's own files,
 * and so do shell commands that name neither Galaxy nor an address, such as a search in its notebook. `local` remembers
 * those from the line that starts them. In doubt the answer is no: then Orbit hears once more that Galaxy has finished.
 */
export function mayHaveAskedGalaxy(line, local = new Set()) {
  if (line.startsWith('{"type":"tool_execution_start"')) {
    const { toolCallId, toolName, args } = JSON.parse(line);
    if (toolName === 'bash' && !/galaxy|api|http|curl/i.test(args?.command ?? '')) local.add(toolCallId);
    return false;
  }
  if (!line.startsWith('{"type":"tool_execution_end"')) return false;
  const [, id] = line.match(/"toolCallId":"([^"]+)"/) ?? [];
  const [, tool] = line.match(/"toolName":"([^"]+)"/) ?? [];
  return !['read', 'write', 'edit'].includes(tool) && !local.has(id);
}

/** Did the learner get what the route promises? turns: [{ id, …readEvents() }]. A turn that didn't run fails. */
export function checkLearning(route, turns, notebook) {
  const results = route.turns.flatMap(({ id, look, only_looks }) => {
    const turn = turns.find((ran) => ran.id === id);
    const checks = [
      { check: `${id}: Orbit answered`, passed: Boolean(turn?.said.length && !turn.errors.length) },
      ...lookAt(id, look, turn?.said.join('\n\n') ?? ''),
    ];
    if (only_looks) {
      const changed = (turn?.calls ?? []).filter(({ tool }) => CHANGES.test(tool)).map(({ tool }) => tool);
      checks.push({
        check: `${id}: changes nothing in Galaxy`,
        passed: Boolean(turn) && !changed.length,
        detail: changed.join(', '),
      });
    }
    return checks;
  });
  return [...results, ...lookAt('notebook', route.notebook, notebook ?? '')];
}

/** Drops the checks that a route calls meaningless. One that doesn't exist is an error: it was renamed or misspelled. */
export function withoutSkipped(checks, skip) {
  const unknown = skip.filter(({ check }) => !checks.some((found) => found.check === check));
  if (unknown.length) throw new Error(`The checker has no check called "${unknown[0].check}"`);
  return checks.filter(({ check }) => !skip.some((entry) => entry.check === check));
}

/** Takes the account's secrets and this machine's folders out of text that goes into Git. */
export function redact(text, account, home) {
  let clean = text;
  for (const name of ['api_key', 'password', 'email', 'username', 'user_id']) {
    if (account?.[name]) clean = clean.replaceAll(account[name], `<${name}>`);
  }
  return home ? clean.replaceAll(home, '~') : clean;
}

const short = (text, limit) =>
  text.length > limit ? `${text.slice(0, limit)}\n… ${text.length - limit} more characters` : text;
/** A fence that is longer than any in the text. */
const fenced = (text) => {
  const longest = Math.max(2, ...[...text.matchAll(/`{3,}/g)].map(([ticks]) => ticks.length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}text\n${text}\n${fence}`;
};

/** The conversation as Markdown: what the learner said, each call with the start of its answer, and what Orbit said. */
export function transcript(route, turns) {
  const parts = [`# ${route.guide}: conversation with Orbit`];
  for (const { id, says, by_hand } of route.turns) {
    const turn = turns.find((ran) => ran.id === id);
    if (!turn) continue;
    parts.push(`## ${id}`);
    if (by_hand) {
      const { tool, result, why } = by_hand;
      parts.push(`**Learner, in Galaxy:** runs \`${tool}\` by hand and calls the result \`${result}\`. ${why}`);
    }
    for (const step of turn.steps ?? [{ ...turn, learner: says }]) {
      parts.push(`**Learner**`, step.learner.trim());
      for (const { tool, input, failed, result } of step.calls) {
        const wrote = typeof input.command === 'string' ? input.command : JSON.stringify(input, null, 1);
        parts.push(
          `<details><summary>${tool}${failed ? ' (failed)' : ''}</summary>`,
          fenced(short(wrote, 4000)),
          fenced(short(result, 1500)),
          '</details>'
        );
      }
      parts.push('**Orbit**', ...step.said, ...step.errors.map((error) => `**Error:** ${error}`));
    }
  }
  return `${parts.join('\n\n')}\n`;
}
