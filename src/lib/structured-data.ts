import type { JournalEntry } from '@/data/journal'
import { page, type PagePath } from '@/data/pages'
import { shareImage, type Project } from '@/data/projects'
import { siteConfig } from '@/lib/constants'
import { absoluteUrl } from '@/lib/metadata'
import { sectionFor, type Section } from '@/lib/sections'

export type JsonLdObject = Record<string, unknown>

const homeUrl = absoluteUrl('/')
const websiteId = `${homeUrl}#website`
const personId = `${homeUrl}#person`

const websiteReference = { '@id': websiteId }
const personReference = { '@id': personId }

// The author of a project or a story. The full Person sits in the layout's
// block, so this points at it by @id, and also carries the name and address
// Google asks for on an author, so it still reads on its own to a parser that
// takes each block apart:
// https://developers.google.com/search/docs/appearance/structured-data/article#author-bp
const author = {
  '@type': 'Person',
  '@id': personId,
  name: siteConfig.name,
  url: homeUrl,
}

function absoluteAssetUrl(src?: string) {
  if (!src) return undefined
  return src.startsWith('http://') || src.startsWith('https://')
    ? src
    : absoluteUrl(src)
}

// The index page of each section the running head shows.
const SECTION_INDEX: Record<Section, PagePath> = {
  projects: '/projects',
  work: '/work',
  journal: '/journal',
}

// The path a reader takes to a page, as the running head files it: the
// section's index page, then the page itself. Google recommends a typical
// reader's path over the shape of the address, which is why Hackathons sits
// under Projects and Open Source under Work, and says the home page need not
// be a step:
// https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
// A section's own index, Home and About have no trail, so they get none.
function breadcrumb(path: string, name: string): JsonLdObject | null {
  const section = sectionFor(path)
  if (!section) return null
  const index = SECTION_INDEX[section]
  if (index === path) return null
  const pageUrl = absoluteUrl(path)
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: page(index).name, item: absoluteUrl(index) },
      { '@type': 'ListItem', position: 2, name, item: pageUrl },
    ],
  }
}

// A page node's link to its trail, and the trail itself for the graph.
function withBreadcrumb(path: string, name: string) {
  const trail = breadcrumb(path, name)
  return {
    link: trail ? { breadcrumb: { '@id': trail['@id'] } } : {},
    nodes: trail ? [trail] : [],
  }
}

export function getSiteJsonLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: homeUrl,
        name: siteConfig.name,
        alternateName: 'Oriol Morros',
        description: siteConfig.description,
        inLanguage: 'en-GB',
        publisher: personReference,
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: siteConfig.name,
        alternateName: 'Oriol Morros',
        givenName: 'Oriol',
        familyName: 'Morros Vilaseca',
        url: homeUrl,
        image: absoluteUrl('/images/oriol-home.jpg'),
        description: siteConfig.description,
        sameAs: [
          siteConfig.links.github,
          siteConfig.links.linkedin,
          'https://www.tiktok.com/@uriisss_',
        ],
        jobTitle: 'AI Engineer',
        email: siteConfig.links.email,
        worksFor: {
          '@type': 'Organization',
          name: 'Really Good Culture',
          url: 'https://reallygoodculture.com',
        },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'Anglia Ruskin University',
        },
        hasCredential: {
          '@type': 'EducationalOccupationalCredential',
          name: 'BSc (Hons) Software Engineering, First-Class Honours',
          credentialCategory: "Bachelor's degree",
          recognizedBy: {
            '@type': 'CollegeOrUniversity',
            name: 'Anglia Ruskin University',
          },
        },
        knowsAbout: [
          'AI agents',
          'Software engineering',
          'TypeScript',
          'Python',
          'Next.js',
        ],
        homeLocation: {
          '@type': 'Place',
          name: 'London',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'London',
            addressCountry: 'GB',
          },
        },
      },
    ],
  }
}

// Home introduces Oriol in a sentence and then lists the site's parts, so it
// is a page about them rather than their profile. The profile is About (see
// getProfilePageJsonLd).
export function getHomeJsonLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${homeUrl}#webpage`,
    url: homeUrl,
    name: siteConfig.title,
    description: siteConfig.description,
    inLanguage: 'en-GB',
    dateModified: page('/').lastModified,
    isPartOf: websiteReference,
    about: personReference,
  }
}

// About is the page whose whole subject is Oriol, the case Google names for
// ProfilePage ("An 'About Me' page on a blog site"), where a home page that
// mostly leads elsewhere is not:
// https://developers.google.com/search/docs/appearance/structured-data/profile-page
export function getProfilePageJsonLd({
  name,
  description,
}: {
  name: string
  description: string
}): JsonLdObject {
  const pageUrl = absoluteUrl('/about')

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name,
    description,
    inLanguage: 'en-GB',
    dateModified: page('/about').lastModified,
    isPartOf: websiteReference,
    mainEntity: personReference,
  }
}

interface CollectionItem {
  name: string
  path: string
  description?: string
  image?: string
}

interface CollectionJsonLdOptions {
  name: string
  description: string
  path: PagePath
  items: CollectionItem[]
  itemType: 'BlogPosting' | 'SoftwareSourceCode'
}

export function getCollectionJsonLd({
  name,
  description,
  path,
  items,
  itemType,
}: CollectionJsonLdOptions): JsonLdObject {
  const pageUrl = absoluteUrl(path)
  const pageId = `${pageUrl}#webpage`
  const listId = `${pageUrl}#item-list`
  const trail = withBreadcrumb(path, page(path).name)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': pageId,
        url: pageUrl,
        name,
        description,
        inLanguage: 'en-GB',
        dateModified: page(path).lastModified,
        isPartOf: websiteReference,
        mainEntity: { '@id': listId },
        ...trail.link,
      },
      {
        '@type': 'ItemList',
        '@id': listId,
        name,
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => {
          const itemUrl = absoluteUrl(item.path)
          const image = absoluteAssetUrl(item.image)
          const itemId = `${itemUrl}#${
            itemType === 'SoftwareSourceCode' ? 'software' : 'article'
          }`
          return {
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': itemType,
              '@id': itemId,
              url: itemUrl,
              ...(itemType === 'BlogPosting'
                ? { headline: item.name }
                : { name: item.name }),
              ...(item.description
                ? { description: item.description }
                : {}),
              ...(image ? { image } : {}),
            },
          }
        }),
      },
      ...trail.nodes,
    ],
  }
}

export function getWebPageJsonLd({
  name,
  description,
  path,
}: {
  name: string
  description: string
  path: PagePath
}): JsonLdObject {
  const pageUrl = absoluteUrl(path)
  const trail = withBreadcrumb(path, page(path).name)
  const webPage = {
    '@type': 'WebPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name,
    description,
    inLanguage: 'en-GB',
    dateModified: page(path).lastModified,
    isPartOf: websiteReference,
    about: personReference,
    ...trail.link,
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [webPage, ...trail.nodes],
  }
}

export function getProjectJsonLd(project: Project): JsonLdObject {
  if (!project.slug) {
    throw new Error('Project structured data requires a slug')
  }

  const path = `/projects/${project.slug}`
  const pageUrl = absoluteUrl(path)
  const pageId = `${pageUrl}#webpage`
  const projectId = `${pageUrl}#software`
  const trail = withBreadcrumb(path, project.title)
  const image = absoluteAssetUrl(shareImage(project)?.src)
  const awards = project.caseStudy?.awards?.map((award) => award.title) ?? []
  const story = project.caseStudy.story
  const stack = story.facts.find((f) => f.label === 'Stack')?.value.split(', ') ?? []
  const keywords = Array.from(new Set([...project.tags, ...stack]))
  // Teammates as people, linked when their profile is known.
  const contributors = (story.team ?? []).map((m) => ({
    '@type': 'Person',
    name: m.name,
    ...(m.url ? { url: m.url, sameAs: [m.url] } : {}),
  }))

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': pageId,
        url: pageUrl,
        name: project.title,
        description: project.description,
        inLanguage: 'en-GB',
        dateModified: project.lastModified,
        isPartOf: websiteReference,
        mainEntity: { '@id': projectId },
        ...trail.link,
        ...(image
          ? {
              primaryImageOfPage: {
                '@type': 'ImageObject',
                url: image,
              },
            }
          : {}),
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': projectId,
        url: pageUrl,
        name: project.title,
        description: project.description,
        abstract: story.insight,
        codeRepository: project.link,
        // When it was built, as precisely as the data knows it (YYYY-MM-DD,
        // YYYY-MM or YYYY): the start of a build that ran over months.
        dateCreated: project.date,
        keywords,
        author,
        ...(contributors.length > 0 ? { contributor: contributors } : {}),
        mainEntityOfPage: { '@id': pageId },
        ...(image ? { image } : {}),
        ...(awards.length > 0 ? { award: awards } : {}),
      },
      ...trail.nodes,
    ],
  }
}

export function getJournalEntryJsonLd(entry: JournalEntry): JsonLdObject {
  const path = `/journal/${entry.slug}`
  const pageUrl = absoluteUrl(path)
  const pageId = `${pageUrl}#webpage`
  const articleId = `${pageUrl}#article`
  const trail = withBreadcrumb(path, entry.title)
  const description = entry.tagline ?? entry.body[0]
  const image = absoluteAssetUrl(entry.cardImage)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': pageId,
        url: pageUrl,
        name: entry.title,
        description,
        inLanguage: 'en-GB',
        datePublished: entry.published,
        dateModified: entry.lastModified,
        isPartOf: websiteReference,
        mainEntity: { '@id': articleId },
        ...trail.link,
        ...(image
          ? {
              primaryImageOfPage: {
                '@type': 'ImageObject',
                url: image,
              },
            }
          : {}),
      },
      {
        '@type': 'BlogPosting',
        '@id': articleId,
        url: pageUrl,
        headline: entry.title,
        description,
        datePublished: entry.published,
        dateModified: entry.lastModified,
        ...(image ? { image } : {}),
        author,
        inLanguage: 'en-GB',
        isPartOf: { '@id': `${absoluteUrl('/journal')}#webpage` },
        mainEntityOfPage: { '@id': pageId },
      },
      ...trail.nodes,
    ],
  }
}
