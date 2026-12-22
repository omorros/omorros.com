import assert from 'node:assert/strict'
import { test } from 'node:test'
import { floodFrames } from '../../src/lib/flood.ts'

// The mode switch's ink (src/lib/flood.ts): clip-path keyframes for the new
// page, from a drop at the switch to the whole window.

const pointsOf = (frame: string) =>
  [...frame.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }))

// Whether a point is inside a polygon, by counting crossings.
function inside(p: { x: number; y: number }, poly: { x: number; y: number }[]) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

const CASES = [
  [640, 760, 1280, 800], // the switch, in the footer of a desktop window
  [187, 700, 375, 812], // on a phone
  [640, 400, 1280, 800], // a key press: the middle of the window
]

test('every frame has the same points, so the browser can move between them', () => {
  for (const [x, y, w, h] of CASES) {
    const frames = floodFrames(x, y, w, h)
    assert.ok(frames.length >= 12)
    const counts = new Set(frames.map((f) => pointsOf(f).length))
    assert.deepEqual([...counts], [64])
  }
})

test('it starts as a drop at the switch and ends covering every corner of the window', () => {
  for (const [x, y, w, h] of CASES) {
    const frames = floodFrames(x, y, w, h)
    for (const p of pointsOf(frames[0])) assert.ok(Math.hypot(p.x - x, p.y - y) < 1)
    const last = pointsOf(frames.at(-1)!)
    for (const corner of [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: 0, y: h }, { x: w, y: h }]) {
      assert.ok(inside(corner, last), `corner ${corner.x},${corner.y} of ${w}x${h}`)
    }
  }
})

test('it only grows, fast at first and slowing as it covers the window', () => {
  const frames = floodFrames(640, 760, 1280, 800)
  // Its average radius: its edge evens out as it spreads.
  const size = frames.map((f) => {
    const radii = pointsOf(f).map((p) => Math.hypot(p.x - 640, p.y - 760))
    return radii.reduce((a, b) => a + b, 0) / radii.length
  })
  for (let i = 1; i < size.length; i++) assert.ok(size[i] >= size[i - 1])
  assert.ok(size[3] - size[0] > size.at(-1)! - size.at(-4)!)
})

test('its edge is uneven, not a circle', () => {
  const frame = pointsOf(floodFrames(640, 400, 1280, 800)[8])
  const radii = frame.map((p) => Math.hypot(p.x - 640, p.y - 400))
  assert.ok(Math.max(...radii) / Math.min(...radii) > 1.15)
})
