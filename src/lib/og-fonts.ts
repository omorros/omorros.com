import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// next/og draws text in Geist unless it is given a font. The social cards
// were made with Noto Sans, its default before Next 16, so they load it.
export async function ogFonts() {
  const data = await readFile(join(process.cwd(), 'src/assets/noto-sans-v27-latin-regular.ttf'))
  return [{ name: 'Noto Sans', data, weight: 400 as const, style: 'normal' as const }]
}
