import { expect, test, type Locator, type Page } from '@playwright/test'
import { roles } from '@/data/work'
import { siteConfig } from '@/lib/constants'
import { sidewaysScroll } from './helpers'

// Home, About, Work, Open source and the 404: the contents rows and their
// numerals, the places on About, the roles on Work, and the layouts that must
// hold on small and short screens.

const ROWS = [
  { name: 'About', href: '/about', numeral: 'I' },
  { name: 'Work', href: '/work', numeral: 'II' },
  { name: 'Projects', href: '/projects', numeral: 'III' },
  { name: 'Journal', href: '/journal', numeral: 'IV' },
]

const contents = (page: Page) => page.getByRole('navigation', { name: 'Contents' }).getByRole('link')
const footer = (page: Page) => page.getByRole('contentinfo')

// The four rows, in order, each a link with its numeral on the right.
async function expectContents(page: Page) {
  const rows = contents(page)
  await expect(rows).toHaveCount(ROWS.length)
  for (const [i, row] of ROWS.entries()) {
    await expect(rows.nth(i)).toHaveAttribute('href', row.href)
    await expect(rows.nth(i).locator('.dot-value')).toHaveText(row.numeral)
    await expect(rows.nth(i)).toContainText(row.name)
  }
}

const box = (el: Locator) =>
  el.evaluate((node) => {
    const r = node.getBoundingClientRect()
    return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right, width: r.width, height: r.height }
  })

test.describe('Home', () => {
  test('says hola, introduces Oriol with a link to About, and lists the four numbered rows', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola!')
    await expect(page.locator('main p').first()).toHaveText(
      'I’m Oriol Morros, an AI engineer in London, building retail intelligence tools at RGC.',
    )
    await expect(page.locator('main').getByRole('link', { name: 'Oriol Morros' })).toHaveAttribute('href', '/about')
    await expectContents(page)
    // The photo, the icon row and the section cards are gone.
    await expect(page.locator('main img, main svg')).toHaveCount(0)
  })

  test('a row grows a little under the pointer, and stays still with reduced motion', async ({ page }) => {
    await page.goto('/')
    const work = contents(page).nth(1)
    await work.hover()
    await expect.poll(() => work.evaluate((a) => getComputedStyle(a).transform)).toBe('matrix(1.05, 0, 0, 1.05, 0, 0)')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mouse.move(0, 0)
    await work.hover()
    // Tailwind's scale-100 leaves an identity matrix rather than none: either means no growth.
    await expect
      .poll(() => work.evaluate((a) => getComputedStyle(a).transform))
      .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  })

  // One screen with the footer and the endpaper at the bottom of the window,
  // on a laptop and on a phone held upright.
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]) {
    test.describe(`at ${viewport.width} by ${viewport.height}`, () => {
      test.use({ viewport })

      test('fits one screen, with the footer and then the endpaper at its bottom', async ({ page }) => {
        await page.goto('/')
        const overflow = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
        expect(overflow).toBeLessThanOrEqual(0)
        const foot = await box(footer(page))
        const paper = await box(page.locator('[data-endpaper]'))
        expect(Math.abs(paper.top - foot.bottom)).toBeLessThanOrEqual(1)
        expect(viewport.height - paper.bottom).toBeGreaterThanOrEqual(0)
        expect(viewport.height - paper.bottom).toBeLessThanOrEqual(4)
      })
    })
  }

  // Oriol: Home must not scroll, also in a browser window that is not full
  // screen. The space around the column, the footer's padding and the
  // endpaper all give way before the page scrolls.
  for (const [width, height] of [
    [1920, 1000],
    [1440, 760],
    [1366, 640],
    [1280, 680],
    [1280, 600],
    [1024, 600],
    [1280, 540],
    [768, 1000],
    [414, 700],
    [390, 664],
    [375, 560],
    [375, 548],
    // Phones on their side, where Home opens as a spread.
    [667, 375],
    [750, 342],
    [812, 375],
    [844, 390],
    [932, 430],
  ]) {
    test.describe(`in a ${width} by ${height} window`, () => {
      test.use({ viewport: { width, height } })

      test('does not scroll, and the rows, the footer and the endpaper all fit', async ({ page }) => {
        await page.goto('/')
        expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
        expect(await sidewaysScroll(page)).toBe(0)
        const title = await box(page.getByRole('heading', { level: 1 }))
        expect(title.top).toBeGreaterThanOrEqual(24)
        const foot = await box(footer(page))
        const paper = await box(page.locator('[data-endpaper]'))
        const rows = contents(page)
        for (let i = 0; i < ROWS.length; i++) expect((await box(rows.nth(i))).bottom, ROWS[i].name).toBeLessThanOrEqual(foot.top)
        expect(Math.abs(paper.top - foot.bottom)).toBeLessThanOrEqual(1)
        expect(Math.abs(height - paper.bottom)).toBeLessThanOrEqual(1)
      })
    })
  }

  // Review Focus 3: on short screens the page scrolls, and the footer stays
  // under the rows instead of covering them.
  for (const viewport of [
    { width: 375, height: 640 },
    { width: 812, height: 375 },
  ]) {
    test.describe(`on a short ${viewport.width} by ${viewport.height} screen`, () => {
      test.use({ viewport, isMobile: true, hasTouch: true })

      test('every row sits above the footer, and nothing scrolls sideways', async ({ page }) => {
        await page.goto('/')
        const footTop = (await box(footer(page))).top
        const linksTop = (await box(footer(page).getByRole('link').first())).top
        const rows = contents(page)
        await expect(rows).toHaveCount(ROWS.length)
        for (let i = 0; i < ROWS.length; i++) {
          const row = await box(rows.nth(i))
          expect(row.bottom, ROWS[i].name).toBeLessThanOrEqual(footTop)
          expect(row.bottom, ROWS[i].name).toBeLessThan(linksTop)
        }
        expect(await sidewaysScroll(page)).toBe(0)
      })
    })
  }
})

test.describe('About', () => {
  const PLACES = [
    { name: 'London', years: 'since 2026' },
    { name: 'Cambridge', years: '2023 to 2026' },
    { name: 'Manresa', years: '2005 to 2023' },
  ]
  const portrait = (page: Page) => page.getByRole('img', { name: /^Oriol/ })
  const photo = (page: Page, name: string) => page.getByRole('img', { name, exact: true })

  test('introduces Oriol, then shows the three places with their years and the note on London', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('About')
    await expect(page.locator('main p').first()).toHaveText('I’m an AI engineer from Barcelona, living in London.')
    await expect(page.locator('main p').getByRole('link', { name: 'hackathons' })).toHaveAttribute('href', '/hackathons')

    const figures = page.locator('main figure')
    await expect(figures).toHaveCount(PLACES.length)
    for (const [i, place] of PLACES.entries()) {
      await expect(figures.nth(i).getByRole('img', { name: place.name })).toBeVisible()
      await expect(figures.nth(i).locator('figcaption')).toContainText(place.name)
      await expect(figures.nth(i).locator('.dot-value')).toHaveText(place.years)
    }
    const note = await box(page.getByText('absolutely love it here!'))
    expect(note.bottom).toBeLessThan((await box(photo(page, 'London'))).top)
  })

  test('London runs wide, with Cambridge and Manresa side by side as squares under it', async ({ page }) => {
    await page.goto('/about')
    const [london, cambridge, manresa] = await Promise.all(
      PLACES.map((p) => box(page.getByRole('img', { name: p.name }))),
    )
    expect(london.width).toBeCloseTo(860, 0)
    expect(Math.abs(cambridge.top - manresa.top)).toBeLessThan(1)
    expect(cambridge.top).toBeGreaterThan(london.bottom)
    expect(Math.abs(cambridge.width - cambridge.height)).toBeLessThan(1)
    expect(Math.abs(manresa.width - manresa.height)).toBeLessThan(1)
  })

  test('the portrait sits beside the introduction, in the first screen', async ({ page }) => {
    await page.goto('/about')
    const [face, title] = await Promise.all([box(portrait(page)), box(page.locator('main h1'))])
    expect(face.left).toBeGreaterThan(title.left)
    expect(face.top).toBeLessThan(title.bottom)
    expect(face.bottom).toBeLessThan(800)
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })

    test('everything stacks, the portrait first, and nothing scrolls sideways', async ({ page }) => {
      await page.goto('/about')
      const boxes = await Promise.all([box(portrait(page)), ...PLACES.map((p) => box(photo(page, p.name)))])
      for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThan(boxes[i - 1].bottom)
      const intro = await box(page.locator('main p').first())
      expect(intro.top).toBeGreaterThan(boxes[0].bottom)
      expect(await sidewaysScroll(page)).toBe(0)
    })
  })

  test('has its own title, canonical link, structured data and sitemap entry', async ({ page, request }) => {
    await page.goto('/about')
    await expect(page).toHaveTitle(`About | ${siteConfig.name}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${siteConfig.url}/about`)
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents()
    // About is the site's profile page (seo.spec.ts checks its main entity).
    expect(jsonLd.some((text) => text.includes('"ProfilePage"') && text.includes(`${siteConfig.url}/about`))).toBe(true)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`<loc>${siteConfig.url}/about</loc>`)
  })
})

test.describe('Work', () => {
  test('lists the six roles in order, with dates in words and no middots', async ({ page }) => {
    await page.goto('/work')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work')
    await expect(page.locator('main h2')).toHaveText(roles.map((r) => r.company))
    expect(roles).toHaveLength(6)
    await expect(page.locator('main h2').first()).toHaveText('Really Good Culture')

    const first = page.locator('main section').first()
    await expect(first.locator('.dot-value')).toHaveText('since July 2026')
    const role = first.getByText(/^AI Engineer, \d/)
    await expect(role).toBeVisible()
    const [roleColour, muted] = await role.evaluate((el) => [
      getComputedStyle(el).color,
      `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--muted').trim().split(/\s+/).join(', ')})`,
    ])
    expect(roleColour).toBe(muted)

    expect(await page.locator('main').innerText()).not.toContain('·')
  })

  test('the work from before software has no role line, and IBM links its case studies', async ({ page }) => {
    await page.goto('/work')
    const last = page.locator('main section').last()
    await expect(last.locator('h2')).toHaveText('Social media and e-commerce')
    await expect(last.locator('.dot-value')).toHaveText('2020 to 2023')
    await expect(last.locator('p')).toHaveCount(1)

    const ibm = page.locator('main section').filter({ hasText: 'IBM MCP Context Forge' })
    await expect(ibm.getByRole('link', { name: 'Case studies' })).toHaveAttribute('href', '/open-source')
    await expect(ibm.locator('p').last()).toHaveText('Case studies')

    const end = page.locator('main > div').last()
    await expect(end).toHaveText('More detail on LinkedIn.')
    await expect(end.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', siteConfig.links.linkedin)
  })

  // Review Focus 2: a long name and a long date on a phone. The dots and the
  // date wrap together, so the date is never alone on its line.
  test.describe('on a 375px phone', () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })

    test('the University of Cambridge date stays on the line of its dots, with no sideways scroll', async ({ page }) => {
      await page.goto('/work')
      const row = page.locator('main section').filter({ hasText: 'University of Cambridge' }).locator('.dot-row')
      await expect(row.locator('.dot-value')).toHaveText('April 2025 to June 2026')
      const leader = await box(row.locator('.dot-leader'))
      const value = await box(row.locator('.dot-value'))
      expect(leader.width).toBeGreaterThanOrEqual(24)
      expect(leader.bottom).toBeGreaterThan(value.top)
      expect(leader.top).toBeLessThan(value.bottom)
      expect(value.right).toBeLessThanOrEqual(375)
      expect(await sidewaysScroll(page)).toBe(0)
    })
  })
})

test('Open source keeps its title and both paragraphs', async ({ page }) => {
  await page.goto('/open-source')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Open Source')
  const paragraphs = page.locator('main p')
  await expect(paragraphs).toHaveCount(2)
  await expect(paragraphs.nth(0)).toHaveText(
    'I have 18 merged pull requests in MCP Context Forge, IBM’s open source gateway for the Model Context Protocol, with over 4,000 stars on GitHub.',
  )
  await expect(paragraphs.nth(1)).toHaveText(
    'I’m writing up the case studies for this page. Until then, they live on GitHub.',
  )
  await expect(page).toHaveTitle(`Open Source | ${siteConfig.name}`)
})

test('the 404 says nothing is here and lists the four rows', async ({ page }) => {
  const response = await page.goto('/no-such-page')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing here')
  await expect(page.locator('main p').first()).toHaveText('This page does not exist. These do:')
  await expectContents(page)
})
