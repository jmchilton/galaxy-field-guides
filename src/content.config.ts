import fs from 'node:fs';
import { defineCollection, z } from 'astro:content';
import { type Loader, glob } from 'astro/loaders';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { frontmatterSchema, pathwaySchema } from '../schemas/guide.mjs';
import { orbitPageSchema } from '../schemas/orbit.mjs';
import { gtnOrbitKey, gtnOrbitTargets, loadGtnOrbitPage } from './lib/gtn-orbit.mjs';
import { loadGtn, loadGuide } from './lib/guides.mjs';
import { orbitPageFile, orbitSlugs, loadRoute, withMessages } from './lib/orbit.mjs';
import { GUIDES_DIR, PATHWAYS_DIR } from './lib/paths.mjs';
import { loadPhone, phoneMarkdown, phoneSlugs, withPhonePictures } from './lib/phone.mjs';

const folderName = ({ entry }: { entry: string }) => entry.split('/')[0];

/** Not `glob`, because it renders a page again only when the page changes, and the messages are in another file. */
const orbitPages: Loader = {
  name: 'orbit-pages',
  async load({ store, parseData, renderMarkdown }) {
    store.clear();
    for (const id of orbitSlugs()) {
      const file = orbitPageFile(id);
      const page = matter(fs.readFileSync(file, 'utf8'), { engines: { yaml: parse } });
      const body = withMessages(page.content, loadRoute(id)!);
      store.set({ id, data: await parseData({ id, data: page.data }), body, rendered: await renderMarkdown(body) });
    }
  },
};

/** Each guide's own text with the changes for a phone. Not `glob` for the same reason. */
const phonePages: Loader = {
  name: 'phone-pages',
  async load({ store, renderMarkdown }) {
    store.clear();
    for (const id of phoneSlugs()) {
      const guide = loadGuide(id, (file, message) => {
        throw new Error(`${file}: ${message}`);
      });
      const { markdown, problems } = phoneMarkdown(guide.body, loadPhone(id));
      if (problems.length) throw new Error(`phone/${id}: ${problems.join('; ')}. Run pnpm phone check.`);
      store.set({ id, data: {}, body: markdown, rendered: await renderMarkdown(withPhonePictures(markdown, id)) });
    }
  },
};

const gtnOrbitPages: Loader = {
  name: 'gtn-orbit-pages',
  async load({ store, parseData, renderMarkdown }) {
    store.clear();
    const { tutorials } = loadGtn();
    for (const { topic, name } of gtnOrbitTargets()) {
      const page = loadGtnOrbitPage(topic, name, (file, problem) => console.warn(`${file}: ${problem}`));
      if (!Object.hasOwn(tutorials, `${topic}/${name}`)) continue;
      if (!page) continue;
      const id = gtnOrbitKey(topic, name);
      const body = withMessages(page.body, page.route);
      store.set({ id, data: await parseData({ id, data: page.data }), body, rendered: await renderMarkdown(body) });
    }
  },
};

export const collections = {
  phone: defineCollection({ loader: phonePages, schema: z.object({}) }),
  orbit: defineCollection({ loader: orbitPages, schema: orbitPageSchema }),
  gtnOrbit: defineCollection({ loader: gtnOrbitPages, schema: orbitPageSchema }),
  guides: defineCollection({
    loader: glob({ pattern: '*/index.md', base: GUIDES_DIR, generateId: folderName }),
    schema: frontmatterSchema,
  }),
  pathways: defineCollection({
    loader: glob({ pattern: '*/index.md', base: PATHWAYS_DIR, generateId: folderName }),
    schema: pathwaySchema,
  }),
};
