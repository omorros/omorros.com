// Marbled paper, made the way a marbler makes it: drops of ink spread on the
// size and push the ink already there outwards, then combs are drawn through.
// Each step is one operation on the sheet; render.ts paints a pixel by
// undoing them, last first, until it lands inside a drop or on bare paper
// (after Jaffer, "Mathematical marbling"). Coordinates are sheet units, with
// y pointing down.

export const DROP = 0
export const COMB = 1
export const WAVE = 2
export const VORTEX = 3

// [kind, x, y, a, b, c, d, e]: what the numbers mean depends on the kind.
export type Op = [number, number, number, number, number, number, number, number]

// The paper and the three inks, as RGB. Paper first: a pixel that no drop
// reaches is bare paper. Red is the site's own red.
export const PALETTE = [
  [239, 231, 214], // paper
  [164, 38, 44], // red
  [30, 33, 46], // ink
  [112, 26, 32], // deep red
] as const

// Four colours in that order: paper, then the inks a drop can be.
export type Palette = readonly (readonly [number, number, number])[]

// The night paper, for dark mode: the same four colours with paper and ink
// swapped, so the ground is the ink and the cream runs through it as veins.
export const NIGHT: Palette = [PALETTE[2], PALETTE[1], PALETTE[0], PALETTE[3]]

// A drop of colour `colour` (an index into PALETTE), radius r, at x, y.
export const drop = (x: number, y: number, r: number, colour: number): Op => [DROP, x, y, r, 0, 0, 0, colour]

// A comb drawn along `angle` (radians), pushing the ink by up to `push`, the
// push halving every `falloff` units away from a tine. Tines sit `spacing`
// apart; with backAndForth every other tine runs the other way, as in a
// gel-git. spacing 0 is a single stylus line through x, y.
export const comb = (angle: number, push: number, falloff: number, spacing: number, backAndForth = true, x = 0, y = 0): Op => [
  COMB, x, y, angle, push, falloff, spacing, backAndForth ? 1 : 0,
]

// Shifts the ink along `angle` by a sine of its position across it. On its
// own it ripples the sheet; two of them around a comb bend the comb's path.
export const wave = (angle: number, amplitude: number, length: number, phase = 0): Op => [WAVE, 0, 0, angle, amplitude, length, phase, 0]

// Turns the ink around x, y by up to `turn` radians, less with distance.
export const vortex = (x: number, y: number, turn: number, radius: number): Op => [VORTEX, x, y, turn, radius, 0, 0, 0]

// A comb drawn along sine curves, the stroke that makes a bouquet: bend the
// sheet, comb straight, bend it back.
export const wavyComb = (angle: number, push: number, falloff: number, spacing: number, amplitude: number, length: number): Op[] => [
  wave(angle + Math.PI / 2, amplitude, length),
  comb(angle, push, falloff, spacing, true),
  wave(angle + Math.PI / 2, -amplitude, length),
]

// A small seeded random generator (mulberry32), so a sheet comes out the same
// every time.
export function random(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Sheet = {
  seed: number
  width: number
  height: number
  // How far past the edges drops still fall, so combing never pulls bare
  // paper in from outside.
  margin: number
  vortices: [x: number, y: number, turn: number, radius: number][]
}

// Float drops of random size and colour until their area is `cover` times
// the sheet's, margin included.
function float(next: () => number, sheet: Sheet, minR: number, maxR: number, colours: number[], cover: number): Op[] {
  const { width, height, margin } = sheet
  const ops: Op[] = []
  const target = (width + 2 * margin) * (height + 2 * margin) * cover
  for (let area = 0; area < target; ) {
    const r = minR + next() * (maxR - minR)
    const x = next() * (width + 2 * margin) - margin
    const y = next() * (height + 2 * margin) - margin
    ops.push(drop(x, y, r, colours[Math.floor(next() * colours.length)]))
    area += Math.PI * r * r
  }
  return ops
}

// The bouquet pattern: the sheet covered in drops, a gel-git across, a fine
// comb down, then a wavy comb across, which draws the bouquets.
export function bouquet(sheet: Sheet): Op[] {
  const ops = float(random(sheet.seed), sheet, 20, 44, [1, 1, 2, 0, 3, 1], 1.3)
  ops.push(comb(0, 70, 22, 80), comb(Math.PI / 2, 40, 7, 16, false), ...wavyComb(0, 70, 18, 90, 30, 180))
  for (const [x, y, turn, radius] of sheet.vortices) ops.push(vortex(x, y, turn, radius))
  return ops
}

// The square sheet the favicon is cut from.
export const ICON_SHEET: Sheet = { seed: 11, width: 1000, height: 1000, margin: 100, vortices: [[700, 300, 2, 120]] }
// The favicon's square on that sheet: x, y, width, height.
export const ICON_VIEW = [380, 330, 170, 170] as const
// The squares the tab's favicon cycles through, the favicon first: red and
// cream flames, a big ink swirl, cream with a red sweep, deep red with ink,
// and cream with red waves. Large shapes, so each still reads at 16 pixels.
export const ICON_FRAMES = [
  ICON_VIEW,
  [120, 330, 170, 170],
  [230, 670, 170, 170],
  [560, 560, 170, 170],
  [670, 330, 170, 170],
] as const

// How many CSS pixels one sheet unit takes in the endpaper band.
export const BAND_SCALE = 0.6

// The sheet for a band this many CSS pixels wide and tall, rounded up to a
// step of width so a small resize keeps the same paper.
export function bandSheet(cssWidth: number, cssHeight: number): Sheet {
  const width = Math.ceil(cssWidth / BAND_SCALE / 400) * 400
  const height = Math.ceil(cssHeight / BAND_SCALE)
  const vortices: Sheet['vortices'] = []
  for (let x = 700, turn = 2; x < width; x += 1300, turn = -turn) vortices.push([x, height * 0.5, turn, 120])
  return { seed: 11, width, height, margin: 220, vortices }
}

// The part of a band sheet a band this many CSS pixels wide and tall shows:
// its middle, at the fixed scale, so a wider window shows more paper, not
// bigger paper. x, y, width, height, in sheet units.
export function bandView(sheet: Sheet, cssWidth: number, cssHeight: number) {
  const w = cssWidth / BAND_SCALE
  return [(sheet.width - w) / 2, 0, w, cssHeight / BAND_SCALE] as const
}
