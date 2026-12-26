/** Bioschemas TrainingMaterial, close to what the GTN emits: https://bioschemas.org/profiles/TrainingMaterial */
import { SITE } from '../site.config.mjs';
import { type Guide, absolute, allGuides, credit, loadPerson, published, relatedLinks, updated } from './site-data';

const LICENSES: Record<string, string> = { 'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/' };

function contributor(id: string) {
  const { name, kind, orcid, url, grant } = loadPerson(id);
  return {
    '@type': kind === 'person' ? 'Person' : kind === 'grant' ? 'Grant' : 'Organization',
    name,
    ...(orcid ? { '@id': `https://orcid.org/${orcid}` } : {}),
    ...(url ? { url } : {}),
    ...(grant ? { identifier: grant } : {}),
  };
}

const isGrant = (id: string) => loadPerson(id).kind === 'grant';

/** TeSS rejects a whole guide if one mention has no address, so tools built into Galaxy are left out. */
function mentions({ depends }: Guide) {
  const tools = depends.tools.flatMap(({ id, name, version }) => {
    const [, owner, repository] = /^toolshed\.g2\.bx\.psu\.edu\/repos\/([^/]+)\/([^/]+)\//.exec(id) ?? [];
    if (!owner) return [];
    const url = `https://toolshed.g2.bx.psu.edu/view/${owner}/${repository}`;
    return [{ '@type': 'SoftwareApplication', name, softwareVersion: version, identifier: id, url }];
  });
  return [
    { '@type': 'SoftwareApplication', name: 'Galaxy', url: 'https://galaxyproject.org/' },
    ...tools,
    ...depends.datasets.map(({ name, url }) => ({ '@type': 'Dataset', name, url })),
  ];
}

export function guideJsonLd(guide: Guide) {
  const { data } = guide;
  const url = absolute(guide.url);
  const { authorship = [], editing = [], funding = [], ...others } = data.contributions;
  const helpers = new Set([...editing, ...Object.values(others).flatMap((ids) => ids ?? [])]);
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
    creativeWorkStatus: data.draft ? 'Under development' : 'Active',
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
    // Text in Markdown, which training registries show with its name
    competencyRequired: relatedLinks(data.requirements, allGuides()).map(({ title, href }) =>
      href ? `[${title}](${absolute(href)})` : title
    ),
    mentions: mentions(guide),
    // schema.org allows only people and organisations as authors, so the agents are named in words
    creditText: credit(guide),
    digitalSourceType: `https://schema.org/${authorship.length || editing.length ? 'CompositeWith' : ''}TrainedAlgorithmicMediaDigitalSource`,
    publishingPrinciples: absolute('/about/'),
    author: authorship.length ? authorship.map(contributor) : [organisation],
    maintainer: data.maintainers.map(contributor),
    contributor: [...helpers].filter((id) => !authorship.includes(id)).map(contributor),
    funder: funding.filter((id) => !isGrant(id)).map(contributor),
    funding: funding.filter(isGrant).map(contributor),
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
