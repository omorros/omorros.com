'use client'

import { THEME_KEY } from '@/lib/theme'

const FADE_MS = 150

// The footer word that switches between light and dark. It names the mode it
// switches to. Both words are rendered and globals.css shows the right one
// from the class on <html>, so the label is correct before any script runs
// and the server and client render the same thing.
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
      className="cursor-pointer decoration-ink decoration-1 underline-offset-[.2em] hover:underline"
    >
      <span className="theme-to-dark">Dark</span>
      <span className="theme-to-light">Light</span>
    </button>
  )
}
