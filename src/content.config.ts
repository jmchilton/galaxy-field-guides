import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { frontmatterSchema, pathwaySchema } from '../schemas/guide.mjs';
import { GUIDES_DIR, PATHWAYS_DIR } from './lib/paths.mjs';

const folderName = ({ entry }: { entry: string }) => entry.split('/')[0];

export const collections = {
  guides: defineCollection({
    loader: glob({ pattern: '*/index.md', base: GUIDES_DIR, generateId: folderName }),
    schema: frontmatterSchema,
  }),
  pathways: defineCollection({
    loader: glob({ pattern: '*/index.md', base: PATHWAYS_DIR, generateId: folderName }),
    schema: pathwaySchema,
  }),
};
