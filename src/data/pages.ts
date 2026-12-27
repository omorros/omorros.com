import { groups, hackathonProjects, type Project } from '@/data/projects'

// The site's top-level pages, in sitemap order, with the name each one goes
// by in breadcrumbs and the date it last changed in a way search engines care
// about. The sitemap and each page's structured data both read the date from
// here, so the two always agree. Project and journal pages keep their own
// date in their data files (lastModified).
//
// Google and Bing trust a sitemap date only while it stays accurate, and
// Google counts a change as significant when it touches a page's main
// content, its links or its structured data, but not its template:
// https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
// The rebrand of 20 December 2026 rewrote the main content, the links or the
// structured data of every page but Journal, whose stories, lines and links
// read as before, so Journal keeps its older date. About was rewritten on 25
// December 2026. A change to the
// running head, the footer, or the site-wide WebSite and Person data does not
// move any date, as it is the same on every page.

const REBRAND = '2026-12-20'

// The newest of a page's own date and the projects it lists, so adding or
// editing a project also dates the page that shows its card.
function newest(pageDate: string, list: Project[]) {
  return [pageDate, ...list.map((p) => p.lastModified)].sort().at(-1)!
}

export const pages = [
  { path: '/', name: 'Home', lastModified: REBRAND },
  { path: '/about', name: 'About', lastModified: '2026-12-25' },
  { path: '/projects', name: 'Projects', lastModified: newest(REBRAND, [...groups.featured, ...groups.more]) },
  { path: '/hackathons', name: 'Hackathons', lastModified: newest(REBRAND, hackathonProjects) },
  { path: '/work', name: 'Work', lastModified: REBRAND },
  { path: '/open-source', name: 'Open Source', lastModified: REBRAND },
  { path: '/journal', name: 'Journal', lastModified: '2026-10-10' },
] as const

export type PagePath = (typeof pages)[number]['path']

export function page(path: PagePath) {
  return pages.find((p) => p.path === path)!
}
