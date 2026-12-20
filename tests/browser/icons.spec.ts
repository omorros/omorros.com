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

test('the favicon is an SVG "o" that switches to light ink on a dark system', async ({ request }) => {
  const res = await request.get('/icon.svg')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('image/svg+xml')
  const svg = await res.text()
  expect(svg).toContain('viewBox="0 0 32 32"')
  expect(svg).toMatch(/<path[^>]* d="M/)
  expect(svg).toContain('#1C1C1C')
  expect(svg).toMatch(/@media \(prefers-color-scheme: dark\)\s*\{[^}]*#E8E8E6/)
})

test('every page links the SVG favicon and the home screen icon, and the old PNG icon is gone', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', /^\/icon\.svg/)
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /^\/apple-icon/)
  expect((await request.get('/icon')).status()).toBe(404)
})

test('the home screen icon is a 180 by 180 PNG', async ({ request }) => {
  expect(await pngSize(await request.get('/apple-icon'))).toEqual({ width: 180, height: 180 })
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
