/** Where content and evidence live. Tests set FIELD_GUIDES_ROOT to use their own. */
import path from 'node:path';

export const ROOT = path.resolve(process.env.FIELD_GUIDES_ROOT ?? '.');
export const GUIDES_DIR = path.join(ROOT, 'content/guides');
export const FAQ_DIR = path.join(ROOT, 'content/gtn-faqs');
export const PATHWAYS_DIR = path.join(ROOT, 'content/pathways');
