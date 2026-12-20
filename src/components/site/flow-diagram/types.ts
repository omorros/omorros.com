// Types for a flow diagram. Each project's diagram declares its own tones
// (what travels along the lines, drawn as a short bar for words and a dot for
// everything else), boxes and lines, and optionally the modes a visitor can
// switch between, shaded zones and its own phone layout.

// The mark that travels a line: a short bar when the line carries words, a
// dot for everything else.
export type Mark = 'bar' | 'dot'

// Text that can differ by mode: one string for every mode, or one per mode.
// A mode left out of the record shows nothing.
export type ByMode<M extends string> = string | Partial<Record<M, string>>

export interface FlowNode<N extends string = string, T extends string = string, M extends string = string> {
  id: N
  label: string
  // What the box does, in one line. It shows in the box under the label, and
  // the narration reads it when the box has no sentence of its own (say).
  note: ByMode<NoInfer<M>>
  // Small technical detail: formats, models, limits. The narration prints it
  // in monospace after the sentence.
  detail?: string
  // Steps inside the box that appear in turn once the moment reaches it.
  steps?: string[]
  // What the box shows when the moment reaches it. A box shared by several
  // modes can show something different in each, and nothing in a mode it
  // leaves out.
  live?: ByMode<NoInfer<M>>
  // The whole narration sentence for the step this box arrives in. When
  // several boxes arrive together, one sentence on one of them covers all.
  say?: ByMode<NoInfer<M>>
  // What travels out of the box. Without one its lines carry a dot.
  tone?: NoInfer<T>
  // Position on a left to right grid (up to 5 columns and 3 rows). Phones
  // turn it on its side, so columns become rows.
  col: number
  row: number
  // A third-party service rather than something the project built: drawn
  // with a dashed outline.
  service?: boolean
  // The box the story turns on: drawn with a slightly heavier edge.
  focal?: boolean
  // The step this box arrives in waits for the reader. Autoplay stops before
  // it, and this text becomes the control that plays it.
  onRequest?: string
  // The modes this box belongs to. A box that lists none is in all of them.
  modes?: readonly NoInfer<M>[]
}

// A word above the diagram. Picking it hides the boxes the mode does not use
// and replays the path.
export interface FlowMode {
  label: string
  // What the mode is for: the narration before the diagram plays.
  note?: string
}

// A shaded, labelled area behind some boxes, such as what runs on one machine.
export interface FlowZone<N extends string = string> {
  label: string
  nodes: readonly NoInfer<N>[]
}

// From, to, and optionally what travels along it (defaults to the source
// box's tone).
export type FlowEdge<N extends string = string, T extends string = string> =
  | readonly [NoInfer<N>, NoInfer<N>]
  | readonly [NoInfer<N>, NoInfer<N>, NoInfer<T>]

// A cell on the phone grid, which reads top to bottom. A col halfway between
// two whole ones (0.5) centres the box under the gap between them, one lane
// wide, so lines from the boxes above it either side can pass it.
export interface PhoneCell {
  col: number
  row: number
}

export interface Flow<N extends string = string, T extends string = string, M extends string = string> {
  // The mark each tone travels as.
  tones: Record<T, { mark: Mark }>
  // The modes, in the order their words show. Without them there are none.
  modes?: Record<M, FlowMode>
  nodes: readonly FlowNode<N, T, M>[]
  edges: readonly FlowEdge<N, T>[]
  // Lines back to an earlier box, such as links going back on a queue. They
  // are drawn, and turn ink once the box they leave has been reached, but
  // nothing travels them and they play no part in the order of the steps.
  // They run above the diagram, so both boxes sit in the top row.
  loops?: readonly (readonly [NoInfer<N>, NoInfer<N>])[]
  zones?: readonly FlowZone<N>[]
  // Phone positions for boxes whose derived place reads badly. Without one,
  // a box's column becomes its row on the phone and its row its place in it.
  phone?: Partial<Record<NoInfer<N>, PhoneCell>>
  // A sentence about the diagram as a whole, read before it plays. The key
  // to solid and dashed boxes is printed by the diagram itself, so it never
  // goes here.
  caption?: string
}

// Checks a diagram where it is written: a line or tone pointing at a box or
// tone that does not exist is a type error on that line.
export function defineFlow<const N extends string, const T extends string, const M extends string = never>(
  flow: Flow<N, T, M>,
): Flow {
  return flow as unknown as Flow
}
