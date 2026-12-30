/**
 * Strict schemas for a guide's files. docs/CONTENT.md explains each field.
 * The site, the scripts and the tests all import these.
 */
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lowercase words joined by hyphens');
const stepId = z.string().regex(/^s\d+\.\d+$/, 'step IDs look like s2.1');
const httpUrl = z.string().regex(/^https?:\/\/\S+$/, 'use a full address starting with https://');
const commit = z.string().regex(/^[0-9a-f]{7,40}$/, 'use 7 to 40 hex digits, in quotes');
// YAML turns 26.2 into a number, which would silently drop a trailing zero (26.10 becomes 26.1).
const version = z.string({ error: 'put the version in quotes, for example "26.2"' }).min(1);

/** YAML reads 2026-12-01 as a date. Keep dates as YYYY-MM-DD text so no time zone can shift them. */
const date = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'dates look like 2026-12-01')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'not a real date')
    // A day of slack, because it is already tomorrow somewhere
    .refine((value) => !(Date.parse(value) > Date.now() + 86_400_000), 'this date is in the future')
);

const FINGERPRINT_HELP = {
  steps: 'the version of the steps that was followed. Run: pnpm fingerprint <slug> --run <run-id>',
  page: 'the version of the page that was reviewed. Run: pnpm fingerprint <slug> --review <kind>',
  release: 'the version that was approved. Run: pnpm fingerprint <slug> --approval',
};
/** What a run, review or approval was about. See src/lib/fingerprint.mjs. */
const fingerprint = (name) =>
  z
    .string({ error: `record ${FINGERPRINT_HELP[name]}` })
    .regex(new RegExp(`^${name}-[0-9a-f]{16}$`), `record ${FINGERPRINT_HELP[name]}`);

const draft = z.boolean({ error: 'write draft: true, or draft: false for a published page' });

export const CONTRIBUTION_ROLES = [
  'authorship',
  'editing',
  'testing',
  'ux',
  'infrastructure',
  'reviewing',
  'funding',
  'translation',
  'data',
];

/** Newest first. Runs, feeds and the approval all rely on the order. */
const versionHistory = z
  .array(z.strictObject({ version, date, change: z.enum(['new', 'major', 'minor']), summary: text }))
  .default([])
  .superRefine((entries, ctx) => {
    entries.forEach((entry, i) => {
      const problem = (key, message) => ctx.addIssue({ code: 'custom', path: [i, key], message });
      const older = entries[i + 1];
      if (entries.findIndex((other) => other.version === entry.version) !== i) {
        problem('version', `version ${entry.version} is listed twice`);
      }
      if (older && older.date > entry.date) problem('date', 'put the newest version first');
      if ((entry.change === 'new') !== !older) problem('change', 'the oldest version, and only that one, is "new"');
    });
  });

const relatedMaterial = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('internal'), topic_name: text, tutorials: z.array(text).optional() }),
  z.strictObject({ type: z.literal('external'), title: text, link: httpUrl }),
  z.strictObject({ type: z.literal('none'), title: text }),
  z.strictObject({ type: z.literal('field_guide'), guides: z.array(slug).min(1) }),
]);

export const frontmatterSchema = z.strictObject({
  title: text.max(90),
  tease: text.min(40).max(220),
  date,
  draft,
  guide_id: z
    .string({ error: 'add guide_id, normally the folder name. It never changes, even if the guide is renamed' })
    .pipe(slug),
  guide_type: z.enum(['tutorial', 'how-to']),
  uses_saved_results: z.literal(true).optional(),
  topic: slug,
  tags: z.array(slug).min(1).max(8),
  subsites: z.array(slug).default(['global']),
  level: z.enum(['Introductory', 'Intermediate', 'Advanced']),
  time_estimation: z.string().regex(/^(?=\d)(\d+H)?(\d+M)?$/, 'use 45M, 1H or 1H30M'),
  questions: z.array(text).min(1),
  objectives: z.array(text).min(1),
  key_points: z.array(text).min(1),
  requirements: z.array(relatedMaterial),
  follow_up_training: z.array(relatedMaterial),
  edam_ontology: z.array(z.string().regex(/^topic_\d{4}$/, 'use an EDAM topic ID such as topic_3168')).min(1),
  zenodo_link: z
    .string()
    .regex(/^https:\/\/(zenodo\.org\/records?\/\d+|doi\.org\/10\.5281\/zenodo\.\d+)\/?$/)
    .optional(),
  answer_histories: z.array(z.strictObject({ label: text, history: httpUrl, date: date.optional() })).optional(),
  contributions: z.partialRecord(z.enum(CONTRIBUTION_ROLES), z.array(text).min(1)),
  maintainers: z.array(text),
  version_history: versionHistory,
  redirect_from: z.array(z.string().regex(/^\/\S+\/$/, 'start and end with /')).default([]),
  license: text.default('CC-BY-4.0'),
});

const label = z.union([text, z.strictObject({ name: text, icon: z.literal(true) })]);

/** A value of a setting, nested as Galaxy saves it. */
const setting = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.lazy(() => z.array(setting)),
  z.lazy(() => z.record(text, setting)),
]);

/** What a step runs, for programs. See src/lib/step-runs.mjs. */
const stepRuns = z
  .strictObject({
    tool: text.optional(),
    workflow: text.optional(),
    inputs: z.record(text, z.union([text, z.strictObject({ step: stepId, output: text.optional() })])).optional(),
    settings: z.record(text, setting).optional(),
    output: text.optional(),
  })
  .refine((runs) => Boolean(runs.tool) !== Boolean(runs.workflow), 'name either a tool or a workflow');

export const stepsSchema = z.strictObject({
  guide: slug,
  steps: z.array(
    z.strictObject({
      id: stepId,
      labels: z.array(label),
      expected: text.nullable(),
      screenshot: z
        .string()
        .regex(/^s\d+\.\d+-[a-z0-9-]+\.(png|webp)$/, 'name it like s2.1-short-name.png')
        .nullable(),
      runs: stepRuns.optional(),
    })
  ),
});

const owned = { version, owner: text };

export const dependsSchema = z.strictObject({
  guide: slug,
  galaxy: z.strictObject({ minimum: version, features: z.array(text).min(1) }),
  servers: z.array(
    z.strictObject({
      name: text,
      url: httpUrl,
      status: z.enum(['expected', 'unavailable', 'unknown'], {
        error: 'use expected, unavailable or unknown. The page works out from the runs where an agent finished',
      }),
      open_accounts: z.boolean(),
      tools: z.array(z.strictObject({ id: text, version })).optional(),
      galaxy_version: version.nullable(),
      checked: date,
      note: text,
    })
  ),
  tools: z.array(
    z.strictObject({
      id: text,
      name: text,
      ...owned,
      revision: z
        .string()
        .regex(/^[0-9a-f]{12}$/, 'a Tool Shed changeset has 12 hex digits')
        .optional(),
    })
  ),
  datasets: z.array(
    z.strictObject({
      name: text,
      url: httpUrl,
      ...owned,
      license: text,
      files: z
        .array(
          z.strictObject({
            name: text,
            bytes: z.number().int().positive().optional(),
            md5: z.string().regex(/^[0-9a-f]{32}$/),
          })
        )
        .optional(),
    })
  ),
  files: z.array(
    z.strictObject({
      path: z.string().regex(/^files\/\S+$/, 'paths start with files/'),
      description: text,
      ...owned,
      sha256: z.string().regex(/^[0-9a-f]{64}$/, 'run pnpm deps:hash <slug>'),
    })
  ),
  workflows: z.array(
    z
      .strictObject({
        name: text,
        url: httpUrl.optional(),
        path: z
          .string()
          .regex(/^files\/\S+$/, 'keep the workflow in files/')
          .optional(),
        test: text.optional(),
        ...owned,
      })
      .refine((w) => Boolean(w.url) !== Boolean(w.path), 'give a url, or a path if it is kept with the guide')
  ),
  upstream: z.array(
    z.strictObject({
      url: httpUrl,
      kind: z.enum(['bug', 'pull_request']),
      title: text,
      status: z.enum(['open', 'merged', 'released', 'closed']),
      fixed_in: version.optional(),
      ...owned,
      checked: date,
      affects: z.array(stepId),
      workaround: text.nullable(),
    })
  ),
});

const agent = z.strictObject({ model: text, tool: text });
export const REVIEW_KINDS = ['science', 'galaxy', 'teaching', 'accessibility', 'expert'];

export const provenanceSchema = z.strictObject({
  guide: slug,
  agents: z
    .array(
      agent.extend({
        role: z.enum([
          'research',
          'exploratory-run',
          'draft',
          'screenshots',
          'replay',
          'literal-reader',
          'review',
          'update',
          'convert',
        ]),
        skill: text.nullable(),
        skill_version: commit.nullable(),
        date,
      })
    )
    .min(1),
  sources: z
    .array(
      z.strictObject({
        title: text,
        url: httpUrl,
        version: version.nullable(),
        read: z.enum(['full', 'partial', 'abstract', 'record']),
        used_for: text,
      })
    )
    .min(1),
  existing_material: z.strictObject({ searched: z.array(text).min(1), date, result: text }),
  claims: z
    .array(
      z.strictObject({
        text,
        section: text,
        support: z
          .array(
            z.strictObject({
              kind: z.enum(['output', 'source', 'independent', 'assumption']),
              evidence: text.refine((value) => !/^(none|n\/a|-+)$/i.test(value), 'say what supports the claim'),
            }),
            { error: 'write support as a list: support: [{kind: output, evidence: ...}]' }
          )
          .min(1),
      })
    )
    .min(1),
  runs: z.array(text),
  reviews: z.array(
    z
      .strictObject({
        kind: z.enum(REVIEW_KINDS),
        reviewer: z.union([agent, z.strictObject({ person: text })]),
        date,
        result: z.enum(['approved', 'changes-requested']),
        report: z.string().regex(/^runs\/\S+$/, 'reports live under runs/<slug>/'),
        fingerprint: fingerprint('page'),
        // The commit of the review skill that the agent followed
        skill_version: commit.optional(),
        sources_read: z.array(httpUrl).optional(),
        catch_rate: z
          .strictObject({
            planted: z.number().int().positive(),
            caught: z.number().int().nonnegative(),
            false_alarms: z.number().int().nonnegative(),
            evidence: text,
          })
          .refine((rate) => rate.caught <= rate.planted, 'caught is larger than planted')
          .nullable()
          .default(null),
      })
      .refine((review) => review.kind !== 'expert' || 'person' in review.reviewer, 'an expert review needs a person')
      .refine(
        (review) => review.kind !== 'expert' || review.sources_read?.length,
        'list the sources the expert has read (sources_read)'
      )
  ),
  approval: z.strictObject({ by: text, date, version, fingerprint: fingerprint('release') }).nullable(),
});

export const ACCESS = [
  'rendered-page',
  'guide-files',
  'browser',
  'guide-links',
  'outline',
  'galaxy-source',
  'galaxy-api',
  'gxui',
];
const LITERAL_ACCESS = ACCESS.slice(0, 4);
const LITERAL_NEEDS = ['rendered-page', 'browser'];
const RUN_NAMES = { exploratory: 'explore', literal: 'literal', replay: 'replay' };

export const runSchema = z
  .strictObject({
    id: text,
    guide: slug,
    kind: z.enum(['exploratory', 'literal', 'replay']),
    date,
    page_commit: commit.nullable(),
    fingerprint: fingerprint('steps').nullable().default(null),
    galaxy: z.strictObject({
      version,
      commit: commit.nullable(),
      server: z.union([z.literal('local'), httpUrl]),
      patches: z.array(z.strictObject({ branch: text, commit })).default([]),
    }),
    account: z.enum(['fresh', 'existing', 'admin']),
    agent: agent.extend({ skill: text.nullable() }).nullable(),
    access: z.array(z.enum(ACCESS)).min(1),
    result: z.enum(['pass', 'pass-with-departures', 'fail', 'blocked']),
    summary: text,
    tools: z.array(z.strictObject({ id: text, version })).default([]),
    workflows: z.array(z.strictObject({ name: text, version, invocation: text })).default([]),
    timings: z
      .array(z.strictObject({ step: stepId.nullable(), seconds: z.number().nonnegative(), note: text.optional() }))
      .default([]),
    checks: z.array(z.strictObject({ check: text, passed: z.boolean() })),
    graded_with: z.array(text).default([]),
    departures: z.array(
      z
        .strictObject({
          step: stepId.nullable(),
          printed: text,
          happened: text,
          class: z.enum(['guide', 'galaxy', 'agent', 'environment']),
          resolved: z.boolean(),
          resolution: text.nullable(),
        })
        .refine((d) => !d.resolved || d.resolution, 'say how it was resolved')
    ),
  })
  .superRefine((run, ctx) => {
    const problem = (path, message) => ctx.addIssue({ code: 'custom', path, message });
    if (run.result === 'pass' && run.departures.length) {
      problem(['result'], 'a run with departures is pass-with-departures');
    }
    if (run.result.startsWith('pass') && run.checks.some((check) => !check.passed)) {
      problem(['result'], 'a run with a failed check did not pass');
    }
    const name = `${run.date}-${RUN_NAMES[run.kind]}-`;
    if (!run.id.startsWith(name) || !/^\d+$/.test(run.id.slice(name.length))) {
      problem(['id'], `call this run ${name}<number>, because the number tells which of two runs on a day is newer`);
    }
    if (run.kind !== 'exploratory' && !run.fingerprint) problem(['fingerprint'], `record ${FINGERPRINT_HELP.steps}`);
    if (run.kind !== 'literal') return;
    if (run.result.startsWith('pass')) {
      if (!run.checks.length) {
        problem(
          ['checks'],
          `grade the saved state before calling a literal run passed: pnpm grade ${run.guide} ${run.id}`
        );
      }
      if (run.graded_with.length) {
        problem(['graded_with'], 'grade a literal run on everything the page asks for, also the final task');
      }
      const missing = LITERAL_NEEDS.filter((item) => !run.access.includes(item));
      if (missing.length) {
        problem(['access'], `a literal reader follows the page in a browser, but access lacks ${missing.join(', ')}`);
      }
    }
    const extra = run.access.filter((item) => !LITERAL_ACCESS.includes(item));
    if (extra.length) problem(['access'], `a literal run can't use ${extra.join(', ')}`);
    if (run.account !== 'fresh') problem(['account'], 'a literal run needs a fresh account');
    if (!run.page_commit) problem(['page_commit'], 'record which version of the page was followed');
    if (!run.agent) problem(['agent'], 'record who followed the page');
  });

export const topicsSchema = z.array(z.strictObject({ slug, title: text, description: text })).min(1);

export const GTN_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const gtnSegment = z.string().regex(GTN_SEGMENT, 'use a GTN topic or tutorial name without slashes');
const gtnStopSchema = z.strictObject({ topic: gtnSegment, name: gtnSegment, orbit: z.literal(true).optional() });

export const pathwaySchema = z.strictObject({
  title: text.max(90),
  description: text,
  draft,
  maintainers: z.array(text),
  approval: z.strictObject({ by: text, date, fingerprint: fingerprint('release') }).nullable(),
  topics: z.array(slug).min(1),
  tags: z.array(slug).min(1),
  pathway: z
    .array(
      z.strictObject({
        section: text,
        description: text,
        tutorials: z
          .array(
            z.union([z.strictObject({ guide: slug }), gtnStopSchema, z.strictObject({ title: text, link: httpUrl })])
          )
          .min(1),
      })
    )
    .min(1),
});

/** One line per problem, starting with the field that needs changing. */
export function formatIssues(error) {
  return error.issues.flatMap((issue) => {
    const where = issue.path.reduce(
      (path, key) => (typeof key === 'number' ? `${path}[${key}]` : path ? `${path}.${key}` : String(key)),
      ''
    );
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => `${where ? `${where}.` : ''}${key}: unknown field, remove it or fix its spelling`);
    }
    return `${where || 'file'}: ${issue.message}`;
  });
}
