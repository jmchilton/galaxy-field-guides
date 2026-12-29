#!/usr/bin/env node
/**
 * pnpm test: every check that needs no Galaxy server. The quick ones run together, then the browser tests.
 * pnpm test --quick leaves the browser tests out.
 */
import { spawn } from 'node:child_process';

const QUICK = {
  format: ['prettier', ['--check', '--log-level=warn', '.']],
  validate: ['node', ['scripts/validate.mjs']],
  grade: ['node', ['scripts/grade.mjs']],
  orbit: ['node', ['scripts/orbit.mjs', 'check']],
  phone: ['node', ['scripts/phone.mjs', 'check']],
  unit: ['vitest', ['run']],
  types: ['astro', ['check', '--minimumSeverity=warning']],
};
const SLOW = { site: ['playwright', ['test']] };

const run = ([name, [command, args]]) =>
  new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(command, args, { env: { ...process.env, NO_COLOR: '1' } });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => (output += data));
    child.on('close', (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(0);
      console.log(`${code === 0 ? 'ok    ' : 'FAILED'} ${name} (${seconds} s)`);
      if (code !== 0) console.log(output);
      resolve(code === 0);
    });
  });

const quick = await Promise.all(Object.entries(QUICK).map(run));
const slow = process.argv.includes('--quick') ? [] : [await run(Object.entries(SLOW)[0])];
process.exitCode = [...quick, ...slow].every(Boolean) ? 0 : 1;
