import assert from 'node:assert/strict'
import { test } from 'node:test'
import { INTRO_KEY, INTRO_WAIT, createScene, introScript, smooth } from '../../src/lib/marble/intro.ts'
import { DROP, NIGHT, PALETTE, VORTEX, WAVE } from '../../src/lib/marble/ops.ts'

// The landing on Home (src/lib/marble/intro.ts): three pops, the merge, a tear
// that falls onto the endpaper band and becomes it.

// A desktop window, a phone, a large screen and a short window.
const STAGES = [
  { width: 1280, height: 800, bandTop: 688, bandHeight: 112 },
  { width: 375, height: 812, bandTop: 732, bandHeight: 80 },
  { width: 1920, height: 1080, bandTop: 968, bandHeight: 112 },
  { width: 1280, height: 600, bandTop: 544, bandHeight: 56 },
]

test('it pops red, ink and deep red, then merges them, in order and in about a second and a half', () => {
  for (const stage of STAGES) {
    const scene = createScene(stage)
    const { T } = scene
    assert.ok(T.pop2 < T.pop3 && T.pop3 < T.merge && T.merge < T.tear && T.tear < T.fall && T.fall < T.impact && T.impact < T.end)
    assert.ok(T.end < 1700, `ends at ${T.end}`)
    const fills = [100, T.pop2 + 10, T.pop3 + 10, T.merge + 10].map((t) => (scene.advance(t), scene.fill))
    assert.deepEqual(fills, [1, 2, 3, 'merge'])
  }
})

test('the tear falls straight down the middle and splashes just above the band', () => {
  for (const stage of STAGES) {
    const scene = createScene(stage)
    scene.advance(scene.T.impact - 3)
    assert.ok(Math.abs(scene.centre().x - stage.width / 2) < 2)
    // It trails its target a little as it falls, so its foot is just short
    // of the band when it splashes.
    const foot = scene.bounds().y1
    assert.ok(foot > stage.bandTop - scene.R * 0.75 && foot < stage.bandTop, `foot at ${foot}`)
  }
})

test('it ends exactly on the band, so the real band can take over unseen', () => {
  for (const stage of STAGES) {
    const scene = createScene(stage)
    scene.advance(scene.T.end)
    const shown = scene.shown()
    shown.forEach((p, i) => {
      assert.ok(Math.abs(p.x - scene.band[i].x) < 1e-6 && Math.abs(p.y - scene.band[i].y) < 1e-6)
    })
    for (const p of scene.band) {
      const onEdge =
        p.x === 0 || p.x === stage.width || p.y === stage.bandTop || p.y === stage.bandTop + stage.bandHeight
      assert.ok(onEdge && p.y >= stage.bandTop && p.y <= stage.bandTop + stage.bandHeight)
    }
  }
})

// How hard the outline turns back against itself anywhere, in degrees: a
// point turning one way while its neighbours turn the other is a barb.
function worstBarb(points: readonly { x: number; y: number }[]) {
  const n = points.length
  const turn = points.map((p, i) => {
    const a = points[(i - 1 + n) % n]
    const b = points[(i + 1) % n]
    let d = ((Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x)) * 180) / Math.PI
    while (d > 180) d -= 360
    while (d < -180) d += 360
    return d
  })
  return Math.max(0, ...turn.map((d, i) => (Math.sign(d) !== Math.sign(turn[(i - 1 + n) % n] + turn[(i + 1) % n]) ? Math.abs(d) : 0)))
}

test('the splash keeps a smooth edge on a phone and on a computer, with no barbs', () => {
  for (const stage of [
    { width: 320, height: 568, bandTop: 519, bandHeight: 50 },
    { width: 390, height: 664, bandTop: 603, bandHeight: 62 },
    { width: 430, height: 739, bandTop: 668, bandHeight: 71 },
    { width: 1280, height: 800, bandTop: 688, bandHeight: 112 },
  ]) {
    const scene = createScene(stage)
    let worst = 0
    for (let t = scene.T.impact + 10; t <= scene.T.end - 230; t += 5) {
      scene.advance(t)
      worst = Math.max(worst, worstBarb(scene.shown()))
    }
    assert.ok(worst < 45, `${stage.width} by ${stage.height}: a barb turning ${Math.round(worst)} degrees`)
  }
})

test('smoothing irons out a kink without shrinking the shape', () => {
  const circle = Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2
    return { x: Math.cos(a) * 100, y: Math.sin(a) * 100 + (i === 10 ? 30 : 0) }
  })
  const soft = smooth(circle, 1)
  const area = (ps: { x: number; y: number }[]) => Math.abs(ps.reduce((s, p, i) => s + p.x * ps[(i + 1) % ps.length].y - ps[(i + 1) % ps.length].x * p.y, 0)) / 2
  assert.ok(Math.abs(area(soft) / area(circle) - 1) < 0.03)
  assert.ok(Math.abs(soft[10].y - circle[10].y) > 10)
  assert.deepEqual(smooth(circle, 0), circle)
})

test('it moves the same every time, whatever the frame rate', () => {
  const a = createScene(STAGES[0])
  const b = createScene(STAGES[0])
  a.advance(1200)
  for (let t = 0; t <= 1200; t += 16.7) b.advance(t)
  b.advance(1200)
  a.points.forEach((p, i) => {
    assert.ok(Math.abs(p.x - b.points[i].x) < 1e-9 && Math.abs(p.y - b.points[i].y) < 1e-9)
  })
})

test('the merge is marbling: a deep red bath, the red, the ink and a little paper dropped in, and a swirl that only turns on', () => {
  const scene = createScene(STAGES[0])
  const ops = scene.merge(scene.T.tear)
  assert.deepEqual(ops[0], [DROP, 0, 0, scene.S * 2, 0, 0, 0, 3])
  assert.deepEqual(
    ops.slice(1, 4).map((op) => [op[0], op[7]]),
    [[DROP, 1], [DROP, 2], [DROP, 0]],
  )
  assert.equal(ops[4][0], WAVE)
  assert.equal(ops[5][0], VORTEX)
  let turn = 0
  for (let t = scene.T.merge; t <= scene.T.end; t += 20) {
    const swirl = scene.merge(t).find((op) => op[0] === VORTEX)
    const now = swirl ? swirl[3] : 0
    assert.ok(now >= turn)
    turn = now
  }
  // Before the merge there is only the bath.
  assert.equal(scene.merge(scene.T.merge - 1).length, 2)
})

test('the night paper is the same four colours with paper and ink swapped', () => {
  assert.deepEqual(NIGHT, [PALETTE[2], PALETTE[1], PALETTE[0], PALETTE[3]])
})

// Runs the head script against a stand-in page: the path, whether this tab
// has already opened the site, the reduced motion and data saver settings.
// The first frame and the timer only run when asked.
function head(path: string, opened: boolean, { reduce = false, saveData = false } = {}) {
  const attributes = new Set<string>()
  const stored = new Map(opened ? [[INTRO_KEY, '1']] : [])
  const frames: (() => void)[] = []
  const timers: [() => void, number][] = []
  const page = {
    document: { documentElement: { setAttribute: (k: string) => attributes.add(k), removeAttribute: (k: string) => attributes.delete(k) } },
    location: { pathname: path },
    navigator: { connection: { saveData } },
    sessionStorage: { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) },
    matchMedia: () => ({ matches: reduce }),
    window: {} as { omorrosIntro?: boolean },
    requestAnimationFrame: (f: () => void) => frames.push(f),
    setTimeout: (f: () => void, ms: number) => timers.push([f, ms]),
  }
  new Function(...Object.keys(page), introScript)(...Object.values(page))
  const covered = () => attributes.has('data-intro')
  return {
    plays: covered(),
    opened: stored.has(INTRO_KEY),
    // The first frame paints, then the timer runs out, with the landing
    // begun or not by then. Says whether the cover is still up.
    after(begun: boolean) {
      frames.forEach((f) => f())
      if (begun) page.window.omorrosIntro = true
      assert.deepEqual(timers.map(([, ms]) => ms), [INTRO_WAIT])
      timers.forEach(([f]) => f())
      return covered()
    },
  }
}

test('the head script plays it only when a tab opens the site on Home, without reduced motion or the data saver', () => {
  const plays = (h: ReturnType<typeof head>) => ({ plays: h.plays, opened: h.opened })
  assert.deepEqual(plays(head('/', false)), { plays: true, opened: true })
  assert.deepEqual(plays(head('/', true)), { plays: false, opened: true })
  assert.deepEqual(plays(head('/', false, { reduce: true })), { plays: false, opened: true })
  assert.deepEqual(plays(head('/', false, { saveData: true })), { plays: false, opened: true })
  // Opening the site on another page counts too, so Home later never plays it.
  assert.deepEqual(plays(head('/projects', false)), { plays: false, opened: true })
})

test('half a second after the first paint the cover lifts, unless the landing has begun', () => {
  assert.equal(INTRO_WAIT, 500)
  assert.equal(head('/', false).after(false), false)
  assert.equal(head('/', false).after(true), true)
})
