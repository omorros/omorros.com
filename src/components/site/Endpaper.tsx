'use client'

import { useEffect, useRef } from 'react'
import { NIGHT, PALETTE, bandSheet, bandView, bouquet, type Op, type Sheet } from '@/lib/marble/ops'
import { createMarble, density, type Marble } from '@/lib/marble/render'

// The fade between the two papers when the mode changes, as long as the
// page's own (ThemeToggle.tsx).
const FADE_MS = 150

const dark = () => document.documentElement.classList.contains('dark')

// The back endpaper: a band of marbled paper under the footer on every page,
// the way a book closes on the paper inside its back cover. The browser
// marbles it (lib/marble) once, as the band nears the screen, and it stays
// still. 112 pixels tall (80 on a phone) in a full-height window, it gives up
// height in a shorter one, so Home still fits. In dark mode it is the night
// paper, the same colours with paper and ink swapped, and changing mode fades
// from one paper to the other. Decoration only, so it is hidden from screen
// readers. Without WebGL2 there is no band.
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
    let night = dark()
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
        if (marble ? !marble.load(ops) : !(marble = createMarble(cv, ops, night ? NIGHT : PALETTE))) return false
      }
      const d = density(width, height, ops.length)
      cv.width = Math.round(width * d)
      cv.height = Math.round(height * d)
      // On a screen of one pixel per point, average four samples a pixel.
      marble!.draw(bandView(sheet, width, height), d < 1.5 ? 2 : 1)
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

    // A change of mode repaints the band in the other paper, under a copy of
    // the old one that fades out with the page's colours. When the mode
    // switch's ink brings the new page in, the ink is the change.
    const mode = new MutationObserver(() => {
      if (dark() === night) return
      night = dark()
      if (!marble || el.dataset.state !== 'drawn') return
      if (document.documentElement.hasAttribute('data-flood')) {
        marble.colours(night ? NIGHT : PALETTE)
        last = ''
        if (!paint()) state('off')
        return
      }
      const old = document.createElement('canvas')
      old.width = cv.width
      old.height = cv.height
      old.getContext('2d')!.drawImage(cv, 0, 0)
      old.className = 'absolute inset-0 h-full w-full transition-opacity ease-in-out motion-reduce:transition-none'
      old.style.transitionDuration = `${FADE_MS}ms`
      el.appendChild(old)
      marble.colours(night ? NIGHT : PALETTE)
      last = ''
      if (!paint()) state('off')
      requestAnimationFrame(() => (old.style.opacity = '0'))
      window.setTimeout(() => old.remove(), FADE_MS + 100)
    })
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    const lost = () => state('off')
    cv.addEventListener('webglcontextlost', lost)

    return () => {
      seen.disconnect()
      resized.disconnect()
      mode.disconnect()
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
      className="relative h-[clamp(48px,calc(12.5svh_-_21.5px),80px)] shrink-0 bg-[rgb(239_231_214)] data-[state=off]:hidden dark:bg-[rgb(30_33_46)] sm:h-[clamp(56px,calc(28svh_-_112px),112px)] short:!h-12"
    />
  )
}
