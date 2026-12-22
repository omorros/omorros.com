import { expect, test, type Page } from '@playwright/test'

// The landing on Home (src/components/site/Intro.tsx): ink pops, merges,
// falls as a tear and becomes the endpaper band, once, when someone opens the
// site. The head script marks <html> with data-intro while it plays.

const playing = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute('data-intro'))
const band = (page: Page) => page.locator('[data-endpaper]')
// The landing's own canvas, laid over the page while it plays.
const ink = (page: Page) => page.locator('body > canvas[aria-hidden="true"]')

test('opening Home plays it once, without scrolling, and it ends on the band', async ({ page }) => {
  await page.goto('/')
  expect(await playing(page)).toBe(true)
  await expect(ink(page)).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
  // It runs about a second and a half, then steps aside for the band.
  await expect.poll(() => playing(page), { timeout: 4000 }).toBe(false)
  await expect(ink(page)).toHaveCount(0)
  await expect(band(page)).toHaveAttribute('data-state', 'drawn')
  await expect(band(page)).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.body, '::after').content)).toBe('none')
})

test('links work while it plays', async ({ page }) => {
  await page.goto('/')
  expect(await playing(page)).toBe(true)
  await page.locator('main a[href="/projects"]').click()
  await expect(page).toHaveURL(/\/projects$/)
  await expect.poll(() => playing(page)).toBe(false)
  await expect(ink(page)).toHaveCount(0)
})

test('it does not play again in the same tab, on a reload or on coming back to Home', async ({ page }) => {
  await page.goto('/')
  await expect.poll(() => playing(page), { timeout: 4000 }).toBe(false)
  await page.reload()
  expect(await playing(page)).toBe(false)
  await page.goto('/projects')
  await page.goto('/')
  expect(await playing(page)).toBe(false)
})

test('it plays only on Home, not when someone arrives on another page', async ({ page }) => {
  await page.goto('/projects')
  expect(await playing(page)).toBe(false)
  await page.getByRole('link', { name: 'Oriol Morros', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  expect(await playing(page)).toBe(false)
  await expect(ink(page)).toHaveCount(0)
})

test('coming in on another page counts as opening the site, so Home never plays it later', async ({ page }) => {
  await page.goto('/projects')
  await page.goto('/')
  expect(await playing(page)).toBe(false)
  await expect(ink(page)).toHaveCount(0)
})

test('if the graphics fail as Home opens, it steps aside and shows the page', async ({ page }) => {
  // A context that is lost as it is made hands back no shaders.
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.createShader = () => null
  })
  await page.goto('/')
  await expect.poll(() => playing(page), { timeout: 1000 }).toBe(false)
  await expect(ink(page)).toHaveCount(0)
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.getByText("This page couldn't load")).toHaveCount(0)
  expect(await page.evaluate(() => getComputedStyle(document.body, '::after').content)).toBe('none')
})

test('changing mode while it plays ends it, and the band shows the new paper', async ({ page }) => {
  await page.goto('/')
  await expect(ink(page)).toHaveCount(1)
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await expect.poll(() => playing(page), { timeout: 1000 }).toBe(false)
  await expect(ink(page)).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  await expect(band(page)).toBeVisible()
})

test('on a slow connection the page shows half a second after the first paint, without it', async ({ page }) => {
  // The site's code arrives two seconds late, as on a weak signal.
  await page.route((url) => url.pathname.startsWith('/_next/static/') && url.pathname.endsWith('.js'), async (route) => {
    await new Promise((r) => setTimeout(r, 2000))
    await route.continue()
  })
  await page.addInitScript(() => {
    const w = window as unknown as { painted?: number; lifted?: number }
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.painted ??= e.startTime))).observe({ type: 'paint', buffered: true })
    new MutationObserver(() => {
      if (document.documentElement && !document.documentElement.hasAttribute('data-intro') && w.painted) w.lifted ??= performance.now()
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-intro'] })
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expect.poll(() => page.evaluate(() => (window as unknown as { lifted?: number }).lifted), { timeout: 4000 }).toBeDefined()
  const { painted, lifted } = await page.evaluate(() => {
    const w = window as unknown as { painted: number; lifted: number }
    return { painted: w.painted, lifted: w.lifted }
  })
  expect(lifted - painted).toBeLessThan(800)
  await page.waitForLoadState('load')
  await page.waitForTimeout(500)
  await expect(ink(page)).toHaveCount(0)
  expect(await playing(page)).toBe(false)
})

test('it plays when a browser bar floats over the foot of the page, as Safari does on an iPhone', async ({ page }) => {
  // The page ends 80 pixels above the bottom of the window.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.style.minHeight = 'calc(100svh - 80px)'
    })
  })
  await page.goto('/')
  await expect(ink(page)).toHaveCount(1)
  await expect.poll(() => playing(page), { timeout: 4000 }).toBe(false)
  await expect(ink(page)).toHaveCount(0)
  await expect(band(page)).toHaveAttribute('data-state', 'drawn')
})

test('it plays on a phone held on its side, where Home fits as a spread', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 750, height: 342 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await page.goto('/')
  await expect(ink(page)).toHaveCount(1)
  await expect.poll(() => playing(page), { timeout: 4000 }).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
  await context.close()
})

test('with reduced motion it does not play', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/')
  expect(await playing(page)).toBe(false)
  await expect(ink(page)).toHaveCount(0)
  await context.close()
})

test('changing mode afterwards only changes the band, it does not play again', async ({ page }) => {
  await page.goto('/')
  await expect.poll(() => playing(page), { timeout: 4000 }).toBe(false)
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  expect(await playing(page)).toBe(false)
  await expect(ink(page)).toHaveCount(0)
})

// The mode switch drops ink: the other mode spreads from the switch over the
// page (src/lib/flood.ts), in a view transition.
test('the mode switch floods the page with the other mode from the switch, then lets go', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' })
  const page = await context.newPage()
  await page.goto('/projects')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-flood'))).toBe(true)
  await expect.poll(() => page.evaluate(() => document.documentElement.hasAttribute('data-flood')), { timeout: 3000 }).toBe(false)
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  expect(await page.evaluate(() => localStorage.getItem('omorros-theme'))).toBe('dark')
  await context.close()
})

test('with reduced motion the mode switch fades the colours instead', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/projects')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-flood'))).toBe(false)
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  await context.close()
})

test('pressing the switch again while the ink spreads keeps the ink, and lands back on the first mode', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' })
  const page = await context.newPage()
  await page.goto('/projects')
  const flooding = () => page.evaluate(() => document.documentElement.hasAttribute('data-flood'))
  await page.getByRole('button', { name: 'Dark mode' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(150)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(150)
  // The first transition has finished, skipped by the second, which still
  // runs with the ink and not the browser's plain cross-fade.
  expect(await flooding()).toBe(true)
  await expect.poll(flooding, { timeout: 3000 }).toBe(false)
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false)
  await context.close()
})
