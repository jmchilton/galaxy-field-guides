/** A route: what a learner says to Orbit to reach the results of a guide, and what must come back. See docs/ORBIT.md. */
import { z } from 'astro/zod';

const text = z.string().trim().min(1);

function compiles(source, context) {
  try {
    new RegExp(source, 'i');
  } catch (error) {
    context.addIssue({ code: 'custom', message: error.message });
  }
}
const pattern = text.superRefine(compiles);

/** One thing to find in what Orbit wrote, or not to find. Patterns ignore upper and lower case. */
const look = z
  .strictObject({ what: text, has: pattern.optional(), lacks: pattern.optional() })
  .refine((entry) => entry.has || entry.lacks, 'give "has", "lacks" or both');

/** The frontmatter of orbit/<slug>/guided.md, the page that takes a reader through the route. */
export const orbitPageSchema = z.strictObject({
  title: text.max(90),
  tease: text.min(40).max(220),
  // Nobody has said yet how a person approves one of these, so none can be published
  draft: z.literal(true),
});

export const routeSchema = z.strictObject({
  guide: text,
  summary: text,
  // Copied into Orbit's folder. Paths from the root of the repository
  files: z.array(text).default([]),
  turns: z
    .array(
      z.strictObject({
        id: text.regex(/^[a-z][a-z0-9-]*$/),
        says: text,
        // A tool that the learner runs in Galaxy before this message, because Orbit can't. `datasets` names inputs by
        // the name of a dataset in the history, `result` is what the learner calls the output
        by_hand: z
          .strictObject({
            ...{ history: text, tool: text, datasets: z.record(text, text), result: text, why: text },
            settings: z.record(text, z.union([z.string(), z.number(), z.boolean()])).default({}),
          })
          .optional(),
        // Objectives of the guide, word for word
        teaches: z.array(text).default([]),
        // Orbit may only look in this turn. A call to one of the tools that change Galaxy fails the check
        only_looks: z.boolean().default(false),
        // Orbit proposes each run and waits for the learner's /approve. These are the runs that the learner asked for:
        // `run` is found in the kind, ID and label of the proposal, and each value has to be one of its settings
        approves: z.array(z.strictObject({ run: pattern, values: z.array(text).default([]) })).default([]),
        look: z.array(look).default([]),
        // How long one answer may take, and how long Galaxy may work after it
        minutes: z.number().positive().max(60).default(15),
      })
    )
    .min(1),
  // Objectives that this route can't teach, and why
  not_taught: z.array(z.strictObject({ objective: text, why: text })).default([]),
  // What Orbit's own notebook.md must say at the end
  notebook: z.array(look).default([]),
  // Whether evals/<guide>/checks.py grades what Galaxy holds at the end
  galaxy: z.strictObject({
    grade: z.boolean(),
    args: z.array(text).default([]),
    // Checks that mean nothing here. Names from the checker, word for word
    skip: z.array(z.strictObject({ check: text, why: text })).default([]),
  }),
});
