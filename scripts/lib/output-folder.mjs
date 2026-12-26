/** Writes generated files to a folder that somebody names, without ever deleting a file that we didn't put there. */
import fs from 'node:fs';
import path from 'node:path';

const MARKER = '.made-by-galaxy-field-guides.json';

const filesIn = (folder) =>
  fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));

/** Why we may not write there, or null. The folder must be new, empty, or hold only what an earlier call wrote. */
export function refusal(folder) {
  if (!fs.existsSync(folder)) return null;
  if (!fs.statSync(folder).isDirectory()) return `${folder} is a file`;
  const files = filesIn(folder);
  if (!files.length) return null;
  const advice = 'Name a new folder, and copy the files you need from there';
  if (!files.includes(MARKER)) return `${folder} isn't empty, and we didn't make it. ${advice}`;
  const ours = JSON.parse(fs.readFileSync(path.join(folder, MARKER), 'utf8')).files;
  const others = files.filter((file) => file !== MARKER && !ours.includes(file));
  return others.length ? `${folder} has files that we didn't make, such as ${others[0]}. ${advice}` : null;
}

/** Copies what is in `source` to `folder`, in place of what an earlier call wrote. */
export function deliver(source, folder) {
  const reason = refusal(folder);
  if (reason) throw new Error(reason);
  if (fs.existsSync(folder)) for (const file of filesIn(folder)) fs.rmSync(path.join(folder, file));
  fs.cpSync(source, folder, { recursive: true });
  fs.writeFileSync(path.join(folder, MARKER), JSON.stringify({ files: filesIn(source) }, null, 2));
}
