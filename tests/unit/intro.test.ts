import assert from 'node:assert/strict'
import { test } from 'node:test'
import { INTRO_KEY, createScene, introScript } from '../../src/lib/marble/intro.ts'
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
// has already opened the site, and the reduced motion setting.
function head(path: string, opened: boolean, reduce = false) {
  const attributes = new Set<string>()
  const stored = new Map(opened ? [[INTRO_KEY, '1']] : [])
  const page = {
    document: { documentElement: { setAttribute: (k: string) => attributes.add(k), removeAttribute: (k: string) => attributes.delete(k) } },
    location: { pathname: path },
    sessionStorage: { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) },
    matchMedia: () => ({ matches: reduce }),
    window: {} as { omorrosIntro?: number },
    setTimeout: () => 7,
  }
  new Function(...Object.keys(page), introScript)(...Object.values(page))
  return { plays: attributes.has('data-intro'), opened: stored.has(INTRO_KEY), failsafe: page.window.omorrosIntro }
}

test('the head script plays it only when a tab opens the site on Home, without reduced motion', () => {
  assert.deepEqual(head('/', false), { plays: true, opened: true, failsafe: 7 })
  assert.deepEqual(head('/', true), { plays: false, opened: true, failsafe: undefined })
  assert.deepEqual(head('/', false, true), { plays: false, opened: true, failsafe: undefined })
  // Opening the site on another page counts too, so Home later never plays it.
  assert.deepEqual(head('/projects', false), { plays: false, opened: true, failsafe: undefined })
  assert.match(introScript, /setTimeout\(function\(\)\{r\.removeAttribute\('data-intro'\)\},1500\)/)
})
