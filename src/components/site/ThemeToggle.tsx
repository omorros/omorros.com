'use client'

import { THEME_KEY } from '@/lib/theme'

const FADE_MS = 150

// A small line drawing of the mode the page is in: a sun by day, a moon by
// night. Strokes take the text colour, so the drawing is ink in both modes.
const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  const r = (n: number) => Math.round(n * 100) / 100
  return { x1: r(12 + Math.cos(a) * 7), y1: r(12 + Math.sin(a) * 7), x2: r(12 + Math.cos(a) * 9.5), y2: r(12 + Math.sin(a) * 9.5) }
})

function Sun() {
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
      <circle cx="12" cy="12" r="4" {...STROKE} />
      {RAYS.map((ray, i) => (
        <line key={i} {...ray} {...STROKE} />
      ))}
    </svg>
  )
}

function Moon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
      <path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z" {...STROKE} />
    </svg>
  )
}

// The footer's mode switch. Both drawings are in the page, and globals.css
// shows the right one from the class on <html>, so it is correct on the first
// paint and the server and client render the same thing. Each carries the
// words for what a press does, for screen readers.
export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement
    const dark = !root.classList.contains('dark')
    root.classList.add('theme-fade')
    root.classList.toggle('dark', dark)
    window.setTimeout(() => root.classList.remove('theme-fade'), FADE_MS)
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="-m-1.5 cursor-pointer self-center p-1.5 transition-transform duration-100 ease-in-out hover:rotate-[5deg] hover:scale-[1.15] hover:text-ink motion-reduce:transition-none motion-reduce:hover:transform-none"
    >
      <span className="theme-to-dark block">
        <Sun />
        <span className="sr-only">Dark mode</span>
      </span>
      <span className="theme-to-light block">
        <Moon />
        <span className="sr-only">Light mode</span>
      </span>
    </button>
  )
}
