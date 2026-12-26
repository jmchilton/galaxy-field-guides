/** Reads the tools out of a Galaxy workflow, in either of its two file formats. */
import fs from 'node:fs';
import { parse } from 'yaml';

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
      // Tool Shed IDs end with the version: <shed>/repos/<owner>/<repository>/<tool>/<version>
      const parts = node.tool_id.split('/');
      const id = parts[1] === 'repos' ? parts.slice(0, 5).join('/') : node.tool_id;
      tools.push({ id, version: String(node.tool_version ?? parts[5] ?? '') });
    }
    Object.values(node).forEach(walk);
  };
  walk(workflow.steps);
  return tools;
}
