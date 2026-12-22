'use client'

import { useEffect } from 'react'
import { boxOf, createScene, inOutCubic, outQuint, span, type Scene } from '@/lib/marble/intro'
import { NIGHT, PALETTE, bandSheet, bandView, bouquet, drop, type Palette } from '@/lib/marble/ops'
import { createMarble, density, type Marble } from '@/lib/marble/render'

declare global {
  interface Window {
    // Set once the landing has begun, so the head script's timer leaves the
    // cover to it.
    omorrosIntro?: boolean
  }
}

// The landing on Home (lib/marble/intro.ts), played once when someone opens
// the site. The head script (lib/theme.ts) decides: Home, the first page of
// the tab, no reduced motion. It marks <html> with data-intro, and
// globals.css then hides the page under a sheet of its own colour and keeps
// the endpaper back. This draws the ink over that sheet, lifts the sheet as
// the tear lands, and hands over to the real band. Changing mode later only
// changes the band's paper (Endpaper.tsx).
export function Intro() {
  useEffect(() => {
    const root = document.documentElement
    window.clearTimeout(leaving)
    if (root.dataset.intro === undefined) return
    window.omorrosIntro = true
    const stop = play(root)
    // Leaving Home mid-way lifts the cover, a moment later, so that React
    // running this twice in development plays it rather than lifting it.
    return () => {
      stop()
      leaving = window.setTimeout(() => lift(root))
    }
  }, [])
  return null
}

let leaving = 0

function lift(root: HTMLElement) {
  delete root.dataset.intro
  root.style.removeProperty('--intro-cover')
}

// Plays the landing and returns a function that stops it. Anything that goes
// wrong on the way, such as a graphics card that fails as the page opens,
// ends it and shows the page, rather than leaving the cover up or the page
// broken: the landing is a flourish, the page is what matters.
function play(root: HTMLElement): () => void {
  let frame = 0
  let watch: MutationObserver | null = null
  let resized: (() => void) | null = null
  const owned: (Marble | null)[] = []
  let canvas: HTMLCanvasElement | null = null
  const stop = () => {
    cancelAnimationFrame(frame)
    watch?.disconnect()
    if (resized) removeEventListener('resize', resized)
    canvas?.remove()
    canvas = null
    for (const m of owned) m?.dispose()
    owned.length = 0
  }
  const end = () => {
    stop()
    lift(root)
  }
  try {
    // A change of mode mid-way ends it: the band then shows the new paper
    // under the ink of the switch.
    const dark = root.classList.contains('dark')
    watch = new MutationObserver(() => {
      if (root.classList.contains('dark') !== dark) end()
    })
    watch.observe(root, { attributes: true, attributeFilter: ['class'] })
    resized = start(root, owned, end, (f) => (frame = f), (c) => (canvas = c)) ?? null
  } catch {
    end()
  }
  return stop
}

function start(
  root: HTMLElement,
  owned: (Marble | null)[],
  end: () => void,
  setFrame: (frame: number) => void,
  setCanvas: (canvas: HTMLCanvasElement) => void,
): (() => void) | undefined {

  // It lands on the band, so the whole band must be in the window. On Home it
  // sits at the bottom of the screen, or just above a browser bar that floats
  // over the page, as Safari's does on an iPhone.
  const W = innerWidth
  const H = innerHeight
  const band = document.querySelector<HTMLElement>('[data-endpaper]')?.getBoundingClientRect()
  if (!band || band.top < 0 || band.bottom > H + 1 || band.width < W - 1) {
    end()
    return
  }

  const palette: Palette = root.classList.contains('dark') ? NIGHT : PALETTE
  const dpr = Math.min(2, devicePixelRatio || 1)
  const scene = createScene({ width: W, height: H, bandTop: band.top, bandHeight: band.height })
  const paper = paintBand(band.width, band.height, palette, owned)
  const mixer = document.createElement('canvas')
  mixer.width = mixer.height = Math.round(scene.S * Math.min(dpr, 1.5))
  const merge = createMarble(mixer, [drop(0, 0, 1, 3)], palette)
  owned.push(merge)
  if (!paper || !merge) {
    end()
    return
  }

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'pointer-events-none fixed inset-0 z-[51] h-full w-full'
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  setCanvas(canvas)
  document.body.appendChild(canvas)
  const g = canvas.getContext('2d')
  if (!g) {
    end()
    return
  }
  g.scale(dpr, dpr)
  const inks = palette.map(([r, gr, b]) => `rgb(${r} ${gr} ${b})`)

  // Ends on the band itself, then waits for the real one under it before
  // stepping aside, so the hand-over never shows.
  const handOver = () => {
    const real = document.querySelector<HTMLElement>('[data-endpaper]')
    if (real && real.dataset.state === 'waiting') setFrame(requestAnimationFrame(handOver))
    else end()
  }

  let begun: number | null = null
  const tick = (now: number) => {
    try {
      begun ??= now
      const t = now - begun
      scene.advance(Math.min(t, scene.T.end))
      draw(g, scene, Math.min(t, scene.T.end), { W, H, inks, paper, mixer, merge })
      root.style.setProperty('--intro-cover', String(1 - outQuint(span(t, scene.T.impact - 60, 420))))
      setFrame(requestAnimationFrame(t < scene.T.end ? tick : handOver))
    } catch {
      end()
    }
  }
  setFrame(requestAnimationFrame(tick))
  // A browser bar growing or shrinking changes the window's height but leaves
  // the band where it is, so only a new width or a band that moved ends it.
  const resized = () => {
    const now = document.querySelector<HTMLElement>('[data-endpaper]')?.getBoundingClientRect()
    if (innerWidth !== W || !now || Math.abs(now.top - band.top) > 1) end()
  }
  addEventListener('resize', resized)
  return resized
}

// The band's paper, painted exactly as the endpaper paints it, into a plain
// canvas the ink can be clipped to.
function paintBand(width: number, height: number, palette: Palette, owned: (Marble | null)[]) {
  const sheet = bandSheet(width, height)
  const ops = bouquet(sheet)
  const d = density(width, height, ops.length)
  const gl = document.createElement('canvas')
  gl.width = Math.round(width * d)
  gl.height = Math.round(height * d)
  const marble = createMarble(gl, ops, palette)
  if (!marble) return null
  marble.draw(bandView(sheet, width, height), d < 1.5 ? 2 : 1)
  owned.push(marble)
  const out = document.createElement('canvas')
  out.width = gl.width
  out.height = gl.height
  const g = out.getContext('2d')
  if (!g) return null
  g.drawImage(gl, 0, 0)
  return out
}

type Kit = {
  W: number
  H: number
  inks: string[]
  paper: HTMLCanvasElement
  mixer: HTMLCanvasElement
  merge: Marble
}

function draw(g: CanvasRenderingContext2D, scene: Scene, t: number, { W, H, inks, paper, mixer, merge }: Kit) {
  g.clearRect(0, 0, W, H)
  const shown = scene.shown()
  const path = outline(shown)
  const fill = scene.fill
  if (fill !== 'merge') {
    g.fillStyle = inks[fill]
    g.fill(path)
    return
  }
  const S = scene.S
  merge.load(scene.merge(t))
  merge.draw([-S / 2, -S / 2, S, S])
  const { x0, x1, y0, y1 } = boxOf(shown)
  const bw = x1 - x0
  const bh = Math.max(1, y1 - y0)
  g.save()
  g.clip(path)
  const splash = scene.splash
  if (!splash) {
    const c = scene.centre()
    g.drawImage(mixer, c.x - S / 2, c.y - S / 2, S, S)
  } else {
    // Under it, a window onto the band the size of the blob's box, keeping
    // the paper's proportions, so it widens into the whole band as it lands.
    const sw = Math.min(W, (paper.height / paper.width) * W * (bw / bh))
    g.drawImage(paper, ((W - sw) / 2) * (paper.width / W), 0, sw * (paper.width / W), paper.height, x0, y0, bw, bh)
    // On top, the merged ink, stretched with the spread, giving way to it.
    const e = inOutCubic(span(t, scene.T.impact + 40, 300))
    if (e < 1) {
      const b = splash.box
      const sx = bw / (b.x1 - b.x0)
      const sy = bh / (b.y1 - b.y0)
      g.globalAlpha = 1 - e
      g.drawImage(mixer, x0 + (splash.x - b.x0) * sx, y0 + (splash.y - b.y0) * sy, S * sx, S * sy)
      g.globalAlpha = 1
    }
  }
  g.restore()
}

// A smooth closed curve through the points (Catmull-Rom, as cubic Béziers).
function outline(points: readonly { x: number; y: number }[]) {
  const n = points.length
  const path = new Path2D()
  path.moveTo(points[0].x, points[0].y)
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n]
    const p1 = points[i]
    const p2 = points[(i + 1) % n]
    const p3 = points[(i + 2) % n]
    path.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    )
  }
  return path
}
