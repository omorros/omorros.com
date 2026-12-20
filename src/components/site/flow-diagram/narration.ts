import { forMode, steps, type Step } from './geometry'
import type { Flow, FlowNode } from './types'

// The words under a diagram: what it says before it plays, and what it says
// as each step arrives. Kept apart from the component and free of the DOM, so
// the plain text version of the site (src/data/llms-full.ts) tells each
// diagram in the same sentences the page does.

// The site never prints a middle dot, so the separators the data keeps
// read as commas.
export const plain = (s: string) => s.replaceAll(' · ', ', ')

// A note is a fragment; in the narration it ends like a sentence.
const sentence = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`)

export type Said = { sentence: string; detail?: string }

// What the narration says before the diagram plays: the mode's note, then
// the diagram's caption, either of which may be missing.
export function intro(flow: Flow, mode: string | null): Said {
  const modeNote = mode ? flow.modes?.[mode]?.note : undefined
  return { sentence: [modeNote, flow.caption].filter(Boolean).join(' ') }
}

// What the narration says when a step arrives: the box's own sentence when
// it has one (one sentence covers every box arriving with it), otherwise each
// box's label and note. Technical details follow, except one the sentence
// already says ("Claude Sonnet writes the summary." needs no "Claude Sonnet"
// under it).
export function said(step: Step, byId: Map<string, FlowNode>, mode: string | null): Said {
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

// The whole narration of one mode, start to finish, as the page reads it:
// the intro, then one line per step. A diagram without modes has one, null.
export function narrate(flow: Flow, mode: string | null): Said[] {
  const byId = new Map(flow.nodes.map((n) => [n.id, n]))
  return [intro(flow, mode), ...steps(flow.nodes, flow.edges, mode).map((s) => said(s, byId, mode))]
}

// What the page shows before the diagram plays, which is never a blank line:
// the intro, or the first step's sentence when the diagram has neither a
// mode note nor a caption. The plain text version keeps the bare intro, as
// it lists the first step anyway.
export function opening(narration: readonly Said[]): Said {
  const [first, next] = narration
  return first?.sentence || !next ? first ?? { sentence: '' } : next
}
