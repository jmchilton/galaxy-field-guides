/** What a machine needs for the site and for testing guides on Galaxy. */

/** Reads only the forms we use in `engines`: ^22.23.4 and >=26.3.0, joined by ||. */
export function nodeFits(version, engines) {
  const numbers = (text) => text.match(/\d+/g).map(Number);
  const has = numbers(version);
  return engines.split('||').some((range) => {
    const wants = numbers(range);
    if (range.includes('^') && has[0] !== wants[0]) return false;
    const first = has.findIndex((number, index) => number !== wants[index]);
    return first === -1 || has[first] > wants[first];
  });
}

/** @param {Record<string, any>} machine What scripts/preflight.mjs found */
export function missing(machine) {
  const { node, engines, platform, setUp, memory, disk } = machine;
  // The first setup builds Galaxy's client and downloads images
  const space = setUp ? 5 : 15;
  const checks = [
    [nodeFits(node, engines), 'site', `Node ${engines}`, `this is ${node}`, 'https://nodejs.org'],
    [machine.pnpm, 'site', 'pnpm', 'installs and runs everything here', 'npm install --global pnpm'],
    [machine.git, 'site', 'git', 'records and fingerprints use the history', 'https://git-scm.com'],
    [machine.python, 'site', 'Python 3', 'the tests run each guide’s checker', 'https://www.python.org'],
    [platform === 'linux', 'Galaxy', 'Linux', 'the server script was only tried there', 'Use a Linux machine or VM'],
    [machine.uv, 'Galaxy', 'uv', 'runs the server, the replays and Planemo', 'https://docs.astral.sh/uv/'],
    [
      machine.docker,
      'Galaxy',
      'Docker',
      'tools run in it, and `docker info` has to work without sudo',
      'https://docs.docker.com/engine/install/',
    ],
    [
      machine.mamba || setUp,
      'Galaxy',
      'mamba, micromamba or conda',
      'installs PostgreSQL',
      'https://github.com/conda-forge/miniforge, or name one in GFG_MAMBA',
    ],
    [
      memory >= 8,
      'Galaxy',
      '8 GB of memory',
      `this machine has ${memory.toFixed(0)}`,
      'One job may use 4 GB, and so does building the client',
    ],
    [
      disk >= space,
      'Galaxy',
      `${space} GB of free disk`,
      `there are ${disk.toFixed(0)}`,
      'Set GFG_RUNTIME to a folder on a larger disk',
    ],
    [machine.quarto, 'OTTR', 'Quarto', 'only `pnpm ottr` needs it', 'https://quarto.org', true],
  ];
  return checks
    .filter(([ok]) => !ok)
    .map(([, group, name, why, fix, optional = false]) => ({ group, name, why, fix, optional }));
}
