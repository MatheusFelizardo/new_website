/**
 * Schema.org JSON-LD builders.
 *
 * Every page emits the site-wide `Person` + `WebSite` nodes (see BaseHead), so
 * page-level schemas can point at them by `@id` instead of repeating the data.
 */
import { education, experience, profile, skills } from '@/data/profile';
import { htmlLang, type Lang } from '@/i18n/ui';

export type Schema = Record<string, unknown>;

const CONTEXT = 'https://schema.org';

export const schemaIds = (site: URL) => ({
  person: new URL('/#person', site).toString(),
  website: new URL('/#website', site).toString(),
});

export function personSchema(site: URL, image?: string): Schema {
  const current = experience.find((job) => !job.end);
  return {
    '@context': CONTEXT,
    '@type': 'Person',
    '@id': schemaIds(site).person,
    name: profile.name,
    url: site.toString(),
    ...(image ? { image } : {}),
    jobTitle: 'Software Engineer',
    email: `mailto:${profile.email}`,
    sameAs: [profile.social.github, profile.social.linkedin],
    knowsLanguage: ['pt-BR', 'en'],
    knowsAbout: skills,
    alumniOf: education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school })),
    ...(current ? { worksFor: { '@type': 'Organization', name: current.company } } : {}),
  };
}

export function websiteSchema(site: URL): Schema {
  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    '@id': schemaIds(site).website,
    name: profile.name,
    url: site.toString(),
    inLanguage: Object.values(htmlLang),
    publisher: { '@id': schemaIds(site).person },
  };
}

/** Home page: a profile page about the site owner. */
export function profilePageSchema(site: URL, url: string, lang: Lang): Schema {
  const ids = schemaIds(site);
  return {
    '@context': CONTEXT,
    '@type': 'ProfilePage',
    url: new URL(url, site).toString(),
    inLanguage: htmlLang[lang],
    isPartOf: { '@id': ids.website },
    mainEntity: { '@id': ids.person },
  };
}

export interface PostSummary {
  title: string;
  description: string;
  url: string;
  datePublished: Date;
  dateModified?: Date;
}

export function blogSchema(
  site: URL,
  opts: { name: string; description: string; url: string; lang: Lang; posts: PostSummary[] },
): Schema {
  const ids = schemaIds(site);
  return {
    '@context': CONTEXT,
    '@type': 'Blog',
    '@id': new URL(`${opts.url}#blog`, site).toString(),
    name: opts.name,
    description: opts.description,
    url: new URL(opts.url, site).toString(),
    inLanguage: htmlLang[opts.lang],
    isPartOf: { '@id': ids.website },
    author: { '@id': ids.person },
    blogPost: opts.posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      description: p.description,
      url: new URL(p.url, site).toString(),
      datePublished: p.datePublished.toISOString(),
      dateModified: (p.dateModified ?? p.datePublished).toISOString(),
      author: { '@id': ids.person },
    })),
  };
}

export function blogPostingSchema(
  site: URL,
  opts: PostSummary & { lang: Lang; blogUrl: string; image: string; tags: string[]; wordCount?: number },
): Schema {
  const ids = schemaIds(site);
  const url = new URL(opts.url, site).toString();
  return {
    '@context': CONTEXT,
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: opts.title,
    description: opts.description,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: [opts.image],
    datePublished: opts.datePublished.toISOString(),
    dateModified: (opts.dateModified ?? opts.datePublished).toISOString(),
    inLanguage: htmlLang[opts.lang],
    author: { '@type': 'Person', '@id': ids.person, name: profile.name, url: site.toString() },
    publisher: { '@id': ids.person },
    isPartOf: { '@id': new URL(`${opts.blogUrl}#blog`, site).toString() },
    ...(opts.tags.length ? { keywords: opts.tags.join(', ') } : {}),
    ...(opts.wordCount ? { wordCount: opts.wordCount } : {}),
  };
}

export function breadcrumbSchema(site: URL, items: { name: string; url: string }[]): Schema {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: new URL(item.url, site).toString(),
    })),
  };
}

/** Serialize for a <script> tag; escapes `<` so content can't close the tag early. */
export const serializeSchema = (schema: Schema) => JSON.stringify(schema).replace(/</g, '\\u003c');
