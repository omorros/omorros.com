import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { fan, gridLayout, lines, loopLines, passesBox, phoneLayout, roundedPath, route, steps, type Box, type Point } from '../../src/components/site/flow-diagram/geometry.ts'
import { flowProblems } from '../../src/data/projects/validate.ts'
import type { Project, Story } from '../../src/data/projects/schema.ts'
import truevoice from '../../src/data/projects/truevoice.ts'
import basket from '../../src/data/projects/basket.ts'
import wikipedia from '../../src/data/projects/wikipedia-scraper.ts'
import offbabel from '../../src/data/projects/offbabel.ts'
import hamyway from '../../src/data/projects/hamyway-city.ts'
import lantern from '../../src/data/projects/lantern.ts'
import cnn from '../../src/data/projects/deep-learning-cnn-comparison.ts'

// The diagram's geometry and its playing order, worked out without a browser.

const flowOf = (p: Project) => p.caseStudy.story.flow
const straight = (pts: Point[]) => pts.slice(1).every(([x, y], i) => x === pts[i][0] || y === pts[i][1])

describe('routing', () => {
  const a: Box = { left: 0, top: 0, width: 100, height: 50 }
  const b: Box = { left: 200, top: 80, width: 100, height: 50 }

  test('a line between two boxes side by side turns at right angles', () => {
    const pts = route(a, b, false, 25, 25)
    assert.equal(pts.length, 4)
    assert.ok(straight(pts), `segments not all level or upright: ${JSON.stringify(pts)}`)
    // Out of the right side of a, into the left side of b, turning halfway.
    assert.deepEqual(pts[0], [100, 25])
    assert.deepEqual(pts[3], [200, 105])
    assert.equal(pts[1][0], 150)
  })

  test('boxes level with each other get a straight line', () => {
    assert.equal(route(a, { ...b, top: 0 }, false, 25, 25).length, 2)
  })

  test('on a phone a line runs out of the bottom and into the top', () => {
    const below: Box = { left: 120, top: 120, width: 100, height: 50 }
    const pts = route(a, below, true, 50, 50)
    assert.deepEqual(pts[0], [50, 50])
    assert.deepEqual(pts[pts.length - 1], [170, 120])
    assert.ok(straight(pts))
  })

  test('a box straight below its source takes the line downwards on a wide screen', () => {
    const under: Box = { left: 0, top: 100, width: 100, height: 50 }
    assert.deepEqual(route(a, under, false, 50, 50), [[50, 50], [50, 100]])
  })

  test('a rounded path starts and ends on the route', () => {
    const d = roundedPath([[0, 0], [50, 0], [50, 40], [100, 40]], 8)
    assert.match(d, /^M0,0 /)
    assert.match(d, / L100,40$/)
    assert.equal((d.match(/Q/g) ?? []).length, 2)
  })

  test('two lines spread over the middle 40% of a side', () => {
    assert.equal(fan(2, 1, 100) - fan(2, 0, 100), 40)
    assert.equal((fan(2, 0, 100) + fan(2, 1, 100)) / 2, 50)
    assert.equal(fan(1, 0, 100), 50)
  })

  test('lines into one side never share a point', () => {
    const boxes = new Map<string, Box>([
      ['s1', { left: 0, top: 0, width: 100, height: 50 }],
      ['s2', { left: 0, top: 100, width: 100, height: 50 }],
      ['t', { left: 200, top: 50, width: 100, height: 50 }],
    ])
    const ls = lines([['s1', 't'], ['s2', 't']], boxes, false, { x: 50, y: 40 }, 6)
    const ends = ls.map((l) => l.head.split(' ')[0])
    assert.notEqual(ends[0], ends[1])
  })

  test('a line a few pixels off level runs straight instead of stepping', () => {
    const boxes = new Map<string, Box>([
      ['a', { left: 0, top: 0, width: 100, height: 60 }],
      ['b', { left: 200, top: 6, width: 100, height: 40 }],
    ])
    const [line] = lines([['a', 'b']], boxes, false, { x: 50, y: 40 }, 6)
    assert.doesNotMatch(line.d, /Q/)
  })

  test('boxes that share a row by their tops are joined by a straight line, whichever is taller', () => {
    const short: Box = { left: 0, top: 0, width: 100, height: 48 }
    const tall: Box = { left: 200, top: 0, width: 100, height: 120 }
    for (const [a, b] of [[short, tall], [tall, { ...short, left: 200 }]]) {
      const boxes = new Map<string, Box>([['a', a], ['b', { ...b, left: 200 }]])
      const [line] = lines([['a', 'b']], boxes, false, { x: 50, y: 40 }, 6)
      assert.doesNotMatch(line.d, /Q/, line.d)
    }
  })

  test('a line stays bent when running straight would pass through another box', () => {
    // The target's middle is too near its top for the line to come in level,
    // so only the source's end could move, and running level at the
    // target's height would cut through the box in between.
    const boxes = new Map<string, Box>([
      ['a', { left: 0, top: 0, width: 100, height: 200 }],
      ['wall', { left: 150, top: 110, width: 20, height: 40 }],
      ['b', { left: 220, top: 100, width: 100, height: 60 }],
    ])
    const [line] = lines([['a', 'b']], boxes, false, { x: 50, y: 40 }, 6)
    assert.match(line.d, /Q/)
  })

  test('a line that slides to run straight keeps its place among the lines on its side', () => {
    // As in Hamyway: a tall box sends one line up to a box above the next
    // one, and one line level into a short box whose middle is near the top.
    const boxes = new Map<string, Box>([
      ['read', { left: 0, top: 200, width: 150, height: 175 }],
      ['jev', { left: 200, top: 0, width: 150, height: 110 }],
      ['plan', { left: 200, top: 200, width: 150, height: 86 }],
    ])
    const [up, level] = lines([['read', 'jev'], ['read', 'plan']], boxes, false, { x: 50, y: 40 }, 6)
    const startY = (d: string) => Number(/^M[\d.]+,([\d.]+)/.exec(d)![1])
    assert.doesNotMatch(level.d, /Q/, level.d)
    assert.ok(startY(up.d) < startY(level.d), `${up.d} should leave above ${level.d}`)
  })

  test('a straight line touching a box edge does not count as passing through it', () => {
    const boxes = new Map<string, Box>([['x', { left: 10, top: 10, width: 50, height: 50 }]])
    assert.equal(passesBox([0, 10], [100, 10], boxes, []), false)
    assert.equal(passesBox([0, 30], [100, 30], boxes, []), true)
    assert.equal(passesBox([0, 30], [100, 30], boxes, ['x']), false)
  })
})

describe('loops', () => {
  const queue: Box = { left: 200, top: 30, width: 100, height: 60 }
  const filter: Box = { left: 800, top: 30, width: 100, height: 90 }
  const middle: Box = { left: 500, top: 30, width: 100, height: 120 }
  const boxes = new Map<string, Box>([['queue', queue], ['filter', filter], ['middle', middle]])

  test('on a wide screen a loop leaves the top of its box, runs above the row and comes down into the earlier box', () => {
    const [loop] = loopLines([['filter', 'queue']], boxes, false, 15, 6)
    assert.equal(loop.key, 'filter>queue')
    assert.match(loop.d, /^M850,30 /)
    // Its arrowhead points down onto the middle of the queue's top.
    assert.match(loop.head, /^M250,30 /)
    const ys = [...loop.d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => Number(m[2]))
    assert.equal(Math.min(...ys), 15)
  })

  test('on a phone a loop runs down the left side, into the side of the earlier box', () => {
    const phone = new Map<string, Box>([
      ['queue', { left: 60, top: 100, width: 200, height: 60 }],
      ['filter', { left: 16, top: 500, width: 150, height: 90 }],
    ])
    const [loop] = loopLines([['filter', 'queue']], phone, true, 8, 5)
    assert.match(loop.d, /^M16,545 /)
    assert.match(loop.head, /^M60,130 /)
  })

  test('a loop plays no part in the order of the steps', () => {
    const f = flowOf(wikipedia)
    assert.deepEqual(f.loops, [['filter', 'queue']])
    assert.deepEqual(
      steps(f.nodes, f.edges).map((s) => s.arrive),
      [['start'], ['queue'], ['workers'], ['wiki', 'seen'], ['filter', 'result']],
    )
  })
})

describe('each mode drawn on its own', () => {
  test("OffBabel's sign mode draws as one row of four, with no gaps where the speaking boxes were", () => {
    const { cols, rows, at } = gridLayout(flowOf(offbabel).nodes, 'sign')
    assert.equal(cols, 4)
    assert.equal(rows, 1)
    assert.deepEqual(['camera', 'sign', 'memory', 'progress'].map((id) => at.get(id)?.col), [0, 1, 2, 3])
    assert.equal(at.has('mic'), false)
  })

  test("Hamyway's live call draws as one row of five", () => {
    const { cols, rows } = gridLayout(flowOf(hamyway).nodes, 'call')
    assert.deepEqual([cols, rows], [5, 1])
    assert.deepEqual([gridLayout(flowOf(hamyway).nodes, 'case').cols, gridLayout(flowOf(hamyway).nodes, 'case').rows], [5, 2])
  })

  test('on a phone a mode with one box per row reads straight down the middle', () => {
    for (const [p, mode] of [[offbabel, 'sign'], [hamyway, 'call']] as const) {
      const { tracks, spots } = phoneLayout(flowOf(p), mode)
      const all = [...spots.values()]
      assert.deepEqual(all.map((s) => s.row), all.map((_, i) => i + 1), `${p.slug} rows`)
      for (const s of all) assert.deepEqual([s.start, s.end], [tracks / 6 + 1, tracks / 6 + 1 + (tracks * 2) / 3], p.slug)
    }
  })
})

describe('playing order', () => {
  test('telehealth moves from the call to the report one hop at a time', () => {
    const f = flowOf(truevoice)
    assert.deepEqual(
      steps(f.nodes, f.edges, 'telehealth').map((s) => s.arrive),
      [['call'], ['api'], ['stt', 'voice'], ['match'], ['gp'], ['report']],
    )
  })

  test('in person starts from the laptop mic', () => {
    const f = flowOf(truevoice)
    assert.deepEqual(steps(f.nodes, f.edges, 'inperson')[0].arrive, ['room'])
  })

  test('the first step travels nothing, and each later one travels the lines into its boxes', () => {
    const f = flowOf(truevoice)
    const s = steps(f.nodes, f.edges, 'telehealth')
    assert.deepEqual(s[0].travel, [])
    assert.deepEqual(s[2].travel, [['api', 'stt'], ['api', 'voice']])
    assert.deepEqual(s[3].travel, [['stt', 'match'], ['voice', 'match']])
  })

  test('a diagram without modes uses every box', () => {
    const f = flowOf(basket)
    assert.equal(steps(f.nodes, f.edges).flatMap((s) => s.arrive).length, f.nodes.length)
  })
})

describe('phone layout', () => {
  test('TrueVoice reads as the mock: the call and the laptop mic take turns, the services sit side by side', () => {
    const { tracks, spots } = phoneLayout(flowOf(truevoice))
    const call = spots.get('call')!
    const room = spots.get('room')!
    const stt = spots.get('stt')!
    const voice = spots.get('voice')!
    assert.deepEqual(call, room)
    // Alone in its row, so centred at two thirds of the width.
    assert.equal(call.end - call.start, (tracks * 2) / 3)
    assert.equal(stt.row, voice.row)
    assert.equal(stt.end, voice.start)
    // The report sits under the doctor's screen, as its phone position says.
    assert.equal(spots.get('report')!.row, spots.get('gp')!.row + 1)
  })

  test('a box alone in a row that a line passes through keeps to its lane', () => {
    // Basket: the line from the date finder to the spike detector passes
    // the classifier's row, so the classifier keeps to the right.
    const { tracks, spots } = phoneLayout(flowOf(basket))
    const classify = spots.get('classify')!
    assert.equal(classify.start, tracks / 2 + 1)
    assert.equal(spots.get('date')!.end, classify.start)
  })

  test('CNN on a phone: the baselines share a row and EfficientNetB0 sits under the gap between them, half the width', () => {
    const { tracks, spots } = phoneLayout(flowOf(cnn))
    const custom = spots.get('custom')!
    const resnet = spots.get('resnet')!
    const effnet = spots.get('effnet')!
    assert.equal(custom.row, resnet.row)
    assert.equal(effnet.row, custom.row + 1)
    assert.deepEqual([effnet.start, effnet.end], [tracks / 4 + 1, (tracks * 3) / 4 + 1])
    assert.equal(spots.get('pick')!.row, effnet.row + 1)
  })

  test('Lantern on a phone: the room graph keeps half the width under the listing agent', () => {
    const { tracks, spots } = phoneLayout(flowOf(lantern))
    const agent = spots.get('agent')!
    const rooms = spots.get('rooms')!
    assert.deepEqual([rooms.start, rooms.end], [agent.start, agent.end])
    assert.equal(rooms.end - rooms.start, tracks / 2)
    assert.equal(spots.get('route')!.row, rooms.row + 1)
  })

  test('Wikipedia keeps the seen set clear of the line to the result', () => {
    const { spots } = phoneLayout(flowOf(wikipedia))
    const wiki = spots.get('wiki')!
    const seen = spots.get('seen')!
    const result = spots.get('result')!
    assert.ok(wiki.end <= seen.start || wiki.row !== seen.row)
    assert.ok(result.start >= wiki.end || result.row !== wiki.row)
  })
})

describe('diagram checks', () => {
  type Flow = Story['flow']
  const box = (id: string, col: number, row: number, extra: object = {}) => ({ id, label: id, note: '', col, row, ...extra })
  const base = (extra: object = {}) =>
    ({ tones: { t: { mark: 'dot' } }, nodes: [box('a', 0, 0), box('b', 1, 0)], edges: [['a', 'b']], ...extra }) as unknown as Flow

  test('the migrated diagrams have no problems', () => {
    for (const p of [truevoice, basket, wikipedia, offbabel, hamyway, lantern, cnn]) assert.deepEqual(flowProblems(p.slug, flowOf(p)), [])
  })

  test('a loop that goes forwards, or below the top row', () => {
    const nodes = [box('a', 0, 0), box('b', 1, 0), box('c', 1, 1)]
    const edges = [['a', 'b'], ['a', 'c']]
    assert.ok(flowProblems('f', base({ nodes, edges, loops: [['a', 'b']] })).some((p) => /goes forwards/.test(p)))
    assert.ok(flowProblems('f', base({ nodes, edges, loops: [['c', 'a']] })).some((p) => /must be in row 0/.test(p)))
    assert.deepEqual(flowProblems('f', base({ nodes, edges, loops: [['b', 'a']] })).filter((p) => /loop/.test(p)), [])
  })

  test('a phone position between two columns must be a half', () => {
    assert.ok(flowProblems('f', base({ phone: { a: { col: 0.3, row: 0 } } })).some((p) => /use whole numbers, or a half column/.test(p)))
    assert.deepEqual(flowProblems('f', base({ phone: { a: { col: 0.5, row: 0 } } })), [])
  })

  test('two steps that wait for the reader in one mode', () => {
    const f = base({ nodes: [box('a', 0, 0), box('b', 1, 0, { onRequest: 'Go' }), box('c', 2, 0, { onRequest: 'Go on' })], edges: [['a', 'b'], ['b', 'c']] })
    assert.ok(flowProblems('f', f).some((p) => /both wait for the reader/.test(p)))
  })

  test('a phone position for a box that does not exist', () => {
    assert.ok(flowProblems('f', base({ phone: { nope: { col: 0, row: 0 } } })).some((p) => /places "nope", which is not a box/.test(p)))
  })

  test('boxes that never show together may share a cell, others may not', () => {
    const modes = { one: { label: 'One' }, two: { label: 'Two' } }
    const nodes = (second: string[]) => [box('a', 0, 0, { modes: ['one'] }), box('b', 0, 0, { modes: second }), box('c', 1, 0)]
    const f = (second: string[]) => base({ modes, nodes: nodes(second), edges: [['a', 'c'], ['b', 'c']] })
    assert.deepEqual(flowProblems('f', f(['two'])), [])
    assert.ok(flowProblems('f', f(['one', 'two'])).some((p) => /share column 0, row 0/.test(p)))
  })

  test('a tone that travels with no mark', () => {
    const f = base({ tones: { t: { swatch: 'grey' } }, nodes: [box('a', 0, 0, { tone: 't' }), box('b', 1, 0)] })
    assert.ok(flowProblems('f', f).some((p) => /tone "t" has no mark/.test(p)))
  })
})
