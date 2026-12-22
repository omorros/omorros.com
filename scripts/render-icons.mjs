// Paints the favicons and the home screen icon from the marbled sheet in
// src/lib/marble, the same paper as the endpaper under every page:
//
//   node scripts/render-icons.mjs
//
// writes src/app/icon1.png (32 px, for tabs), src/app/icon2.png (192 px, for
// search results and Android), src/app/apple-icon.png (180 px) and
// src/app/favicon.ico (16, 32 and 48 px, for apps and crawlers that ask for
// that file by name), and public/favicon/0.png to 4.png, the 32 px frames the
// tab's favicon cycles through (components/site/FaviconFrames.tsx). The paper
// is painted by the site's own WebGL code in the Chrome on this machine, so
// run it again after changing the sheet or the square it is cut from.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { chromium } from '@playwright/test'

const root = new URL('../', import.meta.url)
const src = async (file) => stripTypeScriptTypes(await readFile(new URL(`src/lib/marble/${file}`, root), 'utf8'))
const files = {
  '/ops.js': await src('ops.ts'),
  '/render.js': (await src('render.ts')).replace("from './ops'", "from './ops.js'"),
  '/': '<!doctype html><title>icons</title>',
}

const ICONS = [
  { file: 'src/app/icon1.png', size: 32 },
  { file: 'src/app/icon2.png', size: 192 },
  { file: 'src/app/apple-icon.png', size: 180 },
]

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.route('http://marble.local/**', (route) => {
  const path = new URL(route.request().url()).pathname
  route.fulfill({ contentType: path === '/' ? 'text/html' : 'text/javascript', body: files[path] })
})
await page.goto('http://marble.local/')

// The paper cut to a square of this many pixels, as PNG bytes: the
// favicon's square, or frame n of the ones it cycles through.
const paint = async (size, frame = 0) => {
  const png = await page.evaluate(async ([size, frame]) => {
    const { bouquet, ICON_SHEET, ICON_FRAMES } = await import('/ops.js')
    const { createMarble } = await import('/render.js')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const marble = createMarble(canvas, bouquet(ICON_SHEET))
    if (!marble) throw new Error('no WebGL2')
    // Many samples a pixel, so the small icons are smooth, not speckled.
    marble.draw(ICON_FRAMES[frame], size < 64 ? 8 : 3)
    const data = canvas.toDataURL('image/png').split(',')[1]
    marble.dispose()
    return data
  }, [size, frame])
  return Buffer.from(png, 'base64')
}

for (const { file, size } of ICONS) {
  await writeFile(new URL(file, root), await paint(size))
  console.log(file, size)
}

// An .ico file holding PNGs: a six-byte header, a 16-byte entry for each
// image, then the images.
const sizes = [16, 32, 48]
const images = []
for (const size of sizes) images.push(await paint(size))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
sizes.forEach((size, i) => {
  const at = 6 + 16 * i
  header.writeUInt8(size, at)
  header.writeUInt8(size, at + 1)
  header.writeUInt16LE(1, at + 4)
  header.writeUInt16LE(32, at + 6)
  header.writeUInt32LE(images[i].length, at + 8)
  header.writeUInt32LE(offset, at + 12)
  offset += images[i].length
})
await writeFile(new URL('src/app/favicon.ico', root), Buffer.concat([header, ...images]))
console.log('src/app/favicon.ico', sizes.join(', '))

const { ICON_FRAMES } = await import(`data:text/javascript,${encodeURIComponent(files['/ops.js'])}`)
await mkdir(new URL('public/favicon/', root), { recursive: true })
for (let n = 0; n < ICON_FRAMES.length; n++) {
  await writeFile(new URL(`public/favicon/${n}.png`, root), await paint(32, n))
  console.log(`public/favicon/${n}.png`, 32)
}
await browser.close()
