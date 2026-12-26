/** Bioschemas TrainingMaterial, close to what the GTN emits: https://bioschemas.org/profiles/TrainingMaterial */
import { SITE } from '../site.config.mjs';
import { type Guide, absolute, allGuides, loadPerson, published, relatedLinks, updated } from './site-data';

const LICENSES: Record<string, string> = { 'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/' };

function person(id: string) {
  const { name, kind, orcid } = loadPerson(id);
  return {
    '@type': kind === 'person' ? 'Person' : kind === 'grant' ? 'Grant' : 'Organization',
    name,
    ...(orcid ? { '@id': `https://orcid.org/${orcid}` } : {}),
  };
}

export function guideJsonLd(guide: Guide) {
  const { data, depends } = guide;
  const url = absolute(guide.url);
  const { authorship = [], funding = [], ...others } = data.contributions;
  const organisation = { '@type': 'Organization', name: SITE.name, url: SITE.url };
  return {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    'http://purl.org/dc/terms/conformsTo': {
      '@id': 'https://bioschemas.org/profiles/TrainingMaterial/1.0-RELEASE',
      '@type': 'CreativeWork',
    },
    '@id': url,
    identifier: url,
    url,
    name: data.title,
    description: data.tease,
    keywords: data.tags,
    inLanguage: 'en',
    isAccessibleForFree: true,
    license: LICENSES[data.license] ?? `https://spdx.org/licenses/${data.license}.html`,
    creativeWorkStatus: data.draft ? 'Draft' : 'Active',
    learningResourceType: data.guide_type === 'tutorial' ? 'hands-on tutorial' : 'how-to',
    educationalLevel: data.level === 'Introductory' ? 'Beginner' : data.level,
    audience: { '@type': 'EducationalAudience', educationalRole: 'Students and researchers' },
    timeRequired: `PT${data.time_estimation}`,
    teaches: data.objectives,
    abstract: [...data.questions, ...data.key_points].join(' '),
    about: data.edam_ontology.map((id) => ({
      '@type': 'DefinedTerm',
      '@id': `http://edamontology.org/${id}`,
      inDefinedTermSet: 'http://edamontology.org',
      termCode: id,
      url: `https://edamontology.org/${id}`,
    })),
    competencyRequired: relatedLinks(data.requirements, allGuides()).map(({ title, href }) =>
      href ? absolute(href) : title
    ),
    mentions: depends.tools.map((tool) => ({
      '@type': 'SoftwareApplication',
      name: tool.name,
      softwareVersion: tool.version,
      identifier: tool.id,
    })),
    author: authorship.length ? authorship.map(person) : [organisation],
    contributor: [...new Set([...data.maintainers, ...Object.values(others).flatMap((ids) => ids ?? [])])].map(person),
    funder: funding.map(person),
    publisher: organisation,
    ...(data.draft
      ? {}
      : {
          datePublished: published(guide),
          dateModified: updated(guide),
          version: data.version_history[0].version,
        }),
  };
}
