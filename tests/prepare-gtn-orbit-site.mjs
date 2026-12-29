/** Copy the standard fixture and add complete and partial Orbit runs and a broken companion reference. */
import fs from 'node:fs';
import path from 'node:path';
import { gtnOrbitFingerprint, readGtnOrbitRoute } from '../src/lib/gtn-orbit-route.mjs';

const root = process.argv[2];
if (!root) throw new Error('Give an empty scratch directory for the fixture copy.');
fs.mkdirSync(root, { recursive: true });
if (fs.readdirSync(root).length) throw new Error('Give an empty scratch directory for the fixture copy.');
fs.cpSync('tests/fixtures', root, { recursive: true });

const original = 'gtn/introduction/galaxy-intro-short';
const name = 'fine_tuning_protTrans';
const key = `gtn/introduction/${name}`;
const orbit = path.join(root, 'orbit');
fs.renameSync(path.join(orbit, original), path.join(orbit, key));
const routeFile = path.join(orbit, key, 'guided.yml');
const routeSource = fs.readFileSync(routeFile, 'utf8').replace(original, key);
fs.writeFileSync(routeFile, routeSource);
const pathway = path.join(root, 'content/pathways/an-idea/index.md');
fs.writeFileSync(
  pathway,
  fs
    .readFileSync(pathway, 'utf8')
    .replace(
      '      - guide: sample-guide',
      `      - topic: introduction\n        name: ${name}\n        orbit: true\n      - guide: sample-guide`
    )
);
const metadataFile = path.join(root, 'data/gtn.json');
const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf8'));
metadata.tutorials[`introduction/${name}`] = 'A GTN fixture with a mixed-case path';
fs.writeFileSync(metadataFile, JSON.stringify(metadata));

const { route, problems } = readGtnOrbitRoute(root, key);
if (problems.length) throw new Error(problems.join('\n'));
const fingerprint = gtnOrbitFingerprint(root, key, route);
const expected = route.turns.map(({ id }) => id);
const result = {
  guide: key,
  route: 'guided',
  orbit: '0.9.1',
  models: ['fixture-model'],
  turns: expected.map((id) => ({ id, errors: [] })),
  learning: [{ passed: true }],
  galaxy: [{ passed: true }],
  execution: {
    status: 'complete',
    requested_stop: null,
    expected,
    completed: expected,
    galaxy_checked: true,
    fingerprint,
  },
};

function save(name, status) {
  const folder = path.join(orbit, key, 'runs', name);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'transcript.md'), 'A synthetic fixture result.');
  fs.writeFileSync(path.join(folder, 'result.json'), JSON.stringify(status));
}

save('2026-12-02-complete', { ...result, date: '2026-12-02' });
save('2026-12-03-partial', {
  ...result,
  date: '2026-12-03',
  galaxy: [],
  execution: { ...result.execution, status: 'partial', requested_stop: expected.at(-1), galaxy_checked: false },
});
