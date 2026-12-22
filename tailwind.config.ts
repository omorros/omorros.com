import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'

// Every colour is an RGB triplet in a CSS variable (globals.css), so dark
// mode swaps them in one place and the alpha modifiers (bg-ink/10) still work.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  // Hover styles only apply where there is a real pointer, so a tap on a
  // phone never leaves a link stuck in its hover state.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    // The site has four type sizes and no others, so these replace Tailwind's
    // scale instead of extending it. They switch at 640px through variables
    // in globals.css. Titles set tighter than running text so two-line titles
    // hold together.
    fontSize: {
      body: ['var(--fs-body)', { lineHeight: '1.45' }],
      caption: ['var(--fs-caption)', { lineHeight: '1.45' }],
      section: ['var(--fs-section)', { lineHeight: '1.25' }],
      display: ['var(--fs-display)', { lineHeight: '1.2' }],
    },
    extend: {
      colors: {
        bg: token('bg'),
        ink: token('ink'),
        muted: token('muted'),
        under: token('under'),
        line: token('line'),
        well: token('well'),
        red: token('red'),
      },
      fontFamily: {
        serif: ['var(--font-garamond)', 'Georgia', 'serif'],
        mono: ['ui-monospace', "'SF Mono'", 'Menlo', 'Consolas', 'monospace'],
      },
      // The side margin of the running head and footer (globals.css).
      spacing: {
        side: 'var(--side)',
      },
    },
  },
  plugins: [
    // short: a phone held on its side, too short for Home's column, footer
    // and band one above the other, so Home opens like a book's spread
    // instead. A variant, not a screen, so the max-sm: helpers keep working.
    plugin(({ addVariant }) => addVariant('short', '@media (orientation: landscape) and (max-height: 480px)')),
  ],
}
export default config
