/** Everything we know about how a guide was made and checked, for programs. */
import type { APIRoute } from 'astro';
import { type Guide, allGuides, catalogEntry } from '../../../lib/site-data';

export const getStaticPaths = () => allGuides().map((guide) => ({ params: { slug: guide.slug }, props: { guide } }));

export const GET: APIRoute<{ guide: Guide }> = ({ props: { guide } }) =>
  Response.json({
    ...catalogEntry(guide),
    requirements: guide.data.requirements,
    follow_up_training: guide.data.follow_up_training,
    contributions: guide.data.contributions,
    maintainers: guide.data.maintainers,
    version_history: guide.data.version_history,
    steps: guide.steps.steps,
    depends: guide.depends,
    provenance: guide.provenance,
    runs: guide.runs,
  });
