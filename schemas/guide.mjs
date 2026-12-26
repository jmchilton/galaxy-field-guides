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
);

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
  draft: z.boolean().default(false),
  guide_type: z.enum(['tutorial', 'how-to']),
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
  version_history: z
    .array(z.strictObject({ version, date, change: z.enum(['new', 'major', 'minor']), summary: text }))
    .default([]),
  redirect_from: z.array(z.string().regex(/^\/\S+\/$/, 'start and end with /')).default([]),
  license: text.default('CC-BY-4.0'),
});

const label = z.union([text, z.strictObject({ name: text, icon: z.literal(true) })]);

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
      status: z.enum(['passed', 'expected', 'unavailable', 'unknown']),
      open_accounts: z.boolean(),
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
      .strictObject({ name: text, url: httpUrl.optional(), path: text.optional(), ...owned })
      .refine((w) => w.url || w.path, 'give a url or a path')
  ),
  upstream: z.array(
    z.strictObject({
      url: httpUrl,
      kind: z.enum(['bug', 'pull_request']),
      title: text,
      status: z.enum(['open', 'merged', 'released', 'closed']),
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
        support: z.enum(['output', 'source', 'assumption']),
        evidence: text,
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
  ),
  approval: z.strictObject({ by: text, date, version }).nullable(),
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

export const runSchema = z
  .strictObject({
    id: text,
    guide: slug,
    kind: z.enum(['exploratory', 'literal', 'replay']),
    date,
    page_commit: commit.nullable(),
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
    timings: z
      .array(z.strictObject({ step: stepId.nullable(), seconds: z.number().nonnegative(), note: text.optional() }))
      .default([]),
    checks: z.array(z.strictObject({ check: text, passed: z.boolean() })),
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
    if (run.kind !== 'literal') return;
    const extra = run.access.filter((item) => !LITERAL_ACCESS.includes(item));
    if (extra.length) problem(['access'], `a literal run can't use ${extra.join(', ')}`);
    if (run.account !== 'fresh') problem(['account'], 'a literal run needs a fresh account');
    if (!run.page_commit) problem(['page_commit'], 'record which version of the page was followed');
    if (!run.agent) problem(['agent'], 'record who followed the page');
  });

export const topicsSchema = z.array(z.strictObject({ slug, title: text, description: text })).min(1);

export const pathwaySchema = z.strictObject({
  title: text.max(90),
  description: text,
  draft: z.boolean().default(false),
  topics: z.array(slug).min(1),
  tags: z.array(slug).min(1),
  pathway: z
    .array(
      z.strictObject({
        section: text,
        description: text,
        tutorials: z
          .array(
            z.union([
              z.strictObject({ guide: slug }),
              z.strictObject({ topic: text, name: text, title: text }),
              z.strictObject({ title: text, link: httpUrl }),
            ])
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
