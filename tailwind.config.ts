import type { Config } from 'tailwindcss'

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
      xs: '375px',
      smm: '425px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    // legacy: removed in Task 8. The old type scale, kept so the pages not yet
    // rebuilt still compile. The letter spacing that was tuned for Inter is gone.
    fontSize: {
      xxs: '0.625rem',
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '2-5xl': '1.6875rem',
      '3xl': '1.875rem',
      '4xl': '2.25rem',
      '5xl': '3rem',
      '6xl': '4rem',
      '7xl': '5rem',
      '8xl': '6rem',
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

        // legacy: removed in Task 8. The old grey scale and surface names,
        // pointed at the new tokens so unrebuilt pages follow dark mode:
        // light greys are fills, mid greys are lines, dark greys are text.
        'black-85': 'rgba(0,0,0,0.85)',
        gray: {
          50: token('well'),
          100: token('well'),
          200: token('under'),
          300: token('under'),
          400: token('line'),
          500: token('line'),
          600: token('muted'),
          700: token('muted'),
          800: token('ink'),
          900: token('ink'),
        },
        surface: token('bg'),
        background: {
          DEFAULT: token('bg'),
          soft: token('well'),
        },
        foreground: {
          DEFAULT: token('ink'),
          muted: token('muted'),
          faint: token('muted'),
        },
        border: {
          DEFAULT: token('under'),
          soft: token('well'),
        },
        accent: {
          DEFAULT: token('ink'),
        },
      },
      // The four sizes switch at 640px through variables in globals.css.
      // Titles set tighter than running text so two-line titles hold together.
      fontSize: {
        body: ['var(--fs-body)', { lineHeight: '1.45' }],
        caption: ['var(--fs-caption)', { lineHeight: '1.45' }],
        section: ['var(--fs-section)', { lineHeight: '1.25' }],
        display: ['var(--fs-display)', { lineHeight: '1.2' }],
      },
      fontFamily: {
        serif: ['var(--font-garamond)', 'Georgia', 'serif'],
        // legacy: removed in Task 8. Unrebuilt pages ask for font-sans, so it
        // points at Garamond too and the whole site switches at once.
        sans: ['var(--font-garamond)', 'Georgia', 'serif'],
        mono: ['ui-monospace', "'SF Mono'", 'Menlo', 'Consolas', 'monospace'],
      },
      // legacy: removed in Task 8. Garamond is loaded at 400 and 500 only, so
      // heavier weights on unrebuilt pages fall back to 500 instead of a faked bold.
      fontWeight: {
        semibold: '500',
        bold: '500',
        extrabold: '500',
        black: '500',
      },
      // The side margin of the running head and footer (globals.css).
      spacing: {
        side: 'var(--side)',
      },
      lineHeight: {
        tighter: '1.15',
      },
      maxWidth: {
        measure: '34em',
      },
      borderWidth: {
        3: '3px',
      },
      // legacy: removed in Task 8. The prize ticker on the old Projects page:
      // the list is rendered twice, so -50% loops seamlessly.
      keyframes: {
        ticker: { to: { transform: 'translateX(-50%)' } },
      },
      animation: {
        ticker: 'ticker 38s linear infinite',
      },
    },
  },
  plugins: [],
}
export default config
