/** Which shell commands of Orbit count as a look at Galaxy. See mayHaveAskedGalaxy. */
import { expect, it } from 'vitest';
import { mayHaveAskedGalaxy } from '../../scripts/lib/orbit.mjs';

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
