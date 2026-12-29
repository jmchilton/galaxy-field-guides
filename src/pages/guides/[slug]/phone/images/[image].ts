/** The pictures of a guide's page for a phone. They have the names of the guide's own. */
import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { PHONE_DIR, phoneSlugs } from '../../../../../lib/phone.mjs';

export const getStaticPaths = () =>
  phoneSlugs().flatMap((slug) => {
    const folder = path.join(PHONE_DIR, slug, 'images');
    if (!fs.existsSync(folder)) return [];
    return fs
      .readdirSync(folder)
      .map((image) => ({ params: { slug, image }, props: { source: path.join(folder, image) } }));
  });

export const GET: APIRoute<{ source: string }> = ({ props }) =>
  new Response(new Uint8Array(fs.readFileSync(props.source)));
