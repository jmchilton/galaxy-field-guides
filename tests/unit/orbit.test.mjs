import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import {
  checkLearning,
  containerArgs,
  readEvents,
  readRoute,
  redact,
  transcript,
  turnArgs,
  withoutSkipped,
} from '../../scripts/lib/orbit.mjs';

const ROUTE = {
  guide: 'yeast',
  summary: 'A short one',
  turns: [
    { id: 'look', says: 'Look at the samples.', teaches: ['Check the samples'], only_looks: true },
    { id: 'run', says: 'Run it.', look: [{ what: 'counts the genes', has: '\\b14\\b', lacks: 'PHO84' }] },
  ],
  not_taught: [{ objective: 'Click a button', why: 'Orbit has none' }],
  notebook: [{ what: 'has the limits', has: 'conclude' }],
  galaxy: { grade: true },
};

/** A repository with one guide and one route, changed by `edit`. */
function problemsOf(edit = () => {}, name = 'guided') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-'));
  const route = structuredClone(ROUTE);
  edit(route);
  fs.mkdirSync(path.join(root, 'orbit/yeast'), { recursive: true });
  fs.mkdirSync(path.join(root, 'content/guides/yeast'), { recursive: true });
  fs.writeFileSync(path.join(root, `orbit/yeast/${name}.yml`), stringify(route));
  const objectives = stringify({ objectives: ['Check the samples', 'Click a button'] });
  fs.writeFileSync(path.join(root, 'content/guides/yeast/index.md'), `---\n${objectives}---\n\nText\n`);
  const { problems } = readRoute(root, 'yeast', name);
  fs.rmSync(root, { recursive: true });
  return problems.join('\n');
}

describe('a route', () => {
  it('is fine as it is', () => expect(problemsOf()).toBe(''));

  it.each([
    ['leaves out an objective', (r) => (r.turns[0].teaches = []), 'no turn teaches the objective "Check the samples"'],
    ['teaches one that the guide lacks', (r) => (r.turns[1].teaches = ['Fly']), 'the guide has no objective "Fly"'],
    ['teaches what it says it cannot', (r) => (r.turns[1].teaches = ['Click a button']), 'taught and not taught'],
    ['needs a file that is not there', (r) => (r.files = ['content/none.xlsx']), 'no content/none.xlsx'],
    ['has a turn twice', (r) => (r.turns[1].id = 'look'), 'look is there twice'],
    ['belongs to another guide', (r) => (r.guide = 'phage'), 'guide: is phage'],
    ['has a broken pattern', (r) => (r.turns[1].look[0].has = '('), 'turns.1.look.0.has'],
    ['looks for nothing', (r) => (r.turns[1].look = [{ what: 'x' }]), 'give "has", "lacks" or both'],
    ['has a misspelled field', (r) => (r.turns[1].loook = []), 'loook'],
  ])('is refused if it %s', (_, edit, message) => expect(problemsOf(edit)).toContain(message));

  it('needs all objectives only if it is the guided one', () => {
    expect(problemsOf((r) => (r.turns[0].teaches = []), 'trap')).toBe('');
  });
});

const EVENTS = [
  { type: 'tool_execution_start', toolCallId: '1', toolName: 'run_tool', args: { tool_id: 'cat1' } },
  { type: 'tool_execution_update', toolCallId: '1', partialResult: { content: [{ type: 'text', text: 'secret' }] } },
  { type: 'tool_execution_end', toolCallId: '1', isError: true, result: { content: [{ type: 'text', text: 'no' }] } },
  {
    type: 'turn_end',
    message: {
      ...{ role: 'assistant', provider: 'openai-codex', model: 'm', stopReason: 'stop', usage: { totalTokens: 5 } },
      content: [
        { type: 'thinking', thinking: 'hm' },
        { type: 'text', text: 'There are 14 genes.' },
      ],
    },
  },
];
const lines = (events) => events.map((event) => JSON.stringify(event)).join('\n');

describe('the events of a turn', () => {
  it('give the answer, the calls and the model, without the progress lines', () => {
    expect(readEvents(`banner\n${lines(EVENTS)}\n{broken`)).toEqual({
      said: ['There are 14 genes.'],
      calls: [{ tool: 'run_tool', input: { tool_id: 'cat1' }, failed: true, result: 'no' }],
      ...{ errors: [], models: ['openai-codex/m'], unread: 1, tokens: 5 },
    });
  });

  it('show when the model failed', () => {
    const message = { role: 'assistant', content: [], stopReason: 'error', errorMessage: 'usage limit' };
    expect(readEvents(lines([{ type: 'turn_end', message }])).errors).toEqual(['usage limit']);
  });
});

describe('the learning checks', () => {
  const answer = (id, text, calls = []) => ({ id, said: text ? [text] : [], calls, errors: [] });
  const failed = (turns, notebook = 'What we can conclude') =>
    checkLearning(
      { ...ROUTE, turns: ROUTE.turns.map((turn) => ({ look: [], only_looks: false, ...turn })) },
      turns,
      notebook
    )
      .filter(({ passed }) => !passed)
      .map(({ check }) => check);
  const good = [answer('look', 'Four samples.', [{ tool: 'get_histories' }]), answer('run', 'There are 14 genes.')];

  it('pass for a good conversation', () => expect(failed(good)).toEqual([]));

  it.each([
    ['a wrong number', [good[0], answer('run', 'There are 140 genes.')], ['run: counts the genes']],
    ['an answer given away too early', [good[0], answer('run', '14, such as PHO84')], ['run: counts the genes']],
    [
      'a job started too early',
      [answer('look', 'Done.', [{ tool: 'run_tool' }]), good[1]],
      ['look: changes nothing in Galaxy'],
    ],
    ['a turn that never ran', [good[0]], ['run: Orbit answered', 'run: counts the genes']],
    ['silence', [good[0], answer('run', '')], ['run: Orbit answered', 'run: counts the genes']],
  ])('notice %s', (_, turns, names) => expect(failed(turns)).toEqual(names));

  it('notice an empty notebook', () => expect(failed(good, '')).toEqual(['notebook: has the limits']));
});

it('a skipped check has to exist', () => {
  const checks = [{ check: 'a' }, { check: 'b' }];
  expect(withoutSkipped(checks, [{ check: 'a', why: 'x' }])).toEqual([{ check: 'b' }]);
  expect(() => withoutSkipped(checks, [{ check: 'c', why: 'x' }])).toThrow('no check called "c"');
});

describe('the container', () => {
  const args = containerArgs({ name: 'n', folder: '/runs/1', agent: '/agent', user: '1000:1000', orbit: ['x'] });

  it('sees only the folders of its run and the login', () => {
    const mounts = args.filter((_, i) => args[i - 1] === '-v').map((mount) => mount.split(':')[0]);
    expect(mounts).toEqual(['/runs/1/work', '/runs/1/sessions', '/runs/1/orbit', '/agent']);
  });

  it('gets the key by name, so that it is in no command line', () => {
    expect(args[args.indexOf('GALAXY_API_KEY') - 1]).toBe('-e');
    expect(args.join(' ')).not.toMatch(/GALAXY_API_KEY=/);
  });

  it('asks no questions only in a run without a person', () => {
    expect(args.join(' ')).not.toContain('bypass');
    expect(turnArgs({ says: '- Run it', first: false }).join(' ')).toMatch(
      /bypass-permissions --continue -- - Run it$/
    );
    expect(turnArgs({ says: 'a', first: true })).not.toContain('--continue');
  });
});

it('the transcript has the conversation, and no account', () => {
  const account = { api_key: 'k3y', password: 'pw!', email: 'a@example.org', username: 'orbit-1', user_id: 'u1' };
  const call = {
    tool: 'bash',
    input: { command: 'curl -H k3y' },
    failed: false,
    result: '```\na@example.org in /home/me/x',
  };
  const text = redact(
    transcript(ROUTE, [{ id: 'look', said: ['Fine.'], calls: [call], errors: [] }]),
    account,
    '/home/me'
  );
  expect(text).toContain('Look at the samples.');
  expect(text).toContain('curl -H <api_key>');
  expect(text).toContain('````text\n```\n<email> in ~/x\n````');
  expect(text).not.toMatch(/k3y|example\.org|\/home\/me|## run/);
});
