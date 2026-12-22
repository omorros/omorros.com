import { drop, vortex, wave, type Op } from './ops'

// The landing on Home: a blob of ink pops three times (red, ink, deep red),
// the inks merge inside it as real marbling, it pulls into a tear, falls, and
// spreads into the endpaper band. This file is only the motion, points on
// springs run by a timeline, with no drawing, so it runs the same in a test.
// components/site/Intro.tsx draws it.

// Runs in <head> before the first paint and decides whether the landing
// plays: only when the first page a tab opens on the site is Home, without
// reduced motion and without the data saver on. Any first page counts as
// opening the site, so someone who came in on another page never gets it
// later. It marks <html> with data-intro, which hides the page under a sheet
// of its own colour (globals.css) until Intro.tsx plays it. On wifi or 4G the
// code that plays it is there within about a third of a second of the first
// paint. On a slow connection it is not, so half a second after the first
// paint the sheet lifts unless the landing has begun (Intro.tsx sets
// window.omorrosIntro), and the page shows without it, rather than staying
// blank.
export const INTRO_KEY = 'omorros-landed'
export const INTRO_WAIT = 500
export const introScript = `try{var r=document.documentElement,c=navigator.connection;if(!sessionStorage.getItem('${INTRO_KEY}')){sessionStorage.setItem('${INTRO_KEY}','1');if(location.pathname==='/'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!(c&&c.saveData)){r.setAttribute('data-intro','');requestAnimationFrame(function(){setTimeout(function(){if(!window.omorrosIntro)r.removeAttribute('data-intro')},${INTRO_WAIT})})}}}catch(e){}`

export type Point = { x: number; y: number }
export type Box = { x0: number; x1: number; y0: number; y1: number }
// What the blob is filled with: an ink (an index into the palette) or the
// marbled merge.
export type Fill = 1 | 2 | 3 | 'merge'

// The window and the band in it, in CSS pixels.
export type Stage = { width: number; height: number; bandTop: number; bandHeight: number }

type Body = Point & { vx: number; vy: number; k: number; c: number }

// Points round the blob's edge.
const N = 56
// How fast the tear falls, in pixels a second squared.
const GRAVITY = 16000
// Steps of the springs: fixed and small, so the motion is the same at any
// frame rate.
const STEP = 1000 / 480

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
// How far t is through the stretch of time from start, 0 to 1.
export const span = (t: number, start: number, length: number) => clamp((t - start) / length, 0, 1)
export const outCubic = (t: number) => 1 - (1 - t) ** 3
export const outQuint = (t: number) => 1 - (1 - t) ** 5
export const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// A small seeded random number source, so the shapes are the same every time.
function random(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

export function createScene({ width: W, height: H, bandTop, bandHeight }: Stage) {
  const bandBottom = bandTop + bandHeight
  const C = { x: W / 2, y: H * 0.44 }
  // The blob's radius: a third of a phone's width, a sixth of a larger window.
  const R = Math.min(W, H) * (W < 640 ? 0.3 : 0.165)
  // The side of the square the merge is marbled in, centred on the blob.
  const S = Math.ceil(R * 3)

  // A soft shape: a radius for each direction made of three slow waves.
  // Point i is at angle i/N of a turn, clockwise from the right.
  function shape(seed: number): Point[] {
    const r = random(seed)
    const waves = [2, 3, 4].map((k) => ({ k, a: (0.1 + r() * 0.16) / (k - 1), p: r() * Math.PI * 2 }))
    return Array.from({ length: N }, (_, i) => {
      const th = (i / N) * Math.PI * 2
      let s = 1
      for (const w of waves) s += w.a * Math.cos(w.k * th + w.p)
      return { x: C.x + Math.cos(th) * R * s, y: C.y + Math.sin(th) * R * s }
    })
  }
  // A tear, its tail up, each point on the same side as the blob's.
  function tear(): Point[] {
    const w = R * 0.66
    const h = R * 1.36
    return Array.from({ length: N }, (_, i) => {
      const t = (Math.PI / 2 + (i / N) * Math.PI * 2) % (Math.PI * 2)
      return { x: C.x + w * Math.sin(t) * Math.sin(t / 2) ** 1.25, y: C.y + 0.12 * R - h * Math.cos(t) }
    })
  }
  // The band as a shape: points round its edge in the same turning order,
  // starting at the middle of its right end.
  function band(): Point[] {
    const edges: [number, (d: number) => Point][] = [
      [bandHeight / 2, (d) => ({ x: W, y: bandTop + bandHeight / 2 + d })],
      [W, (d) => ({ x: W - d, y: bandBottom })],
      [bandHeight, (d) => ({ x: 0, y: bandBottom - d })],
      [W, (d) => ({ x: d, y: bandTop })],
      [bandHeight / 2, (d) => ({ x: W, y: bandTop + d })],
    ]
    return Array.from({ length: N }, (_, i) => {
      let s = (i / N) * 2 * (W + bandHeight)
      for (const [length, at] of edges) {
        if (s <= length) return at(s)
        s -= length
      }
      return { x: W, y: bandTop + bandHeight / 2 }
    })
  }

  const SHAPES = [shape(11), shape(23), shape(37), shape(52)]
  const TEAR = tear()
  const BAND = band()
  // Some sides a little looser than others, varying smoothly round the blob,
  // so it moves like jelly and its edge stays soft.
  const loose = Array.from({ length: N }, (_, i) => {
    const th = (i / N) * Math.PI * 2
    return 1 + 0.16 * Math.sin(2 * th + 0.7) + 0.09 * Math.sin(3 * th + 2.1)
  })

  // The timeline, in milliseconds: three pops, the merge, the tear, its fall
  // until its lowest point is a third of the way into the band, and the
  // spread into the band.
  const tearBottom = Math.max(...TEAR.map((p) => p.y))
  const fallFrom = 850
  const impact = fallFrom + Math.sqrt((2 * Math.max(40, bandTop + bandHeight * 0.35 - tearBottom)) / GRAVITY) * 1000
  const T = { pop2: 180, pop3: 350, merge: 520, tear: 770, fall: fallFrom, impact, end: impact + 560 }

  // Into the deep red, as a bath, two inks land either side of the middle and
  // a little paper on top, so it holds three lobes; a swirl then drags them
  // round into each other. x, y and r are in blob radii.
  const DROPS = [
    { at: T.merge, x: -0.4, y: -0.08, r: 0.44, colour: 1 },
    { at: T.merge + 60, x: 0.38, y: 0.14, r: 0.4, colour: 2 },
    { at: T.merge + 120, x: 0.04, y: -0.36, r: 0.2, colour: 0 },
  ]
  // The merge at time t, as marbling operations on a sheet centred on 0, 0
  // in CSS pixels. View it as [-S/2, -S/2, S, S].
  function merge(t: number): Op[] {
    const ops = [drop(0, 0, S * 2, 3)]
    for (const d of DROPS) {
      const e = outCubic(span(t, d.at, 70))
      if (e > 0) ops.push(drop(d.x * R, d.y * R, d.r * R * e, d.colour))
    }
    ops.push(wave(0.5, 0.06 * R, 0.8 * R))
    const turn = 9 * inOutCubic(span(t, T.merge + 30, 300)) + 4 * span(t, T.merge + 330, 500)
    if (turn > 0) ops.push(vortex(0, 0, turn, R * 0.7))
    return ops
  }

  const points: Body[] = Array.from({ length: N }, () => ({ x: C.x, y: C.y, vx: 0, vy: 0, k: 0, c: 0 }))
  let target = SHAPES[0]
  let fall = 0
  let fill: Fill = 1
  // Where the merge sat when the tear landed: from then on it stays fixed to
  // the blob's box, so it stretches with the spread like liquid.
  let splash: { box: Box; x: number; y: number } | null = null
  // The springs' own time, in whole steps, and the time asked for.
  let sim = 0
  let clock = 0
  let next = 0

  function springs(omega: number, zeta: number) {
    points.forEach((p, i) => {
      const w = omega * loose[i]
      p.k = w * w
      p.c = 2 * zeta * w
    })
  }
  function centre(): Point {
    let x = 0
    let y = 0
    for (const p of points) {
      x += p.x
      y += p.y
    }
    return { x: x / N, y: y / N }
  }
  const bounds = () => boxOf(points)
  // A push outwards from the middle: the beat of a pop.
  function kick(speed: number) {
    const c = centre()
    for (const p of points) {
      const dx = p.x - c.x
      const dy = p.y - c.y
      const d = Math.hypot(dx, dy) || 1
      p.vx += (dx / d) * speed
      p.vy += (dy / d) * speed
    }
  }

  const EVENTS: [number, () => void][] = [
    [0, () => { springs(30, 0.42); target = SHAPES[0]; fill = 1 }],
    [T.pop2, () => { springs(36, 0.38); target = SHAPES[1]; fill = 2; kick(650) }],
    [T.pop3, () => { springs(36, 0.38); target = SHAPES[2]; fill = 3; kick(650) }],
    [T.merge, () => { springs(34, 0.4); target = SHAPES[3]; fill = 'merge'; kick(380) }],
    [T.merge + 75, () => kick(260)],
    [T.merge + 150, () => kick(200)],
    [T.tear, () => { springs(24, 0.5); target = TEAR }],
    [T.fall, () => springs(38, 0.62)],
    [T.impact, () => {
      // The tear hits the band: most of its speed goes into spreading sideways,
      // most of all at its foot. The top keeps more of its fall than the foot,
      // shading down its height, so no point falls past its neighbour and the
      // edge never folds back on itself.
      springs(17, 0.6)
      target = BAND
      fall = 0
      const c = centre()
      const box = bounds()
      splash = { box, x: c.x - S / 2, y: c.y - S / 2 }
      for (const p of points) {
        const down = clamp((p.y - box.y0) / (box.y1 - box.y0), 0, 1)
        p.vy *= 0.6 - 0.45 * down
        p.vx += Math.sign(p.x - c.x) * 900 * clamp(down, 0.2, 1)
      }
    }],
  ]

  function step(dt: number) {
    for (let i = 0; i < N; i++) {
      const p = points[i]
      const q = target[i]
      p.vx += (-p.k * (p.x - q.x) - p.c * p.vx) * dt
      p.vy += (-p.k * (p.y - q.y - fall) - p.c * p.vy) * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
  }
  function due() {
    while (next < EVENTS.length && sim >= EVENTS[next][0]) EVENTS[next++][1]()
  }

  return {
    R,
    S,
    T,
    points: points as readonly Point[],
    // The outline to draw: the points, with the splash's edge kept smooth,
    // eased onto the band's own edge over the last 220 ms, so the landing
    // ends exactly on the band.
    shown(): Point[] {
      const e = inOutCubic(span(clock, T.end - 220, 220))
      const soft = span(clock, T.impact, 60) * (1 - e)
      const edge = soft > 0 ? smooth(points, soft) : points
      if (e === 0) return edge
      return edge.map((p, i) => ({ x: p.x + (BAND[i].x - p.x) * e, y: p.y + (BAND[i].y - p.y) * e }))
    },
    band: BAND as readonly Point[],
    merge,
    centre,
    bounds,
    get fill() {
      return fill
    },
    get splash() {
      return splash
    },
    get time() {
      return clock
    },
    // Runs the motion on to time `to`, in ms from the first pop, in whole
    // steps, so it moves the same at any frame rate.
    advance(to: number) {
      clock = Math.max(clock, to)
      due()
      while (sim + STEP <= to) {
        if (sim >= T.fall && sim < T.impact) fall = 0.5 * GRAVITY * ((sim - T.fall) / 1000) ** 2
        step(STEP / 1000)
        sim += STEP
        due()
      }
    },
  }
}

export type Scene = ReturnType<typeof createScene>

// Irons out kinks in a closed outline without shrinking it: each point moves
// towards the middle of its neighbours, then back out a little (Taubin's
// smoothing), twice. `amount`, 0 to 1, scales it.
export function smooth(points: readonly Point[], amount: number): Point[] {
  const n = points.length
  let out = points.map((p) => ({ x: p.x, y: p.y }))
  for (let pass = 0; pass < 4; pass++) {
    const k = amount * (pass % 2 ? -0.53 : 0.5)
    out = out.map((p, i) => {
      const a = out[(i - 1 + n) % n]
      const b = out[(i + 1) % n]
      return { x: p.x + k * ((a.x + b.x) / 2 - p.x), y: p.y + k * ((a.y + b.y) / 2 - p.y) }
    })
  }
  return out
}

export function boxOf(points: readonly Point[]): Box {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
