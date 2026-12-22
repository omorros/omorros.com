// The mode switch's ink: the other mode spreads from the switch like ink on
// water, its edge soft and uneven, until it covers the window. These are the
// clip-path keyframes for the new page (ThemeToggle.tsx), a polygon of the
// same points in every frame so the browser can move between them.

// Points round the edge, and keyframes; the browser goes straight from one
// to the next, so enough of them make the easing.
const POINTS = 64
const FRAMES = 24

// Three slow waves round the edge, which turn a little as it spreads.
const WAVES = [
  { k: 2, a: 0.07, p: 0.6, turn: 0.5 },
  { k: 3, a: 0.05, p: 2.2, turn: -0.7 },
  { k: 5, a: 0.025, p: 4.1, turn: 0.9 },
]
const MOST = WAVES.reduce((sum, w) => sum + w.a, 0)

const outCubic = (t: number) => 1 - (1 - t) ** 3

// The keyframes for ink dropped at x, y in a window this wide and tall.
// The last frame clears every corner, so the new page shows whole.
export function floodFrames(x: number, y: number, width: number, height: number): string[] {
  const far = Math.max(...[[0, 0], [width, 0], [0, height], [width, height]].map(([cx, cy]) => Math.hypot(cx - x, cy - y)))
  const reach = (far / (1 - MOST)) * 1.02
  return Array.from({ length: FRAMES + 1 }, (_, f) => {
    const e = f / FRAMES
    const r = reach * outCubic(e)
    // The edge is most uneven while the ink is small and evens out as it spreads.
    const rough = 1 - 0.5 * e
    const points = Array.from({ length: POINTS }, (_, i) => {
      const th = (i / POINTS) * Math.PI * 2
      let s = 1
      for (const w of WAVES) s += w.a * rough * Math.cos(w.k * th + w.p + w.turn * e)
      const px = x + Math.cos(th) * r * s
      const py = y + Math.sin(th) * r * s
      return `${px.toFixed(1)}px ${py.toFixed(1)}px`
    })
    return `polygon(${points.join(', ')})`
  })
}

// How long the ink takes to cover the window, in ms.
export const FLOOD_MS = 750
