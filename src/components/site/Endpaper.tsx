'use client'

import { useEffect, useRef } from 'react'
import { BAND_SCALE, bandSheet, bouquet, type Op, type Sheet } from '@/lib/marble/ops'
import { createMarble, type Marble, type View } from '@/lib/marble/render'

// Painting cost is pixels times operations; past this the band paints at a
// lower pixel density rather than stall a slow graphics chip.
const BUDGET = 1.2e9

// The back endpaper: a band of marbled paper under the footer on every page,
// the way a book closes on the paper inside its back cover. The browser
// marbles it (lib/marble) once, as the band nears the screen, and it stays
// still. 112 pixels tall (80 on a phone) in a full-height window, it gives up
// height in a shorter one, so Home still fits. Decoration only, so it is hidden from screen readers. Without
// WebGL2 there is no band.
export function Endpaper() {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current!
    // A fresh canvas each time, since a WebGL context let go of cannot be had again.
    const cv = document.createElement('canvas')
    cv.className = 'block h-full w-full'
    el.appendChild(cv)
    let marble: Marble | null = null
    let sheet: Sheet | null = null
    let ops: Op[] = []
    let view: View = [0, 0, 1, 1]
    let near = false
    let last = ''
    const state = (s: 'waiting' | 'drawn' | 'off') => (el.dataset.state = s)

    // Fits the canvas to the band, marbles a new sheet when the width needs
    // one, and paints it. Returns false when the browser cannot.
    function paint() {
      const { width, height } = el.getBoundingClientRect()
      if (!width || !height) return true
      const next = bandSheet(width, height)
      if (!sheet || next.width !== sheet.width || next.height !== sheet.height) {
        sheet = next
        ops = bouquet(sheet)
        if (marble ? !marble.load(ops) : !(marble = createMarble(cv, ops))) return false
      }
      const density = Math.min(2, devicePixelRatio || 1, Math.sqrt(BUDGET / (width * height * ops.length)))
      cv.width = Math.round(width * density)
      cv.height = Math.round(height * density)
      // The band shows the middle of its sheet at a fixed scale, so a wider
      // window shows more paper, not bigger paper.
      const w = width / BAND_SCALE
      view = [(sheet.width - w) / 2, 0, w, height / BAND_SCALE]
      // On a screen of one pixel per point, average four samples a pixel.
      marble!.draw(view, density < 1.5 ? 2 : 1)
      last = `${width}x${height}`
      state('drawn')
      return true
    }

    state('waiting')
    // Painted a screen before it is reached, so it is there when it arrives.
    const seen = new IntersectionObserver(
      (entries) => {
        if (near || !entries.some((e) => e.isIntersecting)) return
        near = true
        seen.disconnect()
        if (!paint()) state('off')
      },
      { rootMargin: '0px 0px 100% 0px' },
    )
    seen.observe(el)

    // The band is as wide as the window and its height follows the window's
    // too: repaint when either changes.
    const resized = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect()
      if (`${width}x${height}` === last || !near) return
      last = `${width}x${height}`
      if (!paint()) state('off')
    })
    resized.observe(el)

    const lost = () => state('off')
    cv.addEventListener('webglcontextlost', lost)

    return () => {
      seen.disconnect()
      resized.disconnect()
      cv.removeEventListener('webglcontextlost', lost)
      marble?.dispose()
      cv.remove()
    }
  }, [])

  return (
    <div
      ref={box}
      aria-hidden="true"
      data-endpaper=""
      className="h-[clamp(48px,calc(12.5svh_-_21.5px),80px)] shrink-0 bg-[rgb(239_231_214)] data-[state=off]:hidden dark:brightness-[.8] sm:h-[clamp(56px,calc(28svh_-_112px),112px)]"
    />
  )
}
