import { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/constants'
import { AI_CRAWLERS } from '@/lib/crawlers'

// Every crawler may read every page. The wildcard already lets the AI
// crawlers in, but they are also named in a group of their own, so anyone
// reading this file can see they are welcome. A crawler named in a group
// follows only that group and skips the wildcard, so both groups must always
// carry the same rules.
//
// The hidden travel page is left crawlable on purpose. It is kept out of
// search by its noindex tag, and a crawler that robots.txt turns away never
// reads that tag, so the address could still be listed from a link alone:
// https://developers.google.com/search/docs/crawling-indexing/block-indexing
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      { userAgent: [...AI_CRAWLERS], allow: '/' },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  }
}
