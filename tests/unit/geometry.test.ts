import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { fan, lines, phoneLayout, roundedPath, route, steps, type Box, type Point } from '../../src/components/site/flow-diagram/geometry.ts'
import { flowProblems } from '../../src/data/projects/validate.ts'
import type { Project, Story } from '../../src/data/projects/schema.ts'
import truevoice from '../../src/data/projects/truevoice.ts'
import basket from '../../src/data/projects/basket.ts'
import wikipedia from '../../src/data/projects/wikipedia-scraper.ts'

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
    for (const p of [truevoice, basket, wikipedia]) assert.deepEqual(flowProblems(p.slug, flowOf(p)), [])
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
