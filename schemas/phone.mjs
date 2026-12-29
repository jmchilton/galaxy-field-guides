/** What differs when a guide is done on a phone. See docs/PHONE.md. */
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
// `through` makes a long passage short: everything from the start of `from` to the end of `through`
// Exact, with spaces and line breaks, so that nothing is left where words go out
const exact = z.string().min(1);
const swap = z.strictObject({ from: exact, through: exact.optional(), to: z.string() });

export const phoneSchema = z.strictObject({
  guide: text,
  // Nobody has said yet how a person approves one of these, so none can be published
  draft: z.literal(true),
  // Replaced wherever they stand in the guide
  everywhere: z.array(swap.omit({ through: true })).default([]),
  // Replaced outside the steps, where each stands once
  page: z.array(swap).default([]),
  steps: z
    .partialRecord(
      z.string().regex(/^s\d+\.\d+$/, 'step IDs look like s2.1'),
      z
        .strictObject({
          swap: z.array(swap).default([]),
          // works, or works another way than in the guide, or can't be done on a phone
          status: z.enum(['works', 'workaround', 'computer']).default('works'),
          why: text.optional(),
        })
        .refine((step) => step.status === 'works' || step.why, 'say why it differs')
    )
    .default({}),
  // Objectives of the guide, word for word, that can't be taught on a phone
  not_taught: z.array(z.strictObject({ objective: text, why: text })).default([]),
});
