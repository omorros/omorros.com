import type { FlowEdge, FlowNode } from '@/components/site/flow-diagram'
import type { Project, Story } from './schema'

// Checks on the project data that types cannot express. index.ts runs them
// whenever the data loads, so a mistake fails `next dev` and the Vercel build
// instead of shipping. Pure: no file system, so it runs anywhere.

const FEATURED_COUNT = 6
const MAX_COLS = 5
const MAX_ROWS = 3
const MARKS = ['bar', 'dot']

export function flowProblems(where: string, flow: Story['flow']): string[] {
  const problems: string[] = []
  const nodes: readonly FlowNode[] = flow.nodes
  const edges: readonly FlowEdge[] = flow.edges
  const tones = new Set(Object.keys(flow.tones))
  const byId = new Map<string, FlowNode>()
  const cells = new Map<string, FlowNode[]>()
  for (const n of nodes) {
    if (byId.has(n.id)) problems.push(`${where}: two boxes have the id "${n.id}"`)
    byId.set(n.id, n)
    // Boxes in modes that never meet may take turns in one cell, so a mode
    // does not leave a row of empty cells behind.
    const cell = `${n.col},${n.row}`
    if ((cells.get(cell) ?? []).some((other) => together(other, n))) problems.push(`${where}: two boxes share column ${n.col}, row ${n.row}`)
    cells.set(cell, [...(cells.get(cell) ?? []), n])
    if (n.tone && !tones.has(n.tone)) problems.push(`${where}: "${n.id}" uses the tone "${n.tone}", which is not declared`)
    if (n.col < 0 || n.col >= MAX_COLS) problems.push(`${where}: "${n.id}" is in column ${n.col}; use 0 to ${MAX_COLS - 1}`)
    if (n.row < 0 || n.row >= MAX_ROWS) problems.push(`${where}: "${n.id}" is in row ${n.row}; use 0 to ${MAX_ROWS - 1}`)
  }
  const seen = new Set<string>()
  const linked = new Set<string>()
  for (const [from, to, tone] of edges) {
    if (tone && !tones.has(tone)) problems.push(`${where}: the line ${from} to ${to} uses the tone "${tone}", which is not declared`)
    const a = byId.get(from)
    const b = byId.get(to)
    if (!a) problems.push(`${where}: a line starts at "${from}", which is not a box`)
    if (!b) problems.push(`${where}: a line ends at "${to}", which is not a box`)
    const key = `${from}>${to}`
    if (seen.has(key)) problems.push(`${where}: the line ${from} to ${to} is listed twice`)
    seen.add(key)
    linked.add(from)
    linked.add(to)
    // Lines must run in reading order: to a later column, or down within one.
    if (a && b && !(b.col > a.col || (b.col === a.col && b.row > a.row))) {
      problems.push(`${where}: the line ${from} to ${to} runs backwards; flows read left to right`)
    }
  }
  for (const n of nodes) {
    if (!linked.has(n.id)) problems.push(`${where}: "${n.id}" is not connected to anything`)
  }
  // Every tone that travels a line needs the mark it travels as.
  const used = new Set([...nodes.flatMap((n) => (n.tone ? [n.tone] : [])), ...edges.flatMap(([, , tone]) => (tone ? [tone] : []))])
  for (const tone of used) {
    const mark = (flow.tones as Record<string, { mark?: string } | undefined>)[tone]?.mark
    if (tones.has(tone) && !MARKS.includes(mark ?? '')) {
      problems.push(`${where}: the tone "${tone}" has no mark; give it mark: 'bar' for words or 'dot' for anything else`)
    }
  }
  problems.push(...modeProblems(where, flow, byId), ...zoneProblems(where, flow, byId), ...phoneProblems(where, flow, byId))
  problems.push(...requestProblems(where, flow), ...loopProblems(where, flow, byId))
  return problems
}

// A loop goes back to an earlier box and is drawn above the top row, so both
// its boxes sit in that row, in a mode they share.
function loopProblems(where: string, flow: Story['flow'], byId: Map<string, FlowNode>): string[] {
  const problems: string[] = []
  for (const [from, to] of flow.loops ?? []) {
    const a = byId.get(from)
    const b = byId.get(to)
    if (!a) problems.push(`${where}: a loop starts at "${from}", which is not a box`)
    if (!b) problems.push(`${where}: a loop ends at "${to}", which is not a box`)
    if (!a || !b) continue
    if (b.col >= a.col) problems.push(`${where}: the loop ${from} to ${to} goes forwards; a loop goes back to an earlier column, a line goes forwards`)
    if (a.row !== 0 || b.row !== 0) problems.push(`${where}: the loop ${from} to ${to} is drawn above the diagram, so both boxes must be in row 0`)
    if (!together(a, b)) problems.push(`${where}: the loop ${from} to ${to} joins boxes that never share a mode`)
  }
  return problems
}

// Autoplay stops before the one step that waits for the reader, so each
// mode may have one at most.
function requestProblems(where: string, flow: Story['flow']): string[] {
  const modes = flow.modes ? Object.keys(flow.modes) : [null]
  const problems: string[] = []
  for (const m of modes) {
    const asking = flow.nodes.filter((n) => n.onRequest && (!m || !n.modes?.length || n.modes.includes(m)))
    if (asking.length > 1) {
      const name = m && flow.modes ? ` in the "${flow.modes[m].label}" mode` : ''
      problems.push(`${where}: ${asking.map((n) => `"${n.id}"`).join(' and ')} both wait for the reader${name}; only one step can`)
    }
  }
  return problems
}

// Phone positions name real boxes, inside the grid, and two boxes may only
// share a phone cell when they never show at the same time.
function phoneProblems(where: string, flow: Story['flow'], byId: Map<string, FlowNode>): string[] {
  const problems: string[] = []
  const cells = new Map<string, FlowNode[]>()
  for (const [id, cell] of Object.entries(flow.phone ?? {})) {
    const n = byId.get(id)
    if (!n) {
      problems.push(`${where}: the phone layout places "${id}", which is not a box`)
      continue
    }
    if (!cell || cell.col < 0 || cell.row < 0) {
      problems.push(`${where}: the phone layout places "${id}" outside the grid; use a column and row from 0`)
      continue
    }
    if (!Number.isInteger(cell.col * 2) || !Number.isInteger(cell.row)) {
      problems.push(`${where}: the phone layout places "${id}" at column ${cell.col}, row ${cell.row}; use whole numbers, or a half column to sit between two`)
      continue
    }
    const key = `${cell.col},${cell.row}`
    cells.set(key, [...(cells.get(key) ?? []), n])
  }
  for (const [key, list] of cells) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (together(list[i], list[j])) problems.push(`${where}: on phones "${list[i].id}" and "${list[j].id}" share the cell ${key}`)
      }
    }
  }
  return problems
}

// Whether two boxes can be on screen at once: they share a mode, or one is
// in every mode.
const together = (a: FlowNode, b: FlowNode) => !a.modes?.length || !b.modes?.length || a.modes.some((m) => b.modes!.includes(m))

// Each mode is a whole diagram of its own: every box in it has a line in it,
// and every line belongs to at least one mode.
function modeProblems(where: string, flow: Story['flow'], byId: Map<string, FlowNode>): string[] {
  if (!flow.modes) return []
  const problems: string[] = []
  const modes = Object.keys(flow.modes)
  if (modes.length < 2) problems.push(`${where}: one mode needs no tabs; drop modes or add another`)
  const inMode = (n: FlowNode | undefined, m: string) => !!n && (!n.modes?.length || n.modes.includes(m))
  for (const n of flow.nodes) {
    for (const m of n.modes ?? []) {
      if (!modes.includes(m)) problems.push(`${where}: "${n.id}" is in the mode "${m}", which is not declared`)
    }
    for (const text of [n.live, n.note, n.say]) {
      for (const m of typeof text === 'object' ? Object.keys(text) : []) {
        if (!inMode(n, m)) problems.push(`${where}: "${n.id}" has text for the mode "${m}", which it is not in`)
      }
    }
  }
  for (const m of modes) {
    const linked = new Set<string>()
    for (const [from, to] of flow.edges) {
      if (inMode(byId.get(from), m) && inMode(byId.get(to), m)) linked.add(from).add(to)
    }
    for (const n of flow.nodes) {
      if (inMode(n, m) && !linked.has(n.id)) {
        problems.push(`${where}: in the "${flow.modes[m].label}" mode, "${n.id}" is not connected to anything`)
      }
    }
  }
  for (const [from, to] of flow.edges) {
    if (!modes.some((m) => inMode(byId.get(from), m) && inMode(byId.get(to), m))) {
      problems.push(`${where}: the line ${from} to ${to} joins boxes that never share a mode`)
    }
  }
  return problems
}

// A zone is drawn around the cells its boxes span, so no other box may sit there.
function zoneProblems(where: string, flow: Story['flow'], byId: Map<string, FlowNode>): string[] {
  const problems: string[] = []
  for (const zone of flow.zones ?? []) {
    const members = zone.nodes.flatMap((id) => {
      const n = byId.get(id)
      if (!n) problems.push(`${where}: the zone "${zone.label}" names "${id}", which is not a box`)
      return n ? [n] : []
    })
    if (members.length === 0) continue
    const cols = members.map((n) => n.col)
    const rows = members.map((n) => n.row)
    for (const n of flow.nodes) {
      const inside = n.col >= Math.min(...cols) && n.col <= Math.max(...cols) && n.row >= Math.min(...rows) && n.row <= Math.max(...rows)
      if (inside && !zone.nodes.includes(n.id)) problems.push(`${where}: the zone "${zone.label}" covers "${n.id}"; name it or move it`)
    }
  }
  return problems
}

// Facts the facts grid already takes from the project (factsCells in derive.ts).
const DERIVED_FACTS = ['Event', 'Result']
// Facts Oriol asked not to show. Build time varies from one day to months of
// evenings, so it says nothing useful.
const HIDDEN_FACTS = ['built in', 'build time']

// A walkthrough stays short, and its numbers land on the screen.
function walkthroughProblems(where: string, walkthrough: Story['walkthrough']): string[] {
  if (!walkthrough) return []
  const { steps } = walkthrough
  const problems: string[] = []
  if (steps.length < 3 || steps.length > 5) problems.push(`${where}: the walkthrough has ${steps.length} steps; use three to five`)
  for (const s of steps) {
    if (!s.image.alt.trim()) problems.push(`${where}: ${s.image.src} has no description (alt)`)
    if ((s.points?.length ?? 0) > 3) problems.push(`${where}: "${s.title}" has ${s.points!.length} points; use three at most`)
    for (const p of s.points ?? []) {
      if (p.at?.some((n) => n < 0 || n > 100)) problems.push(`${where}: the point "${p.text}" sits off the screen; use percentages from 0 to 100`)
    }
  }
  return problems
}

export function storyProblems(where: string, story: Story): string[] {
  const problems = flowProblems(`${where} diagram`, story.flow)
  if (story.walkthrough || story.technical) {
    if (story.decisions) problems.push(`${where}: a story with a walkthrough or a technical paragraph has no decisions; remove them`)
    if (!story.technical) problems.push(`${where}: the walkthrough has no technical paragraph; add one for engineers`)
    problems.push(...walkthroughProblems(where, story.walkthrough))
  } else {
    const count = story.decisions?.length ?? 0
    if (count < 2 || count > 3) problems.push(`${where}: ${count} decisions; use two or three`)
  }
  if (story.team && story.team.length === 0) {
    problems.push(`${where}: the team is empty; list the teammates, or leave team out for a solo build`)
  }
  for (const f of story.facts) {
    if (DERIVED_FACTS.includes(f.label)) {
      problems.push(`${where}: the "${f.label}" fact comes from the project's event and prizes; remove it from facts`)
    }
    if (HIDDEN_FACTS.includes(f.label.trim().toLowerCase())) problems.push(`${where}: "${f.label}" is not shown on project pages; remove it from facts`)
  }
  return problems
}

const prizesOf = (p: Project) => (p.caseStudy.awards ?? []).flatMap((a) => a.prizes ?? [])

// 'Voice AI Hack · London': the facts grid prints it as 'Voice AI Hack,
// London' and /hackathons counts distinct events, so every build writes it
// the same way. The month and year come from the date, so the event leaves
// them out.
const EVENT = /^[^·]+ · [^·]+$/

// 'YYYY-MM-DD', 'YYYY-MM' or 'YYYY', naming a day and month that exist.
function isDate(value: string) {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value)
  if (!m) return false
  const [year, month, day] = [Number(m[1]), Number(m[2] ?? 1), Number(m[3] ?? 1)]
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
}

function dateProblems(p: Project): string[] {
  if (!isDate(p.date)) return [`"${p.slug}": date "${p.date}" should be YYYY-MM-DD, YYYY-MM or YYYY`]
  if (p.endDate === undefined) return []
  if (!/^\d{4}-\d{2}$/.test(p.endDate) || !isDate(p.endDate)) return [`"${p.slug}": endDate "${p.endDate}" should be YYYY-MM`]
  if (p.date.length < 7) return [`"${p.slug}": an endDate needs a date with a month, not "${p.date}"`]
  if (p.endDate <= p.date.slice(0, 7)) return [`"${p.slug}": endDate "${p.endDate}" should be a later month than date "${p.date}"`]
  return []
}

// `hackathons` is the derived list /hackathons shows (index.ts).
export function projectProblems(groups: Record<string, Project[]>, hackathons: Project[]): string[] {
  const problems: string[] = []
  const placed = new Map<string, string>()
  for (const [group, list] of Object.entries(groups)) {
    for (const p of list) {
      const other = placed.get(p.slug)
      if (other) problems.push(`"${p.slug}" is in both "${other}" and "${group}"; put it in one group`)
      placed.set(p.slug, group)
    }
  }
  const featured = groups.featured ?? []
  if (featured.length !== FEATURED_COUNT) {
    problems.push(`featured has ${featured.length} projects; /projects is laid out for ${FEATURED_COUNT}`)
  }
  for (const p of groups.hackathons ?? []) {
    if (p.category !== 'hackathon') {
      problems.push(`"${p.slug}" is in the hackathons group but its category is "${p.category}"`)
    }
  }
  for (const p of hackathons) {
    if (prizesOf(p).length === 0) {
      problems.push(`"${p.slug}" is listed on /hackathons, which only lists wins, but no award lists prizes`)
    }
  }
  for (const p of Object.values(groups).flat()) {
    if (prizesOf(p).length > 0 && p.category !== 'hackathon') {
      problems.push(`"${p.slug}" has prizes but its category is "${p.category}"; wins are hackathon builds`)
    } else if (prizesOf(p).length > 0 && !hackathons.some((h) => h.slug === p.slug)) {
      problems.push(`"${p.slug}" has prizes but is in "${placed.get(p.slug)}"; put wins in featured or hackathons so /hackathons counts them`)
    }
    if (p.category === 'hackathon' && !p.event) problems.push(`"${p.slug}" is a hackathon build with no event`)
    if (p.event && (!EVENT.test(p.event) || /\d{4}$/.test(p.event))) {
      problems.push(`"${p.slug}": event "${p.event}" should read "Name · Place"; the month and year come from date`)
    }
    problems.push(...dateProblems(p))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.lastModified) || Number.isNaN(Date.parse(p.lastModified))) {
      problems.push(`"${p.slug}": lastModified "${p.lastModified}" is not a YYYY-MM-DD date`)
    }
    const cs = p.caseStudy
    for (const image of [cs.thumbnail, cs.cardImage, ...(cs.screenshots ?? []), ...(cs.photos ?? [])]) {
      if (image && !image.alt.trim()) problems.push(`"${p.slug}": ${image.src} has no description (alt)`)
    }
    if (cs.videoUrl && !cs.videoPoster) {
      problems.push(`"${p.slug}": videoUrl has no videoPoster; add the clip's first frame so the page shows it until the clip loads`)
    }
    if (cs.cardVideoEnd && !cs.cardVideo) {
      problems.push(`"${p.slug}": cardVideoEnd is set without a cardVideo; it is the clip's last frame, so add the clip or remove it`)
    }
    const photos = cs.photos?.length ?? 0
    if (photos !== 0 && (photos < 2 || photos > 4)) {
      problems.push(`"${p.slug}": ${photos} photos; use two, three or four so the grid stays even`)
    }
    problems.push(...storyProblems(`"${p.slug}"`, cs.story))
  }
  return problems
}

export function validateProjects(groups: Record<string, Project[]>, hackathons: Project[]) {
  const problems = projectProblems(groups, hackathons)
  if (problems.length > 0) {
    throw new Error(`Project data has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`)
  }
}
