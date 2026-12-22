import { expect, test, type Page } from '@playwright/test'
import sitemap from '@/app/sitemap'
import { journal } from '@/data/journal'
import { projects } from '@/data/projects'
import { PHONE, scrollThrough, sidewaysScroll } from './helpers'

// Every page in the sitemap, on a laptop and on a phone: no errors, every
// image loads and is described, and nothing scrolls sideways. Then every
// page, with the 404 and the hidden travel page, shows its title and files
// itself under the right section of the running head. New projects and
// journal entries are covered as soon as they are in the sitemap.

const paths = sitemap().map((entry) => new URL(entry.url).pathname)

// Vercel's analytics scripts only exist once deployed.
const ignorable = (text: string) => text.includes('/_vercel/')

async function checkPage(page: Page, path: string) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !ignorable(m.text() + (m.location().url ?? ''))) errors.push(m.text())
  })

  // 'load', not 'networkidle': a page with a video may keep fetching it.
  const response = await page.goto(path, { waitUntil: 'load' })
  expect(response?.status(), 'status').toBe(200)
  await expect(page.locator('h1').first()).toBeVisible()
  await scrollThrough(page)
  // Bring each image a visitor can see into view, as they would, and wait for
  // it. Lazy images only load near the screen.
  const imgs = page.locator('main img')
  for (let i = 0; i < (await imgs.count()); i++) {
    const img = imgs.nth(i)
    if (!(await img.isVisible())) continue
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete), { timeout: 15_000 }).toBe(true)
  }

  const images = await page.locator('main img').evaluateAll((imgs) =>
    (imgs as HTMLImageElement[]).map((i) => ({
      src: i.currentSrc || i.src,
      broken: i.complete && i.naturalWidth === 0,
      alt: i.getAttribute('alt'),
      // Hidden, or the picture on a control that is already named ('Play ...').
      decorative: Boolean(i.closest('[aria-hidden="true"], button[aria-label], a[aria-label]')),
    })),
  )
  expect(images.filter((i) => i.broken).map((i) => i.src), 'broken images').toEqual([])
  expect(images.filter((i) => !i.decorative && !i.alt?.trim()).map((i) => i.src), 'images with no description').toEqual([])
  expect(await sidewaysScroll(page), 'sideways scroll').toBe(0)
  expect(errors, 'console errors').toEqual([])
}

for (const path of paths) {
  test(`${path} on a laptop`, async ({ page }) => {
    await checkPage(page, path)
  })
}

test.describe('on a phone', () => {
  test.use(PHONE)
  for (const path of paths) {
    test(`${path} on a phone`, async ({ page }) => {
      await checkPage(page, path)
    })
  }
})

// Each page's title, and the section the running head underlines: Projects
// holds /projects, its case studies and /hackathons, Work holds /work and
// /open-source, Journal holds /journal and its stories. About and the 404 sit
// outside them, and Home has no running head at all.
type Section = 'Projects' | 'Work' | 'Journal' | null
const PAGES: { path: string; title: string; section: Section }[] = [
  { path: '/about', title: 'About', section: null },
  { path: '/projects', title: 'Projects', section: 'Projects' },
  { path: '/hackathons', title: 'Hackathons', section: 'Projects' },
  { path: '/work', title: 'Work', section: 'Work' },
  { path: '/open-source', title: 'Open Source', section: 'Work' },
  { path: '/journal', title: 'Journal', section: 'Journal' },
  { path: '/journal/travel', title: 'Traveling', section: 'Journal' },
  { path: '/no-such-page', title: 'Nothing here', section: null },
  ...projects.map((p) => ({ path: `/projects/${p.slug}`, title: p.title, section: 'Projects' as const })),
  ...journal.map((e) => ({ path: `/journal/${e.slug}`, title: e.title, section: 'Journal' as const })),
]
const INDEX: Record<string, string> = { Projects: '/projects', Work: '/work', Journal: '/journal' }

test('the table below covers every page in the sitemap', () => {
  const listed = new Set(['/', ...PAGES.map((p) => p.path)])
  expect(paths.filter((p) => !listed.has(p))).toEqual([])
})

test('Home shows its greeting and has no running head', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main h1')).toHaveText('Hola!')
  await expect(page.getByRole('banner')).toHaveCount(0)
})

for (const { path, title, section } of PAGES) {
  test(`${path} shows "${title}" and underlines ${section ?? 'no section'}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('main h1')).toHaveText(title)
    await expect(page.locator('main')).toHaveCount(1)

    const nav = page.getByRole('banner').getByRole('navigation')
    await expect(nav.getByRole('link')).toHaveText(['Work', 'Projects', 'Journal'])
    await expect(nav.locator('[aria-current]')).toHaveCount(section ? 1 : 0)
    if (section) {
      // 'page' on the section's own page, 'true' on a page inside it.
      const current = nav.getByRole('link', { name: section, exact: true })
      await expect(current).toHaveAttribute('aria-current', path === INDEX[section] ? 'page' : 'true')
      expect(await current.evaluate((a) => getComputedStyle(a).textDecorationLine)).toContain('underline')
    }
  })
}

// A page shorter than the window keeps its footer, and the endpaper under
// it, at the bottom of the window.
// home-about-work.spec.ts checks the same for Home, and short screens.
for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test.describe(`at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport })

    for (const path of ['/open-source', '/no-such-page']) {
      test(`${path} has its footer and the endpaper at the bottom of the window`, async ({ page }) => {
        await page.goto(path)
        const foot = await page.getByRole('contentinfo').evaluate((f) => f.getBoundingClientRect().bottom)
        const paper = await page.locator('[data-endpaper]').evaluate((e) => e.getBoundingClientRect().toJSON())
        expect(Math.abs(paper.top - foot)).toBeLessThanOrEqual(1)
        expect(Math.abs(viewport.height - paper.bottom)).toBeLessThanOrEqual(1)
        expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
      })
    }
  })
}
