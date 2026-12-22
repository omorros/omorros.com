import { expect, test, type Page } from '@playwright/test'
import { journal } from '@/data/journal'
import { pages } from '@/data/pages'
import { groups, hackathonProjects, projects } from '@/data/projects'
import { siteConfig } from '@/lib/constants'
import { AI_CRAWLERS } from '@/lib/crawlers'
import { siteCardAlt } from '@/lib/metadata'

// What search engines, social sites and AI assistants read: each page's
// title, canonical link and share card, the structured data, the sitemap,
// robots.txt and llms.txt. All of it comes from the page metadata and the
// project files, so a new or edited project shows up without anyone touching
// these.

const SITE = siteConfig.url
const suffix = ` | ${siteConfig.name}`

// Every public page with its title and the share card it points to.
const PAGES = [
  { path: '/', title: siteConfig.title, image: '/opengraph-image', alt: siteCardAlt },
  ...[
    ['/about', 'About'],
    ['/projects', 'Projects'],
    ['/hackathons', 'Hackathons'],
    ['/work', 'Work'],
    ['/open-source', 'Open Source'],
    ['/journal', 'Journal'],
  ].map(([path, title]) => ({ path, title: `${title}${suffix}`, image: '/opengraph-image', alt: siteCardAlt })),
  ...projects.map((p) => ({
    path: `/projects/${p.slug}`,
    title: `${p.title}${suffix}`,
    image: `/projects/${p.slug}/opengraph-image`,
    alt: `${p.title}, with its one-line description, on a white card`,
  })),
  ...journal.map((e) => ({
    path: `/journal/${e.slug}`,
    title: `${e.title}${suffix}`,
    image: e.shareImage ?? '/opengraph-image',
    alt: e.shareImage ? (e.shareImageAlt ?? e.title) : siteCardAlt,
  })),
]

const meta = (page: Page, attr: 'property' | 'name', key: string) =>
  page.locator(`meta[${attr}="${key}"]`).first().getAttribute('content')

for (const { path, title, image, alt } of PAGES) {
  test(`${path}: title, canonical link and share card`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveTitle(title)
    // Next writes Home's address without its closing slash.
    const url = `${SITE}${path === '/' ? '' : path}`
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url)
    expect(await meta(page, 'property', 'og:url')).toBe(url)
    expect(await meta(page, 'property', 'og:image')).toBe(`${SITE}${image}`)
    expect(await meta(page, 'property', 'og:image:alt')).toBe(alt)
    expect(await meta(page, 'name', 'twitter:image:alt')).toBe(alt)
    expect(alt, 'no middot in the share card description').not.toContain('·')
    expect(await meta(page, 'name', 'robots')).toContain('index')
    expect(await meta(page, 'name', 'robots')).not.toContain('noindex')
  })
}

test('the hidden travel page is kept out of search engines', async ({ page }) => {
  await page.goto('/journal/travel', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveTitle(`Traveling${suffix}`)
  expect(await meta(page, 'name', 'robots')).toContain('noindex')
})

test('every share card the pages point to is a PNG that exists', async ({ request }) => {
  for (const image of new Set(PAGES.map((p) => p.image))) {
    const res = await request.get(image)
    expect(res.status(), image).toBe(200)
    expect(res.headers()['content-type'], image).toBe('image/png')
  }
})

// Every structured data node on a page, from every block.
async function graphOf(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b))
  return blocks.flatMap((b) => b['@graph'] ?? [b])
}

test('Home describes Oriol for search engines, with his photo, names and profiles', async ({ page }) => {
  const nodes = await graphOf(page, '/')
  const person = nodes.find((n) => n['@type'] === 'Person')
  expect(person.name).toBe(siteConfig.name)
  expect([person.givenName, person.familyName]).toEqual(['Oriol', 'Morros Vilaseca'])
  expect(person.image).toBe(`${SITE}/images/oriol-home.jpg`)
  expect(person.sameAs).toEqual(expect.arrayContaining([siteConfig.links.github, siteConfig.links.linkedin]))
  expect(person.worksFor.name).toBe('Really Good Culture')
  expect(nodes.find((n) => n['@type'] === 'WebSite').url).toBe(`${SITE}/`)
  // Home is a page about Oriol; their profile page is About.
  expect(nodes.filter((n) => n['@type'] === 'ProfilePage')).toEqual([])
  const home = nodes.find((n) => n['@type'] === 'WebPage')
  expect(home.about['@id']).toBe(person['@id'])
  expect((await page.request.get('/images/oriol-home.jpg')).status()).toBe(200)
})

test('About is the profile page, with Oriol as its main entity', async ({ page }) => {
  const nodes = await graphOf(page, '/about')
  const person = nodes.find((n) => n['@type'] === 'Person')
  const profile = nodes.find((n) => n['@type'] === 'ProfilePage')
  expect(profile.url).toBe(`${SITE}/about`)
  expect(profile.mainEntity['@id']).toBe(person['@id'])
  expect(profile.dateModified).toBe(pages.find((p) => p.path === '/about')!.lastModified)
})

// Pages inside a section carry a trail of two steps, the section's index then
// the page itself, as the running head files them. Top-level pages carry none.
const TRAILS: [path: string, parent: string, parentPath: string, name: string][] = [
  ['/hackathons', 'Projects', '/projects', 'Hackathons'],
  ['/open-source', 'Work', '/work', 'Open Source'],
  ...projects.map((p): [string, string, string, string] => [`/projects/${p.slug}`, 'Projects', '/projects', p.title]),
  ...journal.map((e): [string, string, string, string] => [`/journal/${e.slug}`, 'Journal', '/journal', e.title]),
]

for (const [path, parent, parentPath, name] of TRAILS) {
  test(`${path}: the breadcrumb runs ${parent}, then ${name}`, async ({ page }) => {
    const nodes = await graphOf(page, path)
    const trail = nodes.find((n) => n['@type'] === 'BreadcrumbList')
    const steps = trail.itemListElement as { position: number; name: string; item: string }[]
    expect(steps).toEqual([
      { '@type': 'ListItem', position: 1, name: parent, item: `${SITE}${parentPath}` },
      { '@type': 'ListItem', position: 2, name, item: `${SITE}${path}` },
    ])
    const pageNode = nodes.find((n) => n['@id'] === `${SITE}${path}#webpage`)
    expect(pageNode.breadcrumb['@id']).toBe(trail['@id'])
  })
}

test('top-level pages have no breadcrumb', async ({ page }) => {
  for (const path of ['/', '/about', '/projects', '/work', '/journal']) {
    const nodes = await graphOf(page, path)
    expect(nodes.filter((n) => n['@type'] === 'BreadcrumbList'), path).toEqual([])
  }
})

for (const entry of journal) {
  test(`${entry.title}: the story names its author and its date`, async ({ page }) => {
    const nodes = await graphOf(page, `/journal/${entry.slug}`)
    const post = nodes.find((n) => n['@type'] === 'BlogPosting')
    expect(post.author).toMatchObject({ '@type': 'Person', name: siteConfig.name, url: `${SITE}/` })
    expect(post.datePublished).toBe(entry.published)
    expect(post.dateModified).toBe(entry.lastModified)
  })
}

// A listing page's structured data names every item the page links to, once
// each, and nothing else.
for (const path of ['/projects', '/hackathons', '/journal']) {
  test(`${path} lists what it shows for search engines`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    const shown = await page
      .locator('main a[href^="/projects/"], main a[href^="/journal/"]')
      .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))])
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
    const list = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? []).find((n: { '@type': string }) => n['@type'] === 'ItemList')
    expect(list.numberOfItems).toBe(shown.length)
    const urls = list.itemListElement.map((e: { item: { url: string } }) => e.item.url)
    expect([...urls].sort()).toEqual(shown.map((href) => `${SITE}${href}`).sort())
  })
}

for (const project of projects) {
  test(`${project.title}: structured data carries the story`, async ({ page }) => {
    await page.goto(`/projects/${project.slug}`, { waitUntil: 'domcontentloaded' })
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
    const graph = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? [])
    const code = graph.find((n: { '@type': string }) => n['@type'] === 'SoftwareSourceCode')
    const webPage = graph.find((n: { '@type': string }) => n['@type'] === 'WebPage')
    expect(code.abstract).toBe(project.caseStudy.story.insight)
    expect(webPage.dateModified).toBe(project.lastModified)
    expect(code.dateCreated).toBe(project.date)
    expect(code.author).toMatchObject({ '@type': 'Person', name: siteConfig.name, url: `${SITE}/` })
    const team = project.caseStudy.story.team ?? []
    expect((code.contributor ?? []).map((c: { name: string }) => c.name)).toEqual(team.map((m) => m.name))
  })
}

test('the sitemap lists every public page, and not the hidden travel page', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const expected = PAGES.map((p) => (p.path === '/' ? `${SITE}/` : `${SITE}${p.path}`))
  expect([...locs].sort()).toEqual([...expected].sort())
  expect(xml).not.toContain('/journal/travel')
})

test('the sitemap gives each page the date its data gives it', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const dates = Object.fromEntries(
    [...xml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [new URL(m[1]).pathname, m[2]]),
  )
  for (const p of pages) expect(dates[p.path], p.path).toBe(p.lastModified)
  for (const p of projects) expect(dates[`/projects/${p.slug}`], p.slug).toBe(p.lastModified)
  for (const e of journal) expect(dates[`/journal/${e.slug}`], e.slug).toBe(e.lastModified)
})

test('the sitemap dates each listing page by its newest project', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const dateOf = (path: string) =>
    xml.match(new RegExp(`<loc>${SITE}${path}</loc>\\s*<lastmod>([^<]+)</lastmod>`))?.[1].slice(0, 10)
  const newest = (list: typeof projects) => list.map((p) => p.lastModified).sort().at(-1)!
  expect(dateOf('/projects')! >= newest([...groups.featured, ...groups.more])).toBe(true)
  expect(dateOf('/hackathons')! >= newest(hackathonProjects)).toBe(true)
})

test('robots.txt lets every crawler in, names each AI crawler, and points at the sitemap', async ({ request }) => {
  const text = await (await request.get('/robots.txt')).text()
  expect(text).toMatch(/User-Agent: \*\s+Allow: \//i)
  // Nothing at all is disallowed, so the hidden travel page's noindex can be read.
  expect(text).not.toMatch(/^\s*Disallow:/im)
  const groups = text.split(/\n\s*\n/)
  for (const crawler of AI_CRAWLERS) {
    const group = groups.find((g) => g.split('\n').includes(`User-Agent: ${crawler}`))
    expect(group, `${crawler} has its own group`).toBeDefined()
    expect(group, `${crawler} may read the whole site`).toMatch(/^Allow: \/$/m)
  }
  expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`)
})

test('llms.txt lists the core pages, About included, every project and every story, and links the full text', async ({ request }) => {
  const text = await (await request.get('/llms.txt')).text()
  for (const path of ['/', '/about', '/projects', '/hackathons', '/work', '/open-source', '/journal']) {
    expect(text, path).toContain(`](${SITE}${path === '/' ? '/' : path})`)
  }
  expect(text, 'Home no longer tells the life story').not.toMatch(/\[Home\][^\n]*life story/)
  for (const p of projects) {
    expect(text, p.title).toContain(`[${p.title}](${SITE}/projects/${p.slug}): ${p.description.replace(/\.$/, '')}`)
    if (p.caseStudy.dataset) expect(text, `${p.title} dataset`).toContain(p.caseStudy.dataset.url)
  }
  for (const e of journal) expect(text, e.title).toContain(`[${e.title}](${SITE}/journal/${e.slug})`)
  expect(text).toContain(`](${SITE}/llms-full.txt)`)
})

test('llms-full.txt holds every case study and story, and links each page', async ({ request }) => {
  const text = await (await request.get('/llms-full.txt')).text()
  for (const p of projects) {
    expect(text, p.title).toContain(`### [${p.title}](${SITE}/projects/${p.slug})`)
    expect(text, `${p.title} context`).toContain(p.caseStudy.story.context)
  }
  for (const e of journal) {
    expect(text, e.title).toContain(`### [${e.title}](${SITE}/journal/${e.slug})`)
    expect(text, `${e.title} opening`).toContain(e.body[0].slice(0, 60))
  }
  expect(text).not.toContain('/journal/travel')
})

// A search result should be the page, not a machine copy of it, so both files
// tell search engines not to index them while assistants can still read them.
for (const path of ['/llms.txt', '/llms-full.txt']) {
  test(`${path} is plain text kept out of search results`, async ({ request }) => {
    const res = await request.get(path)
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toBe('text/plain; charset=UTF-8')
    expect(res.headers()['x-robots-tag']).toBe('noindex')
  })
}
