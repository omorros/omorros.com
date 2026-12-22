import type { ByMode, Flow, FlowEdge, FlowNode } from './types'

// The pure parts of the diagram: which boxes and lines a mode uses, the order
// the moment moves through them, where each box sits on a wide screen and on
// a phone, and how a line is routed between two measured boxes. No DOM, so
// the unit tests run them in Node.

export type Box = { left: number; top: number; width: number; height: number }
export type Point = [number, number]
export type Side = 'top' | 'right' | 'bottom' | 'left'
export type Step = { arrive: string[]; travel: [string, string][] }

// Whether a box belongs to a mode. A box that lists no modes is in all of
// them, and a diagram without modes uses every box.
export function inMode(node: Pick<FlowNode, 'modes'>, mode: string | null | undefined): boolean {
  return !mode || !node.modes?.length || node.modes.includes(mode)
}

// Text that can differ by mode, for one mode.
export function forMode(text: ByMode<string> | undefined, mode: string | null | undefined): string | undefined {
  if (typeof text === 'string' || text === undefined) return text
  return mode ? text[mode] : undefined
}

// How many hops each box sits from the start, by its longest way in, so a
// box waits for everything that feeds it.
export function depths(nodes: readonly Pick<FlowNode, 'id'>[], edges: readonly FlowEdge[]): Map<string, number> {
  const depth = new Map(nodes.map((n) => [n.id, 0]))
  for (let pass = 0; pass < nodes.length; pass++) {
    for (const [from, to] of edges) {
      if (!depth.has(from) || !depth.has(to)) continue
      depth.set(to, Math.max(depth.get(to) ?? 0, (depth.get(from) ?? 0) + 1))
    }
  }
  return depth
}

// The order the moment moves through a mode. Step 0 is where it starts, with
// nothing travelling. Each later step holds the boxes one hop deeper and the
// lines that end in them, which travel together.
export function steps(nodes: readonly FlowNode[], edges: readonly FlowEdge[], mode?: string | null): Step[] {
  const active = nodes.filter((n) => inMode(n, mode))
  const ids = new Set(active.map((n) => n.id))
  const lines = edges.filter(([from, to]) => ids.has(from) && ids.has(to))
  const depth = depths(active, lines)
  const deepest = Math.max(0, ...depth.values())
  const out: Step[] = []
  for (let d = 0; d <= deepest; d++) {
    const arrive = active.filter((n) => depth.get(n.id) === d).map((n) => n.id)
    if (arrive.length === 0) continue
    const travel = lines.filter(([, to]) => depth.get(to) === d).map(([from, to]): [string, string] => [from, to])
    out.push({ arrive, travel: d === 0 ? [] : travel })
  }
  return out
}

// Where along a box side the index-th of count lines meets it: one line in
// the middle, several spread evenly over the middle 40% of the side.
export function fan(count: number, index: number, side: number): number {
  if (count <= 1) return side / 2
  return side * 0.3 + (side * 0.4 * index) / (count - 1)
}

// The sides a line leaves and enters by. Lines follow the reading direction:
// out of the right side into the left on wide screens, out of the bottom into
// the top on phones. A box straight below (or, on a phone, beside) its source
// takes the line the other way.
export function sides(a: Box, b: Box, vertical: boolean): { out: Side; in: Side } {
  const right = b.left >= a.left + a.width - 1
  const left = b.left + b.width <= a.left + 1
  const below = b.top >= a.top + a.height - 1
  const above = b.top + b.height <= a.top + 1
  if (vertical) {
    if (below) return { out: 'bottom', in: 'top' }
    if (right) return { out: 'right', in: 'left' }
    if (left) return { out: 'left', in: 'right' }
    return { out: 'top', in: 'bottom' }
  }
  if (right) return { out: 'right', in: 'left' }
  if (below) return { out: 'bottom', in: 'top' }
  if (above) return { out: 'top', in: 'bottom' }
  return { out: 'left', in: 'right' }
}

// How long a side is, and the point the given distance along it.
export const sideLength = (box: Box, side: Side) => (side === 'left' || side === 'right' ? box.height : box.width)
function pointOn(box: Box, side: Side, offset: number): Point {
  if (side === 'right') return [box.left + box.width, box.top + offset]
  if (side === 'left') return [box.left, box.top + offset]
  if (side === 'bottom') return [box.left + offset, box.top + box.height]
  return [box.left + offset, box.top]
}

// A right-angle route from box a to box b: out of a's side at offsetOut,
// into b's side at offsetIn, turning once at bend. Without a bend the turn is
// halfway between the boxes. Lines that meet the boxes level go straight.
export function route(a: Box, b: Box, vertical: boolean, offsetOut: number, offsetIn: number, bend?: number): Point[] {
  const s = sides(a, b, vertical)
  const start = pointOn(a, s.out, offsetOut)
  const end = pointOn(b, s.in, offsetIn)
  if (s.out === 'left' || s.out === 'right') {
    if (Math.abs(start[1] - end[1]) < 0.5) return [start, end]
    const x = bend ?? (start[0] + end[0]) / 2
    return [start, [x, start[1]], [x, end[1]], end]
  }
  if (Math.abs(start[0] - end[0]) < 0.5) return [start, end]
  const y = bend ?? (start[1] + end[1]) / 2
  return [start, [start[0], y], [end[0], y], end]
}

// An SVG path through the points with each right angle rounded off. A short
// leg gets a smaller curve so the corners never overlap.
export function roundedPath(points: Point[], radius: number): string {
  const pts = points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.01)
  const r2 = (n: number) => Math.round(n * 100) / 100
  let d = `M${r2(pts[0][0])},${r2(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[i + 1]
    const l1 = Math.hypot(x1 - x0, y1 - y0)
    const l2 = Math.hypot(x2 - x1, y2 - y1)
    const r = Math.min(radius, l1 / 2, l2 / 2)
    d += ` L${r2(x1 - ((x1 - x0) / l1) * r)},${r2(y1 - ((y1 - y0) / l1) * r)}`
    d += ` Q${r2(x1)},${r2(y1)} ${r2(x1 + ((x2 - x1) / l2) * r)},${r2(y1 + ((y2 - y1) / l2) * r)}`
  }
  const [xl, yl] = pts[pts.length - 1]
  return `${d} L${r2(xl)},${r2(yl)}`
}

// A small solid arrowhead whose tip touches the box, and the line's points
// with the end pulled back under it, so the stroke never pokes out past the tip.
export function arrowhead(points: Point[], size: number): { points: Point[]; head: string } {
  const n = points.length
  const [x1, y1] = points[n - 2]
  const [x2, y2] = points[n - 1]
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const ux = (x2 - x1) / len
  const uy = (y2 - y1) / len
  const w = size * 0.58
  const cx = x2 - ux * size
  const cy = y2 - uy * size
  const r2 = (v: number) => Math.round(v * 100) / 100
  const trimmed = points.slice()
  trimmed[n - 1] = [x2 - ux * (size - 1), y2 - uy * (size - 1)]
  return {
    points: trimmed,
    head: `M${r2(x2)},${r2(y2)} L${r2(cx - uy * w)},${r2(cy + ux * w)} L${r2(cx + uy * w)},${r2(cy - ux * w)} Z`,
  }
}

export type Line = { key: string; from: string; to: string; d: string; head: string }

// Routes every line between measured boxes. Several lines on one side of a
// box fan out in the order of the boxes at their other ends, so they never
// cross on the way in or out. Each line turns in the gap just before its
// target, so a line that skips a column runs through the empty cells at its
// source's height. Lines that come into one side from the same direction
// turn at staggered distances, the longest turn nearest the box, so they
// never run along each other.
export function lines(
  edges: readonly (readonly [string, string])[],
  boxes: ReadonlyMap<string, Box>,
  vertical: boolean,
  gap: { x: number; y: number },
  arrow: number,
): Line[] {
  type Plan = { from: string; to: string; a: Box; b: Box; out: Side; in: Side; offOut: number; offIn: number }
  const centre = (box: Box): Point => [box.left + box.width / 2, box.top + box.height / 2]
  const plans: Plan[] = edges.flatMap(([from, to]) => {
    const a = boxes.get(from)
    const b = boxes.get(to)
    if (!a || !b) return []
    const s = sides(a, b, vertical)
    return [{ from, to, a, b, out: s.out, in: s.in, offOut: 0, offIn: 0 }]
  })
  // Along a side, order by the other box's centre: down a left or right
  // side, across a top or bottom one.
  const along = (side: Side, box: Box) => {
    const [x, y] = centre(box)
    return side === 'left' || side === 'right' ? [y, x] : [x, y]
  }
  const byFirst = (p: [number, number], q: [number, number]) => p[0] - q[0] || p[1] - q[1]
  const spread = (key: (p: Plan) => string, side: (p: Plan) => Side, own: (p: Plan) => Box, other: (p: Plan) => Box, set: (p: Plan, v: number) => void) => {
    const groups = new Map<string, Plan[]>()
    for (const p of plans) groups.set(key(p), [...(groups.get(key(p)) ?? []), p])
    for (const group of groups.values()) {
      group.sort((p, q) => byFirst(along(side(p), other(p)) as [number, number], along(side(q), other(q)) as [number, number]))
      group.forEach((p, i) => set(p, fan(group.length, i, sideLength(own(p), side(p)))))
    }
  }
  spread((p) => `${p.from}:${p.out}`, (p) => p.out, (p) => p.a, (p) => p.b, (p, v) => (p.offOut = v))
  spread((p) => `${p.to}:${p.in}`, (p) => p.in, (p) => p.b, (p) => p.a, (p, v) => (p.offIn = v))

  // A line whose ends are not level runs straight instead whenever one end
  // can slide along its side to meet the other: a step in a line reads as a
  // mistake, and boxes that share a row by their tops rarely have their
  // middles level. The end that moves stays clear of its side's corners and
  // its other lines, and the straight line must pass no other box. The far
  // end moves first, so the line keeps the path it already had through the
  // boxes it passes.
  const CLEAR = 8
  type End = 'out' | 'in'
  const offset = (q: Plan, end: End) => (end === 'out' ? q.offOut : q.offIn)
  const neighbours = (p: Plan, end: End) =>
    plans.filter((q) => q !== p && (end === 'out' ? q.from === p.from && q.out === p.out : q.to === p.to && q.in === p.in))
  const straight = new Set<Plan>()
  // Where every line on one side of a box ends up if the end of p moves to
  // v, or nothing when it cannot. Lines keep their order along the side, so
  // a line that slides never crosses its neighbours. Neighbours it would pass
  // spread out evenly in the room left beyond it, unless one of them already
  // runs straight, because moving that one would bend it again.
  const slide = (p: Plan, end: End, v: number): Map<Plan, number> | undefined => {
    const length = sideLength(end === 'out' ? p.a : p.b, end === 'out' ? p.out : p.in)
    if (v < CLEAR || v > length - CLEAR) return undefined
    const moves = new Map<Plan, number>([[p, v]])
    const others = neighbours(p, end)
    for (const [group, from, to] of [
      [others.filter((q) => offset(q, end) < offset(p, end)), 0, v],
      [others.filter((q) => offset(q, end) > offset(p, end)), v, length],
    ] as const) {
      if (group.every((q) => offset(q, end) >= from + CLEAR && offset(q, end) <= to - CLEAR)) continue
      const step = (to - from) / (group.length + 1)
      if (step < CLEAR || group.some((q) => straight.has(q))) return undefined
      ;[...group].sort((q, r) => offset(q, end) - offset(r, end)).forEach((q, i) => moves.set(q, from + step * (i + 1)))
    }
    return moves
  }
  // How far the target end of p sits from level with its source end, or
  // nothing when the line leaves and arrives on sides that do not face.
  const skew = (p: Plan) => {
    const level = p.out === 'left' || p.out === 'right'
    if (level !== (p.in === 'left' || p.in === 'right')) return undefined
    return (level ? p.a.top - p.b.top : p.a.left - p.b.left) + p.offOut - p.offIn
  }
  for (const p of plans) if (Math.abs(skew(p) ?? 1) < 0.5) straight.add(p)
  for (const p of plans) {
    const diff = skew(p)
    if (diff === undefined || straight.has(p)) continue
    const clear = (offOut: number, offIn: number) => !passesBox(pointOn(p.a, p.out, offOut), pointOn(p.b, p.in, offIn), boxes, [p.from, p.to])
    const far = clear(p.offOut, p.offIn + diff) ? slide(p, 'in', p.offIn + diff) : undefined
    const near = far ? undefined : clear(p.offOut - diff, p.offIn) ? slide(p, 'out', p.offOut - diff) : undefined
    const moves = far ?? near
    if (!moves) continue
    for (const [q, v] of moves) {
      if (far) q.offIn = v
      else q.offOut = v
    }
    straight.add(p)
  }

  // The bend for each line: half a gap before its target, staggered for
  // lines that come into one side from the same direction.
  const STAGGER = 6
  const bends = new Map<Plan, number>()
  const into = new Map<string, Plan[]>()
  for (const p of plans) into.set(`${p.to}:${p.in}`, [...(into.get(`${p.to}:${p.in}`) ?? []), p])
  for (const group of into.values()) {
    const horizontal = group[0].in === 'left' || group[0].in === 'right'
    const g = horizontal ? gap.x : gap.y
    // How far each line has to move sideways after its turn, signed by
    // direction. Lines moving the same way share a side of the box.
    const jog = (p: Plan) => {
      const pts = route(p.a, p.b, vertical, p.offOut, p.offIn)
      const [sx, sy] = pts[0]
      const [ex, ey] = pts[pts.length - 1]
      return horizontal ? ey - sy : ex - sx
    }
    for (const sign of [1, -1]) {
      const same = group.filter((p) => Math.sign(jog(p)) === sign)
      // The longest jog turns nearest the box.
      same.sort((p, q) => Math.abs(jog(q)) - Math.abs(jog(p)))
      same.forEach((p, level) => {
        const near = p.in === 'left' ? p.b.left : p.in === 'right' ? p.b.left + p.b.width : p.in === 'top' ? p.b.top : p.b.top + p.b.height
        const far = p.out === 'right' ? p.a.left + p.a.width : p.out === 'left' ? p.a.left : p.out === 'bottom' ? p.a.top + p.a.height : p.a.top
        const room = Math.abs(near - far)
        const distance = Math.min(g / 2, room / 2) - ((same.length - 1) / 2 - level) * STAGGER
        const clamped = Math.max(arrow + 4, Math.min(room - 4, distance))
        const dir = p.in === 'left' || p.in === 'top' ? -1 : 1
        bends.set(p, near + dir * clamped)
      })
    }
  }

  return plans.map((p) => {
    const pts = route(p.a, p.b, vertical, p.offOut, p.offIn, bends.get(p))
    const { points, head } = arrowhead(pts, arrow)
    return { key: `${p.from}>${p.to}`, from: p.from, to: p.to, d: roundedPath(points, 8), head }
  })
}

// Whether the straight line from s to e runs through the inside of any box
// but the ones named. Touching an edge is fine: lines run along the gaps.
export function passesBox(s: Point, e: Point, boxes: ReadonlyMap<string, Box>, except: readonly string[]): boolean {
  const [x0, x1] = [Math.min(s[0], e[0]), Math.max(s[0], e[0])]
  const [y0, y1] = [Math.min(s[1], e[1]), Math.max(s[1], e[1])]
  for (const [id, b] of boxes) {
    if (except.includes(id)) continue
    if (x1 > b.left + 1 && x0 < b.left + b.width - 1 && y1 > b.top + 1 && y0 < b.top + b.height - 1) return true
  }
  return false
}

// A line back to an earlier box, such as links going back on a queue. It
// leaves the step order alone, so it cannot run in the reading direction:
// on a wide screen it leaves the top of its box, runs above the top row in
// the space the grid keeps there and comes down into the top of the earlier
// box; on a phone it does the same down the left side. Both boxes sit in the
// top row on a wide screen (validate.ts checks), so nothing is in the way.
export function loopLines(
  loops: readonly (readonly [string, string])[],
  boxes: ReadonlyMap<string, Box>,
  vertical: boolean,
  lane: number,
  arrow: number,
): Line[] {
  return loops.flatMap(([from, to]) => {
    const a = boxes.get(from)
    const b = boxes.get(to)
    if (!a || !b) return []
    const pts: Point[] = vertical
      ? [
          [a.left, a.top + a.height / 2],
          [lane, a.top + a.height / 2],
          [lane, b.top + b.height / 2],
          [b.left, b.top + b.height / 2],
        ]
      : [
          [a.left + a.width / 2, a.top],
          [a.left + a.width / 2, lane],
          [b.left + b.width / 2, lane],
          [b.left + b.width / 2, b.top],
        ]
    const { points, head } = arrowhead(pts, arrow)
    return [{ key: `${from}>${to}`, from, to, d: roundedPath(points, 8), head }]
  })
}

// Where each box sits on a wide screen for one mode: its own column and row,
// with the columns and rows the mode leaves empty taken out, so a mode with
// fewer boxes draws as compactly as one with all of them.
export function gridLayout(nodes: readonly FlowNode[], mode: string | null | undefined): { cols: number; rows: number; at: Map<string, { col: number; row: number }> } {
  const active = nodes.filter((n) => inMode(n, mode))
  const cols = [...new Set(active.map((n) => n.col))].sort((a, b) => a - b)
  const rows = [...new Set(active.map((n) => n.row))].sort((a, b) => a - b)
  const at = new Map(active.map((n) => [n.id, { col: cols.indexOf(n.col), row: rows.indexOf(n.row) }]))
  return { cols: Math.max(1, cols.length), rows: Math.max(1, rows.length), at }
}

// Where each box sits on a phone, for one mode. The grid turns on its side:
// a box's column becomes its row, and its row its place in that row. Rows
// the mode leaves empty are taken out. A row's boxes share its width evenly,
// and a box alone in its row is centred at two thirds of the width, unless a
// line passes through that row, in which case it keeps to its own lane so
// the line has room beside it. The flow's own phone positions win over all
// this, and one halfway between two places (col: 0.5) sits one lane wide,
// centred under the gap between them, so lines from the boxes either side
// pass it on both sides.
export type PhoneSpot = { row: number; start: number; end: number }

export function phoneLayout(flow: Pick<Flow, 'nodes' | 'edges' | 'phone'>, mode?: string | null): { tracks: number; spots: Map<string, PhoneSpot> } {
  const nodes = flow.nodes.filter((n) => inMode(n, mode))
  const ids = new Set(nodes.map((n) => n.id))
  const edges = flow.edges.filter(([from, to]) => ids.has(from) && ids.has(to))
  const disjoint = (a: FlowNode, b: FlowNode) => !!a.modes?.length && !!b.modes?.length && !a.modes.some((m) => b.modes!.includes(m))
  type Placed = { node: FlowNode; col: number; row: number; own: boolean }
  const placed: Placed[] = nodes.map((node) => {
    const own = flow.phone?.[node.id]
    return own ? { node, col: own.col, row: own.row, own: true } : { node, col: node.row, row: node.col, own: false }
  })
  // Without a mode, boxes that never share one take turns in one place.
  for (const p of placed) {
    if (p.own) continue
    const partner = placed.find(
      (q) => q !== p && !q.own && q.row === p.row && q.col < p.col && placed.filter((r) => r.row === q.row && r.col === q.col).every((r) => disjoint(r.node, p.node)),
    )
    if (partner) p.col = partner.col
  }
  const rowsUsed = [...new Set(placed.map((p) => p.row))].sort((a, b) => a - b)
  const lanesUsed = [...new Set(placed.filter((p) => Number.isInteger(p.col)).map((p) => p.col))].sort((a, b) => a - b)
  const between = placed.some((p) => !Number.isInteger(p.col))
  const slotsIn = (row: number) => [...new Set(placed.filter((p) => p.row === row).map((p) => p.col))].sort((a, b) => a - b)
  const widest = Math.max(lanesUsed.length, ...rowsUsed.map((r) => slotsIn(r).length))
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  const lcm = (a: number, b: number) => (a * b) / gcd(a, b)
  let tracks = 6
  for (let n = 2; n <= widest; n++) tracks = lcm(tracks, n)
  // A box halfway between two lanes starts half a lane in.
  if (between) tracks = lcm(tracks, 2 * Math.max(2, lanesUsed.length))

  const rowOf = new Map(placed.map((p) => [p.node.id, p.row]))
  const crossed = new Set<number>()
  for (const [from, to] of edges) {
    const a = rowOf.get(from)
    const b = rowOf.get(to)
    if (a === undefined || b === undefined) continue
    for (const r of rowsUsed) if (r > Math.min(a, b) && r < Math.max(a, b)) crossed.add(r)
  }
  // How many lanes in from the left a place is, counting halfway places.
  const laneIndex = (col: number) => {
    const below = lanesUsed.filter((l) => l <= col)
    const above = lanesUsed.filter((l) => l >= col)
    if (!below.length || !above.length) return Math.max(0, Math.min(lanesUsed.length - 1, Math.round(col)))
    const lo = below[below.length - 1]
    const hi = above[0]
    const i = lanesUsed.indexOf(lo)
    return hi === lo ? i : i + (col - lo) / (hi - lo)
  }

  const spots = new Map<string, PhoneSpot>()
  for (const p of placed) {
    const slots = slotsIn(p.row)
    const row = rowsUsed.indexOf(p.row) + 1
    let start: number
    let span: number
    if (slots.length > 1) {
      span = tracks / slots.length
      start = slots.indexOf(p.col) * span + 1
    } else if (!Number.isInteger(p.col)) {
      span = tracks / Math.max(2, lanesUsed.length)
      start = laneIndex(p.col) * span + 1
    } else if (crossed.has(p.row) && lanesUsed.length > 1) {
      span = tracks / lanesUsed.length
      start = lanesUsed.indexOf(p.col) * span + 1
    } else {
      span = (tracks * 2) / 3
      start = tracks / 6 + 1
    }
    spots.set(p.node.id, { row, start, end: start + span })
  }
  return { tracks, spots }
}
