/** Downloads, and screenshots at full size, at the addresses the Markdown uses. */
import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { allGuides } from '../../../lib/site-data';

export const getStaticPaths = () =>
  allGuides().flatMap(({ slug, dir }) =>
    ['files', 'images'].flatMap((folder) => {
      const full = path.join(dir, folder);
      if (!fs.existsSync(full)) return [];
      return fs.readdirSync(full).map((name) => ({
        params: { slug, file: `${folder}/${name}` },
        props: { source: path.join(full, name) },
      }));
    })
  );

export const GET: APIRoute<{ source: string }> = ({ props }) =>
  new Response(new Uint8Array(fs.readFileSync(props.source)));
