import type { Step } from './geometry'

// Plays a diagram's steps: the state machine behind the controls, ported from
// the approved mock. State 0 is before anything has happened; state k means
// the first k steps have arrived. The drawing itself lives in the component,
// which hands the player a Stage to move marks and report what to show.
//
// Every jump (a new step, Back, Replay, a mode switch) bumps a token. A hop
// in flight checks the token on every frame and stops the moment it changes,
// and whoever bumped it clears the marks and red strokes before drawing the
// new state, so one line never carries two marks and no stroke is left half
// drawn. A separate run counter stops an older play loop from waking up
// after a newer one has started.
//
// Playing waits while the figure is scrolled away and carries on when it is
// back, so nobody misses the steps; a hop already on its way lands first.
// It still counts as playing, so the reader's Pause wins as before.

export type View = {
  // The state the boxes and lines show.
  k: number
  // The state a hop is travelling to, if one is in flight. The narration
  // already reads it.
  hop: number | null
  playing: boolean
  // Autoplay is still to come: it has not played yet, and the reader has
  // not paused it or taken over.
  armed: boolean
}

export interface Stage {
  // Moves a mark along each line at once. Resolves true when every mark has
  // arrived, or false as soon as current() turns false.
  travel(pairs: [string, string][], current: () => boolean): Promise<boolean>
  // Takes away every mark and red stroke.
  clear(): void
  reduced(): boolean
  show(view: View): void
}

// How long each step holds, long enough to read its sentence.
export const DWELL = 1700
// How often a waiting play loop looks again to see if the figure is back.
const LOOK = 150

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export class Player {
  private token = 0
  private runs = 0
  private k = 0
  private hop: number | null = null
  private playing = false
  private armed = true
  private played = false
  private away = false

  constructor(
    private stage: Stage,
    private sequence: Step[],
    // The state autoplay stops at: just before the step that waits for the
    // reader, or the last state.
    private stop: number,
    private dwell = DWELL,
    // How long a looping diagram rests, finished, before it starts again.
    // null plays once.
    private rest: number | null = null,
  ) {}

  private get last() {
    return this.sequence.length
  }

  private sync() {
    this.stage.show({ k: this.k, hop: this.hop, playing: this.playing, armed: this.armed })
  }

  private apply(k: number) {
    this.k = k
    this.hop = null
    this.stage.clear()
    this.sync()
  }

  // Goes to state `to`, travelling its lines first when asked to and motion
  // is allowed. Resolves to the step's token, or false if something else
  // took over on the way.
  private async step(to: number, animate: boolean): Promise<number | false> {
    const token = ++this.token
    const travel = this.sequence[to - 1]?.travel ?? []
    if (animate && !this.stage.reduced() && travel.length > 0) {
      this.apply(to - 1)
      this.hop = to
      this.sync()
      if (!(await this.stage.travel(travel, () => token === this.token))) return false
    }
    if (token !== this.token) return false
    this.apply(to)
    return token
  }

  // Plays from a state up to the stop. From the stop or past it, it starts
  // again from the top, as the mock does.
  private async run(from: number) {
    const run = ++this.runs
    this.playing = true
    this.armed = false
    this.played = true
    let k = from >= this.stop ? 0 : from
    if (k === 0) this.apply(0)
    else this.sync()
    while (k < this.stop && this.playing && run === this.runs) {
      while (this.away && this.playing && run === this.runs) await sleep(LOOK)
      if (!this.playing || run !== this.runs) break
      const token = await this.step(k + 1, true)
      if (!token || run !== this.runs) return
      k++
      if (!this.playing) break
      if (k >= this.stop) {
        if (this.rest === null) break
        await sleep(this.rest)
        if (!this.playing || token !== this.token || run !== this.runs) break
        k = 0
        this.apply(0)
      }
      await sleep(this.dwell)
      if (token !== this.token || run !== this.runs) return
    }
    if (run !== this.runs) return
    this.playing = false
    this.sync()
  }

  // Pause lets a hop in flight finish, so its line ends traced, not half red.
  play() {
    if (this.playing || this.armed) {
      this.playing = false
      this.armed = false
      this.sync()
      return
    }
    if (this.stage.reduced()) {
      this.next(false)
      return
    }
    void this.run(this.k)
  }

  // From a hop in flight, Next lands it at once and moves on from there.
  next(animate: boolean) {
    this.playing = false
    this.armed = false
    const from = this.hop ?? this.k
    if (from < this.last) void this.step(from + 1, animate)
    else this.sync()
  }

  // From a hop in flight, Back returns to where it left, which is the state
  // the boxes still show.
  back() {
    const to = this.hop === null ? this.k - 1 : this.k
    this.playing = false
    this.armed = false
    this.token++
    this.runs++
    this.apply(Math.max(0, to))
  }

  replay() {
    this.playing = false
    this.token++
    this.runs++
    this.apply(0)
    if (!this.stage.reduced()) void this.run(0)
    else {
      this.armed = false
      this.sync()
    }
  }

  // The reader asks for the step that waits for them.
  ask() {
    this.playing = false
    this.armed = false
    void this.step((this.hop ?? this.k) + 1, true)
  }

  // A new mode: start again from nothing, and play it through if the
  // diagram has already played once.
  load(sequence: Step[], stop: number) {
    this.token++
    this.runs++
    this.playing = false
    this.sequence = sequence
    this.stop = stop
    this.apply(0)
    if (this.stage.reduced()) this.finish()
    else if (this.played) void this.run(0)
  }

  // The figure has come into view.
  autoplay() {
    if (this.armed && !this.stage.reduced()) void this.run(0)
  }

  // Whether enough of the figure is on screen to watch it play.
  seen(on: boolean) {
    this.away = !on
  }

  // Reduced motion means autoplay never comes, and a loop stops.
  disarm() {
    if (!this.armed && this.rest === null) return
    this.armed = false
    this.sync()
    this.finish()
  }

  // A looping diagram has no controls to step through it, so without motion
  // it simply shows the finished drawing.
  private finish() {
    if (this.rest === null) return
    this.token++
    this.runs++
    this.playing = false
    this.apply(this.stop)
  }

  dispose() {
    this.token++
    this.runs++
    this.playing = false
  }
}
