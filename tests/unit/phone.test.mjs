import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { phoneSchema } from '../../schemas/phone.mjs';
import { phoneMarkdown, phoneProblems, phoneRuns, phoneWording } from '../../src/lib/phone.mjs';
import { readGuide } from '../../src/markdown/guide-syntax.mjs';

const BODY = `Clicking is easy. The panel on the right is your history.

## Do it

1. <a id="s1.1"></a>In the bar on the left, click **Click here**, then type \`click\`.
2. <a id="s1.2"></a>In the bar on the left, click **Next**. Then drag. Wait a bit. Now stop.
`;
const phone = (changes = {}) => phoneSchema.parse({ guide: 'yeast', draft: true, ...changes });
const made = (changes, body = BODY) => phoneMarkdown(body, phone(changes));

describe('the text for a phone', () => {
  it('says tap, but leaves labels and code alone', () => {
    const { markdown, problems } = made();
    expect(problems).toEqual([]);
    expect(markdown).toContain('Tapping is easy.');
    expect(markdown).toContain('tap **Click here**, then type `click`.');
  });

  it('changes words everywhere, in one step and outside the steps', () => {
    const { markdown, problems } = made({
      everywhere: [{ from: 'In the bar on the left', to: 'In the bar at the bottom' }],
      page: [{ from: 'The panel on the right', to: 'The page behind **History**' }],
      steps: { 's1.2': { swap: [{ from: 'Then drag.', through: 'Wait a bit. ', to: '' }] } },
    });
    expect(problems).toEqual([]);
    expect(markdown.match(/In the bar at the bottom, tap/g)).toHaveLength(2);
    expect(markdown).toContain('The page behind **History** is your history.');
    expect(markdown).toContain('tap **Next**. Now stop.');
  });

  it('lets the change for one step win over the one for all', () => {
    const { markdown, problems } = made({
      everywhere: [{ from: 'In the bar on the left', to: 'Below' }],
      steps: { 's1.2': { swap: [{ from: 'In the bar on the left, click', to: 'Swipe the bar and tap' }] } },
    });
    expect(problems).toEqual([]);
    expect(markdown).toContain('Below, tap **Click here**');
    expect(markdown).toContain('Swipe the bar and tap **Next**');
  });

  it.each([
    ['a step that is gone', { steps: { 's9.1': {} } }, 'no such step'],
    ['words that are gone', { steps: { 's1.1': { swap: [{ from: 'the old words', to: '' }] } } }, '0 times'],
    ['words that stand twice', { steps: { 's1.1': { swap: [{ from: 'click', to: '' }] } } }, '2 times'],
    [
      'an end that never comes',
      { steps: { 's1.1': { swap: [{ from: 'In the bar', through: 'Now stop.', to: '' }] } } },
      "doesn't follow",
    ],
    ['words for all steps that are gone', { everywhere: [{ from: 'the old words', to: '' }] }, 'no longer has'],
    ['words of a step, given for the page', { page: [{ from: 'Now stop.', to: '' }] }, '0 times'],
    [
      'two changes of the same words',
      {
        steps: {
          's1.2': {
            swap: [
              { from: 'Then drag.', to: '' },
              { from: 'drag. Wait', to: '' },
            ],
          },
        },
      },
      'the same words',
    ],
  ])('reports %s', (_, changes, message) => {
    expect(made(changes).problems.join()).toContain(message);
  });
});

describe('phone.yml', () => {
  it('needs a reason for a step that differs', () => {
    expect(
      phoneSchema.safeParse({ guide: 'yeast', draft: true, steps: { 's1.1': { status: 'computer' } } }).success
    ).toBe(false);
  });

  it('can only be a draft', () => {
    expect(phoneSchema.safeParse({ guide: 'yeast', draft: false }).success).toBe(false);
  });

  it('needs pictures of its own, and objectives that the guide has', () => {
    const body = `${BODY}\n   ![A table](images/s1.2-table.png)\n`;
    const guide = { slug: 'yeast', body, data: { objectives: ['Read a table'] }, page: readGuide(body) };
    const problems = phoneProblems(
      guide,
      phone({ not_taught: [{ objective: 'Fly', why: 'No wings' }] }),
      os.tmpdir()
    ).join();
    expect(problems).toContain('phone/yeast/images/s1.2-table.png is missing');
    expect(problems).toContain('no objective "Fly"');
  });
});

it('a run is out of date once a step changes, but not when other text does', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-'));
  const folder = path.join(dir, 'yeast/runs/2026-12-29-replay-1');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'result.json'), JSON.stringify({ wording: phoneWording(BODY), result: 'pass' }));
  const current = (body) => phoneRuns('yeast', body, dir)[0].current;
  expect(current(BODY)).toBe(true);
  expect(current(BODY.replace('is easy', 'is hard'))).toBe(true);
  expect(current(BODY.replace('Then drag', 'Then pull'))).toBe(false);
  fs.rmSync(dir, { recursive: true });
});
