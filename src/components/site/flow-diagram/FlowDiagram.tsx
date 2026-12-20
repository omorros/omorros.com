'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from 'react'
import { cn } from '@/lib/utils'
import { forMode, inMode, lines as routeLines, phoneLayout, steps as stepsOf, type Box, type Line, type Step } from './geometry'
import { Player, type Stage, type View } from './player'
import type { Flow, FlowNode, Mark } from './types'

// A project's system diagram, drawn on the page in ink: solid boxes for what
// was built, dashed ones for outside services, right-angle lines between
// them. When it comes into view it plays once: a small red mark travels each
// line, the box it reaches turns red and shows what it puts out, and a
// sentence under the diagram says what is happening. It stops before a step
// that waits for the reader, or at the end, and rests there with the path
// traced. Boxes sit on a grid read left to right; phones turn it on its side
// and read it top to bottom. The states (red, traced, hidden) are styled in
// globals.css, in the diagram block.

// A hop lasts this long per pixel of line, within these bounds.
const SPEED = 0.32
const HOP_MIN = 600
const HOP_MAX = 1000
// Slow in, slow out.
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
// Space around the boxes inside a zone (less at the sides on a phone, where
// the zone already runs nearly edge to edge), and above them for its label.
const ZONE_PAD = 10
const ZONE_PAD_PHONE = 6
const ZONE_LABEL = 24
const SVG = 'http://www.w3.org/2000/svg'

// The site never prints a middle dot, so the separators the data keeps
// read as commas.
const plain = (s: string) => s.replaceAll(' · ', ', ')
// Live text that is a literal machine value ("distress: high") is set in mono.
const MACHINE = /^[a-z_]+: /
// A note is a fragment; in the narration it ends like a sentence.
const sentence = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`)

// The controls are plain words: muted, ink on hover, faint when they cannot act.
const control = 'text-muted enabled:hover:text-ink disabled:cursor-default disabled:opacity-35'

type Said = { sentence: string; detail?: string }
type Zone = Box & { label: string; on: boolean }
type Geometry = { w: number; h: number; vertical: boolean; lines: Line[]; zones: Zone[] }

// What the narration says when a step arrives: the box's own sentence when
// it has one (one sentence covers every box arriving with it), otherwise each
// box's label and note. Technical details follow, except one the sentence
// already says ("Claude Sonnet writes the summary." needs no "Claude Sonnet"
// under it).
function said(step: Step, byId: Map<string, FlowNode>, mode: string | null): Said {
  const nodes = step.arrive.flatMap((id) => byId.get(id) ?? [])
  const own = nodes.flatMap((n) => forMode(n.say, mode) ?? [])
  const text = own.length
    ? own.join(' ')
    : nodes
        .map((n) => {
          const note = forMode(n.note, mode)
          return note ? `${n.label}: ${sentence(plain(note))}` : sentence(n.label)
        })
        .join(' ')
  const spoken = text.toLowerCase()
  const details = nodes
    .flatMap((n) => (n.detail ? [plain(n.detail)] : []))
    .filter((d) => !spoken.includes(d.toLowerCase()))
  return { sentence: text, detail: details.length ? details.join('; ') : undefined }
}

// The step that waits for the reader, if the mode has one.
function gateOf(sequence: Step[], byId: Map<string, FlowNode>) {
  const index = sequence.findIndex((s) => s.arrive.some((id) => byId.get(id)?.onRequest))
  if (index === -1) return null
  const node = sequence[index].arrive.map((id) => byId.get(id)).find((n) => n?.onRequest)
  return { index, label: node?.onRequest ?? '' }
}

// Autoplay stops at the state just before the waiting step, or at the end.
const stopOf = (sequence: Step[], byId: Map<string, FlowNode>) => gateOf(sequence, byId)?.index ?? sequence.length

function Sample({ dashed = false }: { dashed?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn('mx-[2px] inline-block h-[12px] w-[22px] rounded-[2px] border border-ink align-[-1px]', dashed && 'border-dashed')}
    />
  )
}

// The drawing side of playback: marks travel along the measured lines, each
// drawing a red stroke behind it. It works on the DOM straight away, so a hop
// never waits for React to render.
type Parts = {
  marks: RefObject<SVGGElement | null>
  paths: RefObject<Map<string, { base: SVGPathElement | null; prog: SVGPathElement | null }>>
  reduced: RefObject<boolean>
  vertical: RefObject<boolean>
  markOf: RefObject<Map<string, Mark>>
  show: (view: View) => void
}

function makeStage({ marks: marksRef, paths, reduced, vertical, markOf: markRef, show }: Parts): Stage {
  return {
    reduced: () => reduced.current,
    show,
    clear: () => {
      marksRef.current?.replaceChildren()
      paths.current.forEach(({ prog }) => prog?.style.removeProperty('stroke-dashoffset'))
    },
    travel: (pairs, current) =>
      new Promise((resolve) => {
        const group = marksRef.current
        const runs = pairs.flatMap(([from, to]) => {
          const key = `${from}>${to}`
          const { base, prog } = paths.current.get(key) ?? {}
          if (!group || !base || !prog) return []
          const bar = markRef.current.get(key) === 'bar'
          const mark = document.createElementNS(SVG, bar ? 'rect' : 'circle')
          mark.setAttribute('class', 'flow-mark')
          mark.setAttribute('data-mark', key)
          if (bar) {
            mark.setAttribute('x', '-5')
            mark.setAttribute('y', '-2')
            mark.setAttribute('width', '10')
            mark.setAttribute('height', '4')
            mark.setAttribute('rx', '1')
          } else {
            mark.setAttribute('r', vertical.current ? '3.5' : '4')
          }
          mark.setAttribute('visibility', 'hidden')
          group.appendChild(mark)
          const length = base.getTotalLength()
          return [{ base, prog, mark, bar, ms: Math.min(HOP_MAX, Math.max(HOP_MIN, length / SPEED)) }]
        })
        if (runs.length === 0) return resolve(true)
        const longest = Math.max(...runs.map((r) => r.ms))
        let t0 = 0
        const frame = (now: number) => {
          if (!current()) return resolve(false)
          if (!t0) t0 = now
          for (const r of runs) {
            const t = ease(Math.min(1, (now - t0) / r.ms))
            // Read the length every frame: a resize mid-hop reroutes the line.
            const length = r.base.getTotalLength()
            const p = r.base.getPointAtLength(length * t)
            r.prog.style.strokeDashoffset = String(1 - t)
            if (r.bar) {
              // The bar lies along the line, so it reads as travelling it.
              const q = r.base.getPointAtLength(Math.min(length, length * t + 1))
              const back = r.base.getPointAtLength(Math.max(0, length * t - 1))
              const angle = (Math.atan2(q.y - back.y, q.x - back.x) * 180) / Math.PI
              r.mark.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${angle.toFixed(1)})`)
            } else {
              r.mark.setAttribute('cx', p.x.toFixed(2))
              r.mark.setAttribute('cy', p.y.toFixed(2))
            }
            r.mark.removeAttribute('visibility')
          }
          if (now - t0 < longest) requestAnimationFrame(frame)
          else resolve(true)
        }
        requestAnimationFrame(frame)
      }),
  }
}

export function FlowDiagram({ flow, team = true }: { flow: Flow; team?: boolean }) {
  const { nodes, edges, tones } = flow
  const modes = useMemo(() => Object.entries(flow.modes ?? {}), [flow.modes])
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const [mode, setMode] = useState<string | null>(modes[0]?.[0] ?? null)
  const [view, setView] = useState<View>({ k: 0, hop: null, playing: false, armed: true })
  const [geom, setGeom] = useState<Geometry>({ w: 0, h: 0, vertical: false, lines: [], zones: [] })

  const sequence = useMemo(() => stepsOf(nodes, edges, mode), [nodes, edges, mode])
  const gate = useMemo(() => gateOf(sequence, byId), [sequence, byId])
  const stop = gate?.index ?? sequence.length
  const active = useMemo(() => new Set(nodes.filter((n) => inMode(n, mode)).map((n) => n.id)), [nodes, mode])
  const activeEdges = useMemo(
    () => edges.filter(([from, to]) => active.has(from) && active.has(to)).map(([from, to]): [string, string] => [from, to]),
    [edges, active],
  )
  const phone = useMemo(() => phoneLayout(flow), [flow])
  // The key explains dashed boxes, so a diagram with none leaves it out.
  const hasService = nodes.some((n) => n.service)
  const cols = Math.max(...nodes.map((n) => n.col)) + 1

  // Each line's mark: the line's own tone, or its source box's.
  const markOf = useMemo(() => {
    const marks = new Map<string, Mark>()
    for (const [from, to, tone] of edges) {
      const t = tone ?? byId.get(from)?.tone
      marks.set(`${from}>${to}`, (t && tones[t]?.mark) || 'dot')
    }
    return marks
  }, [edges, byId, tones])

  const gridRef = useRef<HTMLDivElement>(null)
  const marksRef = useRef<SVGGElement>(null)
  const paths = useRef(new Map<string, { base: SVGPathElement | null; prog: SVGPathElement | null }>())
  const reduced = useRef(false)
  const vertical = useRef(false)
  const markRef = useRef(markOf)
  useEffect(() => {
    markRef.current = markOf
  }, [markOf])

  // The player is made once, in the browser. A mode switch loads the new
  // steps into it rather than making another.
  const player = useRef<Player | null>(null)
  useEffect(() => {
    const p = new Player(
      makeStage({ marks: marksRef, paths, reduced, vertical, markOf: markRef, show: setView }),
      sequence,
      stop,
    )
    player.current = p
    return () => p.dispose()
    // Made once on mount; later changes reach it through pick().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reduced motion is only known in the browser. With it, autoplay never
  // comes and every step swaps at once.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      reduced.current = query.matches
      if (query.matches) player.current?.disarm()
    }
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // Plays once when 60% of the drawing is on screen, or most of the screen
  // when the drawing is taller than that allows.
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const need = Math.min(0.6, (window.innerHeight * 0.85) / Math.max(1, grid.offsetHeight))
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.intersectionRatio >= need - 0.001)) player.current?.autoplay()
      },
      { threshold: [0, need, 1] },
    )
    io.observe(grid)
    return () => io.disconnect()
  }, [])

  // Measure the boxes, then route the lines between them and draw the zones
  // around them. Layout positions, not screen positions, so nothing on the
  // page can bend a line. Every box is watched too: one growing taller moves
  // its lines without changing the size of the whole drawing.
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const measure = () => {
      const isVertical = !window.matchMedia('(min-width: 768px)').matches
      vertical.current = isVertical
      const boxes = new Map<string, Box>()
      grid.querySelectorAll<HTMLElement>('[data-node]').forEach((el) => {
        boxes.set(el.dataset.node!, { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight })
      })
      const style = getComputedStyle(grid)
      const gap = { x: parseFloat(style.columnGap) || 0, y: parseFloat(style.rowGap) || 0 }
      const zones = (flow.zones ?? []).flatMap((z) => {
        const rs = z.nodes.flatMap((id) => boxes.get(id) ?? [])
        if (rs.length === 0) return []
        const side = isVertical ? ZONE_PAD_PHONE : ZONE_PAD
        const left = Math.min(...rs.map((r) => r.left)) - side
        const top = Math.min(...rs.map((r) => r.top)) - ZONE_PAD - ZONE_LABEL
        const right = Math.max(...rs.map((r) => r.left + r.width)) + side
        const bottom = Math.max(...rs.map((r) => r.top + r.height)) + ZONE_PAD
        return [{ label: z.label, on: z.nodes.some((id) => active.has(id)), left, top, width: right - left, height: bottom - top }]
      })
      setGeom({
        w: grid.offsetWidth,
        h: grid.offsetHeight,
        vertical: isVertical,
        lines: routeLines(activeEdges, boxes, isVertical, gap, isVertical ? 5 : 6),
        zones,
      })
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(grid)
    grid.querySelectorAll('[data-node]').forEach((el) => resize.observe(el))
    return () => resize.disconnect()
  }, [flow.zones, active, activeEdges])

  const pick = (id: string) => {
    if (id === mode) return
    const next = stepsOf(nodes, edges, id)
    setMode(id)
    player.current?.load(next, stopOf(next, byId))
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'ArrowRight') player.current?.next(false)
    else if (e.key === 'ArrowLeft') player.current?.back()
    else if (e.key === ' ') player.current?.play()
    else return
    e.preventDefault()
  }

  // What the boxes and lines show, and what the narration reads.
  const { k, hop } = view
  const at = hop ?? k
  const arrived = new Set(sequence.slice(0, k).flatMap((s) => s.arrive))
  const lit = new Set(k > 0 ? sequence[k - 1].arrive : [])
  const traced = new Set(sequence.slice(0, k).flatMap((s) => s.travel.map(([a, b]) => `${a}>${b}`)))
  const modeNote = modes.find(([id]) => id === mode)?.[1].note
  const intro: Said = { sentence: [modeNote, flow.caption].filter(Boolean).join(' ') }
  const narration = [intro, ...sequence.map((s) => said(s, byId, mode))]
  const now = narration[Math.min(at, narration.length - 1)]
  const asking = gate && k === stop && hop === null

  return (
    <div>
      {modes.length > 1 && (
        <div role="group" aria-label="Mode" className="mt-4 flex flex-wrap gap-x-[22px] gap-y-1 text-caption">
          {modes.map(([id, m]) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === mode}
              onClick={() => pick(id)}
              className="text-muted decoration-1 underline-offset-[.3em] hover:text-ink aria-pressed:text-ink aria-pressed:underline"
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      <div
        className="flow-figure mt-8 sm:mt-10"
        tabIndex={0}
        role="group"
        aria-label="Diagram. Arrow keys step through it, space pauses."
        onKeyDown={onKey}
      >
        <div
          ref={gridRef}
          data-flow
          data-step={k}
          aria-hidden="true"
          className={cn('relative grid', flow.zones?.length && 'pt-[34px]')}
          style={{ '--cols': cols, '--tracks': phone.tracks } as CSSProperties}
        >
          {geom.zones.map((z) => (
            <div
              key={z.label}
              data-zone={z.label}
              data-off={z.on ? undefined : ''}
              className="pointer-events-none absolute rounded-[3px] bg-well px-[10px] pt-[3px] text-[16px] leading-[1.3] text-muted"
              style={{ left: z.left, top: z.top, width: z.width, height: z.height }}
            >
              {z.label}
            </div>
          ))}

          <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={geom.w} height={geom.h}>
            {geom.lines.map((l) => (
              <g key={l.key} data-edge={l.key} data-seen={traced.has(l.key) ? '' : undefined} className="flow-edge">
                <path
                  className="flow-base"
                  d={l.d}
                  ref={(el) => {
                    const entry = paths.current.get(l.key) ?? { base: null, prog: null }
                    entry.base = el
                    paths.current.set(l.key, entry)
                  }}
                />
                <path
                  className="flow-prog"
                  d={l.d}
                  pathLength={1}
                  strokeDasharray="1 2"
                  strokeDashoffset={1}
                  ref={(el) => {
                    const entry = paths.current.get(l.key) ?? { base: null, prog: null }
                    entry.prog = el
                    paths.current.set(l.key, entry)
                  }}
                />
                <path className="flow-head" d={l.head} />
              </g>
            ))}
            <g ref={marksRef} />
          </svg>

          {nodes.map((n) => {
            const spot = phone.spots.get(n.id)
            const live = forMode(n.live, mode)
            const note = forMode(n.note, mode)
            const inner = n.steps ?? []
            return (
              <div
                key={n.id}
                data-node={n.id}
                data-service={n.service ? '' : undefined}
                data-focal={n.focal ? '' : undefined}
                data-on={lit.has(n.id) ? '' : undefined}
                data-seen={arrived.has(n.id) ? '' : undefined}
                data-off={active.has(n.id) ? undefined : ''}
                className="flow-box relative flex min-h-[48px] flex-col justify-center self-center rounded-[3px] border border-ink bg-bg px-[10px] py-[7px] [grid-column:var(--ps)/var(--pe)] [grid-row:var(--pr)] md:[grid-column:var(--c)] md:[grid-row:var(--r)] lg:min-h-[52px] lg:px-3 lg:py-2"
                style={
                  {
                    '--c': n.col + 1,
                    '--r': n.row + 1,
                    '--ps': spot?.start,
                    '--pe': spot?.end,
                    '--pr': spot?.row,
                  } as CSSProperties
                }
              >
                <span className="text-[16px] font-medium leading-[1.3] lg:text-[18px]">{plain(n.label)}</span>
                {note && <span className="mt-[2px] text-[15px] leading-[1.35] text-muted lg:text-[16px]">{plain(note)}</span>}
                {(inner.length > 0 || live) && (
                  <span className="mt-[3px] flex flex-col text-[15px] leading-[1.35] lg:text-[16px]">
                    {inner.map((s, i) => (
                      <span key={s} data-reveal style={{ '--i': i } as CSSProperties}>
                        {plain(s)}
                      </span>
                    ))}
                    {live && (
                      <span
                        data-reveal
                        style={{ '--i': inner.length } as CSSProperties}
                        className={cn(MACHINE.test(live) && 'font-mono text-[13px] lg:text-[14px]')}
                      >
                        {plain(live)}
                      </span>
                    )}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Every sentence sits in the same cell, unseen, so the space under
          the diagram is as tall as the longest and nothing below it moves. */}
      <div className="mt-7 grid">
        <p aria-live="polite" className="[grid-area:1/1]">
          {now.sentence}
          {now.detail && <span className="mt-1 block font-mono text-[14px] text-muted sm:text-[15px]">{now.detail}</span>}
        </p>
        {narration.map((s, i) => (
          <p key={i} aria-hidden="true" className="invisible [grid-area:1/1]">
            {s.sentence}
            {s.detail && <span className="mt-1 block font-mono text-[14px] sm:text-[15px]">{s.detail}</span>}
          </p>
        ))}
      </div>
      <ol className="sr-only">
        {narration.slice(1).map((s, i) => (
          <li key={i}>{s.detail ? `${s.sentence} ${s.detail}` : s.sentence}</li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap gap-x-[22px] gap-y-1.5 text-caption">
        <button type="button" onClick={() => player.current?.play()} className={control}>
          {view.playing || view.armed ? 'Pause' : 'Play'}
        </button>
        <button type="button" onClick={() => player.current?.back()} disabled={at === 0} className={control}>
          Back
        </button>
        <button type="button" onClick={() => player.current?.next(true)} disabled={at >= sequence.length} className={control}>
          Next
        </button>
        <button type="button" onClick={() => player.current?.replay()} className={control}>
          Replay
        </button>
        {gate && (
          <button
            type="button"
            onClick={() => player.current?.ask()}
            className={cn('text-ink underline decoration-red decoration-1 underline-offset-[.2em]', !asking && 'invisible')}
          >
            {gate.label}
          </button>
        )}
      </div>

      {hasService && (
        <p className="mt-[18px] text-caption text-muted">
          Solid boxes <Sample /> are what {team ? 'we' : 'I'} built, dashed ones <Sample dashed /> are outside services.
        </p>
      )}
    </div>
  )
}
