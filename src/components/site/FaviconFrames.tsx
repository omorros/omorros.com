'use client'

import { useEffect } from 'react'
import { ICON_FRAMES } from '@/lib/marble/ops'

// How long each frame shows, in ms.
export const FRAME_MS = 1000

// The tab's favicon cycles through squares cut from different parts of the
// same marbled paper (ICON_FRAMES, painted by scripts/render-icons.mjs into
// public/favicon/), a new one every second, so a tab left open behind
// others still moves a little. With reduced motion it stays on the first.
// Chrome, Edge and Firefox show the change; Safari reads the favicon once and
// keeps the first.
export function FaviconFrames() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')]
    if (!links.length) return
    const still = links.map((link) => link.getAttribute('href'))
    const frames = ICON_FRAMES.map((_, n) => `/favicon/${n}.png`)
    // Fetched ahead, so each switch is instant.
    for (const src of frames) new Image().src = src
    let n = 0
    // Every icon link takes the frame, so the browser cannot fall back on a
    // larger still one.
    const timer = window.setInterval(() => {
      n = (n + 1) % frames.length
      for (const link of links) link.setAttribute('href', frames[n])
    }, FRAME_MS)
    return () => {
      window.clearInterval(timer)
      links.forEach((link, i) => link.setAttribute('href', still[i] ?? ''))
    }
  }, [])
  return null
}
