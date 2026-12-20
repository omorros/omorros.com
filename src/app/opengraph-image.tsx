import { ImageResponse } from 'next/og'
import { siteConfig } from '@/lib/constants'
import { ogFonts } from '@/lib/og-fonts'
import { ShareCard } from '@/lib/share-card'

export const alt = `${siteConfig.name} · ${siteConfig.subtitle}`
export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'

// The site card: the name, then the home page's intro sentence, set like the
// site itself in EB Garamond on white. Keep the sentence word for word with
// the one in src/app/page.tsx.
export default async function Image() {
  return new ImageResponse(
    (
      <ShareCard
        title="Oriol Morros"
        line="I’m Oriol Morros, an AI engineer in London, building retail intelligence tools at RGC."
      />
    ),
    {
      ...size,
      fonts: await ogFonts(),
    },
  )
}
