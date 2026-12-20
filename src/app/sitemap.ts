import { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/constants'
import { projects } from '@/data/projects'
import { journal } from '@/data/journal'
import { pages } from '@/data/pages'

// Every public page with the date it last changed in a way that matters to
// search engines (see src/data/pages.ts for what counts). No priority or
// change frequency: Google ignores both.
export default function sitemap(): MetadataRoute.Sitemap {
  const projectPages = projects.map((p) => ({
    url: `${siteConfig.url}/projects/${p.slug}`,
    lastModified: p.lastModified,
  }))

  const journalPages = journal.map((e) => ({
    url: `${siteConfig.url}/journal/${e.slug}`,
    lastModified: e.lastModified,
  }))

  return [
    ...pages.map(({ path, lastModified }) => ({
      url: new URL(path, `${siteConfig.url}/`).toString(),
      lastModified,
    })),
    ...projectPages,
    ...journalPages,
  ]
}
