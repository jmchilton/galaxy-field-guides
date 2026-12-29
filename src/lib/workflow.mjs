/** Reads the tools out of a Galaxy workflow, in either of its two file formats. */
import fs from 'node:fs';
import { parse } from 'yaml';

/** Tool Shed IDs end with the version: <shed>/repos/<owner>/<repository>/<tool>/<version>. Other IDs have none. */
export function splitToolId(id) {
  const parts = id.split('/');
  return parts[1] === 'repos' ? { id: parts.slice(0, 5).join('/'), version: parts[5] ?? '' } : { id, version: '' };
}

/** @returns {{ id: string, version: string }[]} Throws if the file isn't a workflow. */
export function workflowTools(file) {
  // A .ga file is JSON, which is also YAML
  const workflow = parse(fs.readFileSync(file, 'utf8'));
  if (workflow?.a_galaxy_workflow !== 'true' && workflow?.class !== 'GalaxyWorkflow') {
    throw new Error("isn't a Galaxy workflow");
  }
  const tools = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.tool_id) {
      const { id, version } = splitToolId(node.tool_id);
      tools.push({ id, version: String(node.tool_version ?? version) });
    }
    Object.values(node).forEach(walk);
  };
  walk(workflow.steps);
  return tools;
}

const isObject = (value) => Boolean(value) && typeof value === 'object';

/** Whether an expected output in a Planemo test says anything that could turn out false. */
function asserts(output) {
  if (!isObject(output)) return output !== undefined && output !== null; // the value of a parameter
  const nested = output.element_tests ?? output.elements;
  if (nested) return Object.values(nested).some(asserts);
  return (
    (isObject(output.asserts) && Object.keys(output.asserts).length > 0) ||
    ['file', 'path', 'location', 'md5', 'checksum'].some((key) => output[key])
  );
}

/** What is wrong with a workflow's test file, or null. */
export function testProblem(file) {
  let tests;
  try {
    tests = parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return `can't be read: ${error.message.split('\n')[0]}`;
  }
  if (!Array.isArray(tests) || !tests.length) return 'has no tests in it';
  for (const [index, test] of tests.entries()) {
    const which = `test ${index + 1}`;
    if (!isObject(test?.job) || !Object.keys(test.job).length) return `gives the workflow no inputs in ${which} (job)`;
    if (!Object.values(test.outputs ?? {}).some(asserts)) return `checks no output in ${which} (outputs, with asserts)`;
  }
  return null;
}

/** Where `pnpm test:workflow` writes what Planemo found. */
export const resultFile = (test) => test.replace(/\.ya?ml$/, '') + '.result.json';
