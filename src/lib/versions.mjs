/** Galaxy version numbers: 26.2, 26.2.1, 26.2.rc1, 26.3.dev0. */

const numbers = (version) => /^\d+(\.\d+)*/.exec(version)?.[0].split('.').map(Number) ?? [];

/** Compares only the parts that `minimum` states, so a release candidate of 26.2 is at least 26.2. */
export function atLeast(version, minimum) {
  const have = numbers(version);
  for (const [i, needed] of numbers(minimum).entries()) {
    if ((have[i] ?? 0) !== needed) return (have[i] ?? 0) > needed;
  }
  return have.length > 0;
}

/** Code between releases. Release candidates aren't development versions. */
export const isDevelopment = (version) => /dev/.test(version);
