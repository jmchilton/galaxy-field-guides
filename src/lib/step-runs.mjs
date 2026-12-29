/**
 * Checks `runs` in steps.yml: which tool or workflow a step runs, on what, with which settings. It is for programs, so no
 * reviewer reads it. It has to agree with the page, with depends.yml and with what Galaxy saved when somebody did the steps.
 */
import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { plainText, stepId } from '../markdown/guide-syntax.mjs';
import { ROOT } from './paths.mjs';
import { byNewestRun, isCurrent, passed } from './status.mjs';
import { splitToolId } from './workflow.mjs';

/** The buttons that start something in Galaxy. */
const STARTS = ['Run Tool', 'Run Workflow'];

const isObject = (value) => Boolean(value) && typeof value === 'object';
const isEmpty = (value) => value === undefined || value === null || value === '';
const show = (value) => (isEmpty(value) ? 'nothing' : JSON.stringify(value));

// Comparing with a run

/** Whether a saved value is the wanted one. Galaxy saves numbers and switches as text, and an object may hold more. */
function sameValue(wanted, saved) {
  if (Array.isArray(wanted)) {
    return Array.isArray(saved) && saved.length === wanted.length && wanted.every((v, i) => sameValue(v, saved[i]));
  }
  if (isObject(wanted)) {
    return isObject(saved) && Object.entries(wanted).every(([key, value]) => sameValue(value, saved[key]));
  }
  if (isEmpty(wanted) || isEmpty(saved)) return isEmpty(wanted) && isEmpty(saved);
  if (isObject(saved)) return false;
  return String(wanted) === String(saved) || (typeof wanted === 'number' && wanted === Number(saved));
}

const link = ({ src, id }) => `${src}:${id}`;

/**
 * What a state.json from capture.py says was run: each job and workflow run in the same shape, and names for its files.
 * Null if it was saved without jobs, as the first runs were.
 */
export function readState(state) {
  if (!state.jobs || !state.histories) return null;
  const names = new Map();
  const members = new Map();
  const name = (key, text) => names.set(key, [...(names.get(key) ?? []), text]);
  for (const { datasets, collections } of state.histories) {
    for (const { id, name: text } of datasets) name(`hda:${id}`, text);
    for (const { id, name: text, elements } of collections) {
      const files = elements.filter(({ dataset }) => dataset).map(({ dataset }) => `hda:${dataset}`);
      name(`hdca:${id}`, text);
      members.set(`hdca:${id}`, files);
      // A tool that runs once for each file of a collection has the file as its input
      for (const file of files) name(file, text);
    }
  }
  const links = (found) => Object.entries(found ?? {}).map(([key, item]) => [key, link(item)]);
  const jobs = Object.values(state.jobs)
    .filter((job) => job.state === 'ok')
    .map((job) => ({
      ...splitToolId(job.tool),
      settings: job.parameters,
      inputs: links(job.inputs),
      // A collection that went in as a whole. Galaxy's own name for the input isn't saved with it
      collections: (job.collections ?? []).map(link),
      outputs: [...links(job.outputs), ...links(job.output_collections)],
    }));
  const invocations = Object.values(state.invocations ?? {}).map((run) => ({
    workflow: state.workflows[run.workflow]?.name ?? '',
    settings: run.parameters,
    inputs: run.inputs.map((input) => [input.label, link(input)]),
    collections: [],
    outputs: links(run.outputs),
  }));
  return { done: [...jobs, ...invocations], names, members };
}

/** Galaxy adds " (imported from uploaded file)" to the name of a workflow. */
const sameWorkflow = (wanted, name) => name === wanted || name.startsWith(`${wanted} (imported from `);

/** What is different in one job or workflow run, as text. */
function differences(runs, item, { names, members }, earlier) {
  const found = [];
  for (const [key, wanted] of Object.entries(runs.settings ?? {})) {
    if (!sameValue(wanted, item.settings[key]))
      found.push(`${key} was ${show(item.settings[key])}, not ${show(wanted)}`);
  }
  for (const [key, wanted] of Object.entries(runs.inputs ?? {})) {
    // An input that takes several files is saved as input1, input2 and so on
    const own = item.inputs.filter(
      ([name]) => name === key || (name.startsWith(key) && /^\d+$/.test(name.slice(key.length)))
    );
    const given = [...own.map(([, file]) => file), ...item.collections];
    if (typeof wanted === 'string') {
      const called = given.flatMap((file) => names.get(file) ?? []);
      // The name of a file in a collection says less than the collection's, which comes last
      if (!called.includes(wanted)) found.push(`the input ${key} was ${show(called.at(-1))}, not ${show(wanted)}`);
      continue;
    }
    const made = (earlier.get(wanted.step) ?? [])
      .flatMap(({ outputs }) => outputs.filter(([name]) => !wanted.output || name === wanted.output))
      .flatMap(([, file]) => [file, ...(members.get(file) ?? [])]);
    if (!given.some((file) => made.includes(file))) {
      found.push(
        `the input ${key} wasn't ${wanted.output ? `the output ${wanted.output}` : 'a result'} of ${wanted.step}`
      );
    }
  }
  if (runs.output) {
    const called = item.outputs.flatMap(([, file]) => names.get(file) ?? []);
    if (!called.includes(runs.output)) found.push(`the result was called ${show(called[0])}, not ${show(runs.output)}`);
  }
  return found;
}

/** @returns {{ id: string, problem: string }[]} The steps that nobody did like this in the run that `state` is from. */
export function compareWithState(steps, state) {
  const earlier = new Map();
  const problems = [];
  for (const { id, runs } of steps) {
    if (!runs) continue;
    const started = state.done.filter((item) =>
      runs.tool ? item.id === runs.tool : item.workflow !== undefined && sameWorkflow(runs.workflow, item.workflow)
    );
    const tried = started.map((item) => ({ item, found: differences(runs, item, state, earlier) }));
    const same = tried.filter(({ found }) => !found.length).map(({ item }) => item);
    earlier.set(id, same);
    if (same.length) continue;
    const [closest] = tried.sort((a, b) => a.found.length - b.found.length);
    problems.push({ id, problem: closest ? closest.found.join(', ') : `${runs.tool ?? runs.workflow} never ran` });
  }
  return problems;
}

/** The newest passed run with its jobs saved. One of the steps as they are now comes first. */
function runToCompare(guide) {
  const runs = guide.runs.filter((run) => passed(run) && run.saved_state).sort(byNewestRun);
  for (const current of [true, false]) {
    for (const run of runs.filter((run) => isCurrent(guide, run) === current)) {
      const file = `runs/${guide.slug}/${run.id}/state.json`;
      const state = readState(JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')));
      if (state) return { file, state, current };
    }
  }
  return null;
}

// Comparing with the page

/** What the page prints in each step: settings as "- **Label**: `value`", and everything in code or bold. */
function printed(tree) {
  const steps = new Map();
  visit(tree, 'listItem', (item) => {
    const id = stepId(item);
    if (!id) return;
    const step = { listed: [], marked: [] };
    visit(item, (node) => {
      if (node.type === 'inlineCode') step.marked.push(node.value);
      if (node.type === 'strong') step.marked.push(plainText(node));
      if (node.type !== 'listItem') return;
      const [label, colon, value] = node.children[0]?.children ?? [];
      if (label?.type === 'strong' && colon?.value === ': ' && value?.type === 'inlineCode') {
        step.listed.push({ label: plainText(label), value: value.value });
      }
    });
    steps.set(id, step);
  });
  return steps;
}

const leaves = (value) => (isObject(value) ? Object.values(value).flatMap(leaves) : [value]);

/** What a reader has to type or choose by name, and not the short word that Galaxy saves for an option. */
const isTyped = (runs, value) =>
  runs.workflow ? typeof value !== 'boolean' && value !== '' : typeof value === 'string' && /[^\w.-]/.test(value);

function checkPage({ page, steps: { steps }, depends }, error) {
  const text = plainText(page.tree);
  const marks = printed(page.tree);
  const marked = new Set([...marks.values()].flatMap((step) => step.marked));
  const tools = new Set(depends?.tools.map(({ id }) => id));
  const seen = new Set();
  let open = [];
  let section = null;
  for (const { id, runs } of steps) {
    // A form can take several steps. The one that starts the job has the record
    const [here] = id.split('.');
    if (here !== section) open = [];
    section = here;
    open.push(...(marks.get(id)?.listed ?? []));
    if (!runs) continue;
    const fail = (message) => error('steps.yml', `${id}: runs ${message}`);
    if (runs.tool && depends && !tools.has(runs.tool))
      fail(`names the tool ${runs.tool}, which depends.yml doesn't list`);
    const inputs = Object.values(runs.inputs ?? {});
    for (const input of inputs.filter(isObject)) {
      if (!seen.has(input.step)) fail(`takes a result of ${input.step}, which is no earlier step with runs`);
    }
    for (const name of [runs.workflow, runs.output, ...inputs.filter((input) => typeof input === 'string')]) {
      const known = !name || text.includes(name) || depends?.workflows.some((workflow) => workflow.name === name);
      if (!known) fail(`names "${name}", which isn't on the page`);
    }
    const values = leaves(runs.settings ?? {});
    for (const { label, value } of open) {
      if (![...values, runs.output].some((saved) => String(saved) === value)) {
        fail(`has no setting ${value}, but the page asks for it under "${label}"`);
      }
    }
    for (const value of values.filter((value) => isTyped(runs, value))) {
      if (!marked.has(String(value))) fail(`has the setting ${value}, but no step on the page has it in code or bold`);
    }
    seen.add(id);
    open = [];
  }
}

/** @param {{ error: (file: string, message: string) => void, gap: (message: string) => void }} to */
export function checkStepRuns(guide, { error, gap }) {
  if (!guide.steps) return;
  const { steps } = guide.steps;
  for (const step of guide.page.steps) {
    const start = STARTS.find((label) => step.labels.includes(label));
    const record = steps.find(({ id }) => id === step.id);
    if (start && record && !record.runs) {
      gap(`steps.yml doesn't say what ${step.id} runs, which has the button ${start}. See "runs" in docs/CONTENT.md`);
    }
  }
  if (!steps.some(({ runs }) => runs)) return;
  checkPage(guide, error);
  // A record that can't be read was reported already, and nobody knows what it shows
  if (guide.runs.length !== guide.provenance?.runs.length) return;
  const run = runToCompare(guide);
  if (!run) return gap('no passed run has saved its jobs, so nothing shows that runs in steps.yml is right');
  for (const { id, problem } of compareWithState(steps, run.state)) {
    // A run of earlier steps can differ because the page has changed since
    if (run.current) error('steps.yml', `${id}: runs isn't what happened in ${run.file}: ${problem}`);
    else gap(`${id}: no run shows what runs in steps.yml says. In ${run.file}, ${problem}`);
  }
}
