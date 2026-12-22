// Paints the favicons and the home screen icon from the marbled sheet in
// src/lib/marble, the same paper as the endpaper under every page:
//
//   node scripts/render-icons.mjs
//
// writes src/app/icon1.png (32 px, for tabs), src/app/icon2.png (192 px, for
// search results and Android) and src/app/apple-icon.png (180 px). The paper
// is painted by the site's own WebGL code in the Chrome on this machine, so
// run it again after changing the sheet or the square it is cut from.

import { readFile, writeFile } from 'node:fs/promises'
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

for (const { file, size } of ICONS) {
  const png = await page.evaluate(async (size) => {
    const { bouquet, ICON_SHEET, ICON_VIEW } = await import('/ops.js')
    const { createMarble } = await import('/render.js')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const marble = createMarble(canvas, bouquet(ICON_SHEET))
    if (!marble) throw new Error('no WebGL2')
    // Many samples a pixel, so the small icons are smooth, not speckled.
    marble.draw(ICON_VIEW, size < 64 ? 8 : 3)
    return canvas.toDataURL('image/png').split(',')[1]
  }, size)
  await writeFile(new URL(file, root), Buffer.from(png, 'base64'))
  console.log(file, size)
}
await browser.close()
