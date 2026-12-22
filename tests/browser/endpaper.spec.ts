import { expect, test, type Page } from '@playwright/test'
import { PHONE, sidewaysScroll } from './helpers'

// The back endpaper: a band of marbled paper under the footer on every page
// (src/components/site/Endpaper.tsx). The browser paints it with WebGL2 once,
// a screen before it is reached, and it stays still.

const band = (page: Page) => page.locator('[data-endpaper]')
const footer = (page: Page) => page.getByRole('contentinfo')

// The share of the band's pixels within a small distance of each colour.
function colourShares(page: Page) {
  return band(page).evaluate((el) => {
    const source = el.querySelector('canvas')!
    const copy = document.createElement('canvas')
    copy.width = source.width
    copy.height = source.height
    const ctx = copy.getContext('2d')!
    ctx.drawImage(source, 0, 0)
    const { data } = ctx.getImageData(0, 0, copy.width, copy.height)
    const near = (i: number, [r, g, b]: number[]) => Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b) < 40
    let red = 0
    let paper = 0
    let ink = 0
    for (let i = 0; i < data.length; i += 4) {
      if (near(i, [164, 38, 44])) red++
      if (near(i, [239, 231, 214])) paper++
      if (near(i, [30, 33, 46])) ink++
    }
    const n = data.length / 4
    return { red: red / n, paper: paper / n, ink: ink / n }
  })
}

for (const path of ['/', '/projects', '/journal/eat-hack', '/no-such-page']) {
  test(`${path} ends on the endpaper, edge to edge under the footer, hidden from screen readers`, async ({ page }) => {
    await page.goto(path)
    await expect(band(page)).toHaveAttribute('aria-hidden', 'true')
    const paper = (await band(page).boundingBox())!
    const foot = (await footer(page).boundingBox())!
    expect(paper.x).toBe(0)
    expect(paper.width).toBe(1280)
    expect(paper.height).toBe(112)
    expect(Math.abs(paper.y - (foot.y + foot.height))).toBeLessThanOrEqual(1)
    expect(await sidewaysScroll(page)).toBe(0)
  })
}

test('on a phone the band is 80 pixels tall and fits the screen', async ({ browser }) => {
  const page = await browser.newPage({ ...PHONE, viewport: { width: 375, height: 812 } })
  await page.goto('/')
  const paper = (await band(page).boundingBox())!
  expect(paper.width).toBe(375)
  expect(paper.height).toBe(80)
  expect(await sidewaysScroll(page)).toBe(0)
  await page.close()
})

// The band gives up height in a shorter window so Home still fits, down to
// 56 pixels (48 on a phone, upright or on its side).
for (const [width, height, tall] of [
  [1280, 700, 84],
  [1280, 600, 56],
  [1280, 500, 56],
  [375, 700, 66],
  [375, 520, 48],
  [750, 342, 48],
]) {
  test(`in a ${width} by ${height} window the band is ${tall} pixels tall`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height } })
    await page.goto('/open-source')
    expect(Math.round((await band(page).boundingBox())!.height)).toBe(tall)
    await page.close()
  })
}

test('it is painted a screen before it is reached, in red and paper, and stays still', async ({ page }) => {
  await page.goto('/projects')
  await expect(band(page)).toHaveAttribute('data-state', 'waiting')
  const top = (await band(page).boundingBox())!.y
  await page.evaluate((y) => window.scrollTo(0, y - 1.5 * innerHeight), top)
  await expect(band(page)).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 })
  await band(page).scrollIntoViewIfNeeded()
  const first = await colourShares(page)
  expect(first.red).toBeGreaterThan(0.1)
  expect(first.paper).toBeGreaterThan(0.1)
  expect(first.ink).toBeLessThan(first.paper)
  await page.waitForTimeout(800)
  expect(await colourShares(page)).toEqual(first)
})

test('in dark mode it is the night paper, ink with cream veins, and changing mode fades between the two', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/open-source')
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  await expect(band(page)).toHaveAttribute('data-state', 'drawn')
  expect(await band(page).evaluate((el) => getComputedStyle(el).filter)).toBe('none')
  const night = await colourShares(page)
  expect(night.ink).toBeGreaterThan(0.1)
  expect(night.red).toBeGreaterThan(0.1)
  await page.getByRole('button', { name: 'Light mode' }).click()
  await expect.poll(async () => (await colourShares(page)).paper, { timeout: 2000 }).toBeGreaterThan(0.1)
  expect((await colourShares(page)).ink).toBeLessThan(night.ink)
  // The copy of the old paper it faded from is gone.
  await expect.poll(() => band(page).locator('canvas').count()).toBe(1)
})
