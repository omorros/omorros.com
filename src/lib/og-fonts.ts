import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// next/og draws text in Geist unless it is given a font, and it cannot read
// the woff2 files next/font serves the pages. So the share cards load EB
// Garamond TTFs from src/assets, in the two weights the site uses. Both are
// Google's static TTFs, and the 500 used for titles has been through
// src/assets/prep-og-font.py so next/og kerns it (the script says why). The
// font is under the OFL, whose text sits beside them.
export async function ogFonts() {
  const load = (weight: 400 | 500) =>
    readFile(join(process.cwd(), `src/assets/eb-garamond-${weight}.ttf`)).then((data) => ({
      name: 'EB Garamond',
      data,
      weight,
      style: 'normal' as const,
    }))
  return Promise.all([load(400), load(500)])
}
