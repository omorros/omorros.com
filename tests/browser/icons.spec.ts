import { expect, test, type APIResponse } from '@playwright/test'
import { projects } from '@/data/projects'

// The favicon, the home screen icon and the social share cards. They are
// files, not pages, so these checks read the bytes the server sends.

// A PNG keeps its width and height in the IHDR chunk, 16 bytes in.
async function pngSize(res: APIResponse) {
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toBe('image/png')
  const bytes = await res.body()
  expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

// The favicon is a square cut from the marbled paper of the endpaper
// (src/lib/marble), painted by scripts/render-icons.mjs. A blank square
// would compress to a few hundred bytes; the paper takes thousands.
test('the favicon is a square of the marbled paper, at 32 and 192 pixels', async ({ request }) => {
  for (const [path, side] of [['/icon1.png', 32], ['/icon2.png', 192]] as const) {
    const res = await request.get(path)
    expect(await pngSize(res), path).toEqual({ width: side, height: side })
    expect((await res.body()).length, path).toBeGreaterThan(1500)
  }
})

test('every page links both favicons and the home screen icon, and the old icons are gone', async ({ page, request }) => {
  await page.goto('/')
  const icons = page.locator('link[rel="icon"][type="image/png"]')
  await expect(icons).toHaveCount(2)
  await expect(icons.nth(0)).toHaveAttribute('href', /^\/icon1\.png/)
  await expect(icons.nth(0)).toHaveAttribute('sizes', '32x32')
  await expect(icons.nth(1)).toHaveAttribute('href', /^\/icon2\.png/)
  await expect(icons.nth(1)).toHaveAttribute('sizes', '192x192')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /^\/apple-icon\.png/)
  expect((await request.get('/icon.svg')).status()).toBe(404)
  expect((await request.get('/icon')).status()).toBe(404)
})

test('favicon.ico is there for apps and crawlers that ask for it by name, at 16, 32 and 48 pixels', async ({ request }) => {
  const res = await request.get('/favicon.ico')
  expect(res.status()).toBe(200)
  const bytes = await res.body()
  // An icon file: type 1, then how many images it holds, and each one's width.
  expect(bytes.readUInt16LE(2)).toBe(1)
  expect(bytes.readUInt16LE(4)).toBe(3)
  expect([0, 1, 2].map((i) => bytes.readUInt8(6 + 16 * i))).toEqual([16, 32, 48])
})

test('the favicon frames are five different 32 pixel squares of the paper, the favicon first', async ({ request }) => {
  const frames = []
  for (let n = 0; n < 5; n++) {
    const res = await request.get(`/favicon/${n}.png`)
    expect(await pngSize(res), `frame ${n}`).toEqual({ width: 32, height: 32 })
    const bytes = await res.body()
    expect(bytes.length, `frame ${n}`).toBeGreaterThan(1500)
    frames.push(bytes.toString('base64'))
  }
  expect(new Set(frames).size).toBe(5)
  expect(frames[0]).toBe((await (await request.get('/icon1.png')).body()).toString('base64'))
})

test('the tab favicon switches to the next frame every second, on every icon link', async ({ page }) => {
  await page.goto('/projects')
  // Every icon link (favicon.ico, the 32 and the 192 pixel PNGs) shows the
  // same frame.
  const shown = () => page.locator('link[rel="icon"]').evaluateAll((links) => [...new Set(links.map((l) => l.getAttribute('href')))])
  expect((await shown()).some((href) => href?.startsWith('/favicon/'))).toBe(false)
  await expect.poll(shown, { timeout: 1600, intervals: [100] }).toEqual(['/favicon/1.png'])
  await expect.poll(shown, { timeout: 1600, intervals: [100] }).toEqual(['/favicon/2.png'])
})

test('with reduced motion the favicon stays still', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.goto('/projects')
  await page.waitForTimeout(1600)
  const hrefs = await page.locator('link[rel="icon"]').evaluateAll((links) => links.map((l) => l.getAttribute('href')))
  expect(hrefs.length).toBeGreaterThan(0)
  expect(hrefs.some((href) => href?.startsWith('/favicon/'))).toBe(false)
  await page.close()
})

test('the home screen icon is the same paper, a 180 by 180 PNG', async ({ request }) => {
  const res = await request.get('/apple-icon.png')
  expect(await pngSize(res)).toEqual({ width: 180, height: 180 })
  expect((await res.body()).length).toBeGreaterThan(1500)
})

test('the site share card is a 1200 by 630 PNG', async ({ request }) => {
  expect(await pngSize(await request.get('/opengraph-image'))).toEqual({ width: 1200, height: 630 })
})

test('every project has its own 1200 by 630 share card', async ({ request }) => {
  for (const p of projects) {
    const size = await pngSize(await request.get(`/projects/${p.slug}/opengraph-image`))
    expect(size, p.slug).toEqual({ width: 1200, height: 630 })
  }
})
