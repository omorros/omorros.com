import type { ByMode, Flow, FlowEdge, FlowNode } from './types'

// The pure parts of the diagram: which boxes and lines a mode uses, the order
// the moment moves through them, where each box sits on a phone, and how a
// line is routed between two measured boxes. No DOM, so the unit tests run
// them in Node.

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

  // A line that would meet its target a few pixels off level runs straight
  // instead, a tiny step reading as a mistake. One end moves along its side,
  // as long as it stays clear of the side's corners and its other lines.
  const SNAP = 12
  const CLEAR = 8
  for (const p of plans) {
    const level = p.out === 'left' || p.out === 'right'
    if (level !== (p.in === 'left' || p.in === 'right')) continue
    const diff = (level ? p.a.top - p.b.top : p.a.left - p.b.left) + p.offOut - p.offIn
    if (diff === 0 || Math.abs(diff) > SNAP) continue
    const fits = (offset: number, box: Box, side: Side, others: number[]) =>
      offset >= CLEAR && offset <= sideLength(box, side) - CLEAR && others.every((o) => Math.abs(o - offset) >= CLEAR)
    const intoSide = plans.filter((q) => q !== p && q.to === p.to && q.in === p.in).map((q) => q.offIn)
    const outOfSide = plans.filter((q) => q !== p && q.from === p.from && q.out === p.out).map((q) => q.offOut)
    if (fits(p.offIn + diff, p.b, p.in, intoSide)) p.offIn += diff
    else if (fits(p.offOut - diff, p.a, p.out, outOfSide)) p.offOut -= diff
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

// Where each box sits on a phone. The grid turns on its side: a box's column
// becomes its row, and its row its place in that row. Boxes that never share
// a mode take turns in one place. A row's boxes share its width evenly, and a
// box alone in its row is centred at two thirds of the width, unless a line
// passes through that row, in which case it keeps to its own lane so the
// line has room beside it. The flow's own phone positions win over all this.
export type PhoneSpot = { row: number; start: number; end: number }

export function phoneLayout(flow: Pick<Flow, 'nodes' | 'edges' | 'phone'>): { tracks: number; spots: Map<string, PhoneSpot> } {
  const disjoint = (a: FlowNode, b: FlowNode) => !!a.modes?.length && !!b.modes?.length && !a.modes.some((m) => b.modes!.includes(m))
  type Placed = { node: FlowNode; col: number; row: number; own: boolean }
  const placed: Placed[] = flow.nodes.map((node) => {
    const own = flow.phone?.[node.id]
    return own ? { node, col: own.col, row: own.row, own: true } : { node, col: node.row, row: node.col, own: false }
  })
  // Boxes that never share a mode take turns in one place.
  for (const p of placed) {
    if (p.own) continue
    const partner = placed.find(
      (q) => q !== p && !q.own && q.row === p.row && q.col < p.col && placed.filter((r) => r.row === q.row && r.col === q.col).every((r) => disjoint(r.node, p.node)),
    )
    if (partner) p.col = partner.col
  }
  const rowsUsed = [...new Set(placed.map((p) => p.row))].sort((a, b) => a - b)
  const lanesUsed = [...new Set(placed.map((p) => p.col))].sort((a, b) => a - b)
  const slotsIn = (row: number) => [...new Set(placed.filter((p) => p.row === row).map((p) => p.col))].sort((a, b) => a - b)
  const widest = Math.max(lanesUsed.length, ...rowsUsed.map((r) => slotsIn(r).length))
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  let tracks = 6
  for (let n = 2; n <= widest; n++) tracks = (tracks * n) / gcd(tracks, n)

  const rowOf = new Map(placed.map((p) => [p.node.id, p.row]))
  const crossed = new Set<number>()
  for (const [from, to] of flow.edges) {
    const a = rowOf.get(from)
    const b = rowOf.get(to)
    if (a === undefined || b === undefined) continue
    for (const r of rowsUsed) if (r > Math.min(a, b) && r < Math.max(a, b)) crossed.add(r)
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
