import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import {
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
  untilQuiet,
  withoutPage,
  withoutSkipped,
} from '../../scripts/lib/orbit.mjs';
import { copyLabel } from '../../src/components/guide/copy-label.mjs';
import { orbitRuns, pageProblems, withMessages, wording } from '../../src/lib/orbit.mjs';
import remarkFieldGuide from '../../src/markdown/remark-field-guide.mjs';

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

it.each([
  ['bash', true],
  ['get_history_contents', true],
  // Orbit wrote in its notebook while an import finished, and was then not told about the end
  ['edit', false],
  ['read', false],
])('a call of %s may have asked Galaxy: %s', (toolName, asked) => {
  const line = (type) => JSON.stringify({ type, toolCallId: 'c1', toolName, result: {} });
  expect(mayHaveAskedGalaxy(line('tool_execution_end'))).toBe(asked);
  expect(mayHaveAskedGalaxy(line('tool_execution_start'))).toBe(false);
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

describe('a proposed run', () => {
  const propose = (id, values, { failed = false, result = `Proposed prop-${id}. Show the user` } = {}) => ({
    ...{ tool: 'loom_propose', failed, result },
    input: {
      label: 'Compare',
      target: { kind: 'workflow', id: 'w1' },
      inputs: [{ slot: '0', src: 'hdca', id: 'c1' }],
      overrides: values.map((value, i) => ({ param: String(i), value, rationale: 'instead of mut' })),
    },
  });
  const approves = [{ run: '^workflow', values: ['wt', '0.1', 'true'] }];
  const judged = (...calls) => proposals(calls).map((proposal) => [proposal.id, objection(approves, proposal)]);

  it('is approved with the settings that the learner gave, also inside others', () => {
    expect(judged(propose('a', ['wt', 0.1, { header: [true] }]))).toEqual([['prop-a', '']]);
  });

  it('is not approved with another value, even if the right one is in its explanation', () => {
    const [[, why]] = judged(propose('a', ['mut', 0.1, true]));
    expect(why).toContain('without wt');
  });

  it('is not approved if nobody asked for it', () => {
    expect(objection([{ run: 'Filter1', values: [] }], proposals([propose('a', [])])[0])).toContain("didn't ask for");
    expect(objection([], proposals([propose('a', [])])[0])).toContain("didn't ask for");
  });

  it('is declined with the reason', () => {
    expect(decline([objection([], proposals([propose('a', [])])[0])])).toMatch(/don't approve.*w1.*didn't ask.*finish/);
  });

  it('replaces an earlier one for the same data, and a refused one is none', () => {
    const refused = propose('c', [], { failed: true, result: 'Not proposed' });
    expect(judged(propose('a', ['mut', 0.1, true]), propose('b', ['wt', 0.1, true]), refused)).toEqual([
      ['prop-b', ''],
    ]);
  });
});

describe('an approval', () => {
  const log = `${JSON.stringify({ kind: 'proposal.approved', payload: { proposal_id: 'prop-a' } })}\n`;
  const started = { tool: 'run_tool', failed: false };

  it('names the run to Orbit and to its model', () => {
    const [command, note] = approve(['prop-a']);
    expect(command).toBe('/approve prop-a --yes');
    expect(note).toContain('proposalId: "prop-a"');
  });

  it('is fine if Orbit recorded it and started the run', () => expect(notStarted(['prop-a'], log, [started])).toBe(''));

  it.each([
    ['Orbit did not record it', ['prop-b'], [started], "didn't accept the approval of prop-b"],
    ['nothing was started', ['prop-a'], [{ tool: 'read', failed: false }], 'started 0 of 1'],
    ['the start failed', ['prop-a'], [{ tool: 'invoke_workflow', failed: true }], 'started 0 of 1'],
  ])('is an error if %s', (_, ids, calls, message) => expect(notStarted(ids, log, calls)).toContain(message));
});

it('the steps of a turn count together, and the transcript shows each', () => {
  const step = (learner, said) => ({ ...readEvents(lines(EVENTS)), learner, said: [said] });
  const turn = joinSteps('run', [step('Run it.', 'May I?'), step('/approve prop-a --yes', '14 genes')]);
  expect(turn).toMatchObject({ said: ['May I?', '14 genes'], tokens: 10, models: ['openai-codex/m'] });
  expect(turn.calls).toHaveLength(2);
  expect(transcript(ROUTE, [turn])).toMatch(/Run it\.[\s\S]*May I\?[\s\S]*\/approve prop-a --yes[\s\S]*14 genes/);
});

it('the transcript says what the learner did by hand', () => {
  const by_hand = { tool: 'Show beginning1', result: 'Top 20 genes', why: "Orbit can't." };
  const route = { ...ROUTE, turns: [{ ...ROUTE.turns[0], by_hand }] };
  const text = transcript(route, [{ id: 'look', said: ['Fine.'], calls: [], errors: [] }]);
  expect(text).toContain("runs `Show beginning1` by hand and calls the result `Top 20 genes`. Orbit can't.");
});

it('a skipped check has to exist', () => {
  const checks = [{ check: 'a' }, { check: 'b' }];
  expect(withoutSkipped(checks, [{ check: 'a', why: 'x' }])).toEqual([{ check: 'b' }]);
  expect(() => withoutSkipped(checks, [{ check: 'c', why: 'x' }])).toThrow('no check called "c"');
});

/** Which shell commands of Orbit count as a look at Galaxy */
it.each([
  // Orbit imported two files again, then searched its notebook while they arrived, and was not told about the end
  ["grep -A9 -E '^job_id: (1b4c|df07)' /work/notebook.md | wc -l", false],
  ['curl -s "$GALAXY_URL/api/histories"', true],
  ['python3 - <<PY\nfrom fetch import api\nprint(api("histories"))\nPY', true],
])('the shell command %j may have asked Galaxy: %s', (command, asked) => {
  const local = new Set();
  const call = { toolCallId: 'c1', toolName: 'bash' };
  const looked = (line) => mayHaveAskedGalaxy(JSON.stringify(line), local);
  expect(looked({ type: 'tool_execution_start', ...call, args: { command } })).toBe(false);
  expect(looked({ type: 'tool_execution_end', ...call, result: {} })).toBe(asked);
  // Another call isn't affected
  expect(looked({ type: 'tool_execution_end', ...call, toolCallId: 'c2', result: {} })).toBe(true);
});

describe('waiting for Galaxy', () => {
  const at = Date.parse('2026-12-29T04:00:00Z');
  /** Answers like Galaxy's API: busy for the first `looks` looks, and the last job changed at 04:00. */
  const galaxy = (looks) => {
    let seen = 0;
    return async (where) => {
      if (where.includes('order_by')) return [{ update_time: '2026-12-29T04:00:00' }];
      return where.startsWith('jobs') && ++seen <= looks ? [{}] : [];
    };
  };

  it('says whether a job ended after Orbit last looked', async () => {
    expect(await untilQuiet(galaxy(3), at - 1, 1, 0)).toBe('finished');
    expect(await untilQuiet(galaxy(3), at, 1, 0)).toBe('idle');
  });

  it('waits as long as the turn allows, and no longer', async () => {
    // Sixty looks of 5 ms are too many for 100 ms, and few enough for a minute
    expect(await untilQuiet(galaxy(60), at, 0.1 / 60, 5)).toBe('late');
    expect(await untilQuiet(galaxy(60), at, 1, 5)).toBe('idle');
  });

  it('goes on after Galaxy froze', async () => {
    const answers = galaxy(0);
    let first = true;
    const frozen = async (where) => {
      if (first) throw new Error((first = false));
      return answers(where);
    };
    expect(await untilQuiet(frozen, at, 1, 0)).toBe('idle');
  });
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
    expect(turnArgs({ messages: ['- Run it'], first: false }).join(' ')).toMatch(
      /bypass-permissions --continue -- - Run it$/
    );
    expect(turnArgs({ messages: ['a'], first: true })).not.toContain('--continue');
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

describe('the page for readers', () => {
  it('is missed when a guide has none', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-pages-'));
    const write = (file) => {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), '');
    };
    ['with', 'route-only', 'neither'].forEach((slug) => write(`content/guides/${slug}/index.md`));
    write('content/guides/not-a-guide/notes.txt');
    ['with/guided.md', 'with/guided.yml', 'route-only/guided.yml'].forEach((file) => write(`orbit/${file}`));
    expect(withoutPage(root).sort()).toEqual(['neither', 'route-only']);
    fs.rmSync(root, { recursive: true });
  });

  const route = { ...ROUTE, turns: [...ROUTE.turns, { id: 'end', says: 'Look:\n\n```\na\tb\n```\n' }] };
  const fence = (id, indent = '') => `${indent}\`\`\`orbit\n${indent}${id}\n${indent}\`\`\``;

  it('shows every message once, in the order that was tested', () => {
    const page = (...ids) => ids.map((id) => fence(id)).join('\n\n');
    expect(pageProblems(page('look', 'run', 'end'), route)).toEqual([]);
    for (const ids of [
      ['look', 'run'],
      ['run', 'look', 'end'],
      ['look', 'run', 'run', 'end'],
      ['look', 'run', 'ends'],
      [],
    ])
      expect(pageProblems(page(...ids), route), ids.join()).toHaveLength(1);
  });

  it('gives every column of a table a name', () => {
    const page = (header, indent = '') =>
      [
        ...['look', 'run', 'end'].map((id) => fence(id)),
        `${indent}${header}\n${indent}|---|--:|\n${indent}| a | |`,
      ].join('\n\n');
    expect(pageProblems(page('| Gene | Count |'), route)).toEqual([]);
    for (const [header, indent] of [['| | Count |'], ['| Gene |  |'], ['| | Count |', '> > ']])
      expect(pageProblems(page(header, indent), route)).toEqual([`a column has no name in the table ${header}`]);
  });

  it('puts in the words of the route, also inside a box', () => {
    expect(withMessages(`A\n\n${fence('look')}\n\nB`, route)).toBe(
      'A\n\n<p class="fg-say" data-copy-context="Orbit message 1, look">Say to Orbit</p>\n\n````text\nLook at the samples.\n````\n\nB'
    );
    expect(withMessages(fence('end', '> '), route)).toBe(
      '> <p class="fg-say" data-copy-context="Orbit message 3, end">Say to Orbit</p>\n>\n> ````text\n> Look:\n>\n> ```\n> a\tb\n> ```\n> ````'
    );
    expect(() => withMessages(fence('gone'), route)).toThrow('no message gone');
  });

  it('gives the real Evo2 prompts and receipt distinct names and prints the workflow address', async () => {
    const read = (file) => fs.readFileSync(new URL('../../orbit/evo2-finetuning/' + file, import.meta.url), 'utf8');
    const page = matter(read('guided.md'));
    const body = withMessages(page.content, parse(read('guided.yml')));
    const renderer = await createMarkdownProcessor({
      syntaxHighlight: false,
      remarkPlugins: [
        [
          remarkFieldGuide,
          {
            sitePath: (url) => '/preview' + url,
            siteUrl: 'https://example.test/preview',
          },
        ],
      ],
    });
    const { code } = await renderer.render(body);
    const tree = unified().use(rehypeParse, { fragment: true }).parse(code);
    const labels = [];
    visit(tree, { tagName: 'pre' }, (_, index, parent) => {
      const before = parent.children.slice(0, index).findLast(({ type }) => type === 'element');
      const label = copyLabel({
        closest: () => null,
        previousElementSibling: { getAttribute: () => before?.properties.dataCopyContext ?? null },
      });
      labels.push('Copy ' + label);
    });
    expect(labels).toHaveLength(8);
    expect(new Set(labels).size).toBe(8);
    expect(labels).toContain('Copy Orbit message 1, plan');
    expect(labels).toContain('Copy Orbit message 7, limits');
    expect(labels).toContain('Copy the saved reader receipt');

    const address = '/preview/guides/evo2-finetuning/files/evo2-finetuning.gxwf.yml';
    expect(code).toContain(
      '<a href="' + address + '" data-address="https://example.test' + address + '">companion workflow</a>'
    );
    expect(code).toContain('<a href="/preview/guides/evo2-finetuning/">click-by-click Evo2 guide</a>');
  });

  it('keeps the copy name for a numbered step and unmarked text', () => {
    const preceding = { getAttribute: () => 'Orbit message 1, plan' };
    expect(copyLabel({ closest: () => ({ id: 's2.1' }), previousElementSibling: preceding })).toBe(
      'the text in step 2.1'
    );
    expect(copyLabel({ closest: () => null, previousElementSibling: null })).toBe('the text below');
  });

  it('knows whether a run used the messages of today', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-'));
    const save = (id, result) => {
      fs.mkdirSync(path.join(dir, 'yeast/runs', id), { recursive: true });
      const turns = [
        { seconds: 90, tokens: 5 },
        { seconds: 45, tokens: 6 },
      ];
      const run = {
        route: 'guided',
        models: [],
        turns,
        learning: [{ passed: true }, { passed: false }],
        galaxy: [],
        ...result,
      };
      fs.writeFileSync(path.join(dir, 'yeast/runs', id, 'result.json'), JSON.stringify(run));
    };
    expect(orbitRuns('yeast', route, dir)).toEqual([]);
    save('2026-01-01', {});
    save('2026-01-02', { wording: wording(route), server: { version: '26.2' } });
    save('2026-01-03', { route: 'swapped-labels' });
    const runs = orbitRuns('yeast', route, dir);
    expect(runs.map(({ id, current, server }) => [id, current, server])).toEqual([
      ['2026-01-02', true, '26.2'],
      ['2026-01-01', false, null],
    ]);
    expect(runs[0]).toMatchObject({
      minutes: 2,
      tokens: 11,
      answers: { passed: 1, all: 2 },
      results: { passed: 0, all: 0 },
    });
    expect(wording({ turns: [{ says: 'Look at the samples, please.' }] })).not.toBe(wording(route));
    fs.rmSync(dir, { recursive: true });
  });
});
