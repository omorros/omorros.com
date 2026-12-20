import { expect, test, type Page } from '@playwright/test'
import { journal } from '@/data/journal'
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

test('Home describes Oriol for search engines, with his photo', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b))
  const nodes = blocks.flatMap((b) => b['@graph'] ?? [b])
  const person = nodes.find((n) => n['@type'] === 'Person')
  expect(person.name).toBe(siteConfig.name)
  expect(person.image).toBe(`${SITE}/images/oriol-home.jpg`)
  expect(nodes.find((n) => n['@type'] === 'WebSite').url).toBe(`${SITE}/`)
  const profile = nodes.find((n) => n['@type'] === 'ProfilePage')
  expect(profile.primaryImageOfPage.url).toBe(`${SITE}/images/oriol-home.jpg`)
  expect((await page.request.get('/images/oriol-home.jpg')).status()).toBe(200)
})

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

test('llms.txt lists the core pages, About included, and every project with its link and description', async ({ request }) => {
  const text = await (await request.get('/llms.txt')).text()
  for (const path of ['/', '/about', '/projects', '/hackathons', '/work', '/open-source', '/journal']) {
    expect(text, path).toContain(`](${SITE}${path === '/' ? '/' : path})`)
  }
  expect(text, 'Home no longer tells the life story').not.toMatch(/\[Home\][^\n]*life story/)
  for (const p of projects) {
    expect(text, p.title).toContain(`[${p.title}](${SITE}/projects/${p.slug}): ${p.description.replace(/\.$/, '')}`)
    if (p.caseStudy.dataset) expect(text, `${p.title} dataset`).toContain(p.caseStudy.dataset.url)
  }
})
