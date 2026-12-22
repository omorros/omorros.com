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
