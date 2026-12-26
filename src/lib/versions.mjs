/** Galaxy version numbers: 26.2, 26.2.1, 26.2.rc1, 26.3.dev0. */

const numbers = (version) => /^\d+(\.\d+)*/.exec(version)?.[0].split('.').map(Number) ?? [];

const isDev = (version) => /dev/.test(version);

/**
 * Compares only the parts that `minimum` states, so a release candidate of 26.2 is at least 26.2.
 * 26.2.1.dev0 comes before 26.2.1, so it is at least 26.2 but not 26.2.1.
 */
export function atLeast(version, minimum) {
  const have = numbers(version);
  const wanted = numbers(minimum);
  for (const [i, needed] of wanted.entries()) {
    if ((have[i] ?? 0) !== needed) return (have[i] ?? 0) > needed;
  }
  return have.length > (isDev(version) ? wanted.length : 0);
}

/**
 * A development version from before the first release, such as 26.3.dev0 or 26.3.0.dev0.
 * 26.2.1.dev0 is 26.2.0 with later fixes, which public servers run, so it isn't one. Nor is a release candidate.
 */
export const isBeforeFirstRelease = (version) => isDev(version) && !(numbers(version)[2] >= 1);
