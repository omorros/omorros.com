import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BAND_SCALE, COMB, DROP, ICON_FRAMES, ICON_SHEET, ICON_VIEW, VORTEX, WAVE, bandSheet, bouquet } from '../../src/lib/marble/ops.ts'

// The marbled paper (src/lib/marble): the same sheet every time, drops over
// the whole sheet, and few enough operations for the graphics chip.

test('a sheet comes out the same every time', () => {
  assert.deepEqual(bouquet(ICON_SHEET), bouquet(ICON_SHEET))
  assert.notDeepEqual(bouquet(ICON_SHEET), bouquet({ ...ICON_SHEET, seed: 12 }))
})

test('the drops cover the sheet and its margin, and none falls outside it', () => {
  const sheet = bandSheet(1280, 112)
  const drops = bouquet(sheet).filter((op) => op[0] === DROP)
  const area = drops.reduce((sum, op) => sum + Math.PI * op[3] ** 2, 0)
  const { width, height, margin } = sheet
  assert.ok(area >= (width + 2 * margin) * (height + 2 * margin))
  for (const [, x, y] of drops) {
    assert.ok(x >= -margin && x <= width + margin && y >= -margin && y <= height + margin)
  }
})

test('the drops come first, then the combs, the bends around the wavy comb and the vortices', () => {
  const ops = bouquet(bandSheet(1280, 112))
  const drops = ops.findLastIndex((op) => op[0] === DROP) + 1
  assert.ok(ops.slice(0, drops).every((op) => op[0] === DROP))
  const after = ops.slice(drops).map((op) => op[0])
  assert.deepEqual(after.slice(0, 5), [COMB, COMB, WAVE, COMB, WAVE])
  assert.ok(after.length > 5 && after.slice(5).every((kind) => kind === VORTEX))
})

test('a band sheet fits its band at the fixed scale and steps in widths of 400 units', () => {
  for (const [w, h] of [[375, 80], [1280, 112], [1920, 112], [3840, 112]]) {
    const sheet = bandSheet(w, h)
    assert.ok(sheet.width >= w / BAND_SCALE && sheet.width < w / BAND_SCALE + 400)
    assert.equal(sheet.width % 400, 0)
    assert.equal(sheet.height, Math.ceil(h / BAND_SCALE))
  }
  // A small resize keeps the same paper.
  assert.deepEqual(bandSheet(1280, 112), bandSheet(1300, 112))
})

test('even a 4K-wide band stays under 2,048 operations, the smallest texture WebGL2 allows', () => {
  assert.ok(bouquet(bandSheet(3840, 112)).length < 2048)
})

test('the favicon cycles through five squares of its sheet, its own square first, none the same', () => {
  assert.equal(ICON_FRAMES.length, 5)
  assert.deepEqual(ICON_FRAMES[0], ICON_VIEW)
  assert.equal(new Set(ICON_FRAMES.map((v) => v.join())).size, ICON_FRAMES.length)
  for (const [x, y, w, h] of ICON_FRAMES) {
    assert.ok(x >= 0 && y >= 0 && x + w <= ICON_SHEET.width && y + h <= ICON_SHEET.height)
    assert.equal(w, h)
  }
})
