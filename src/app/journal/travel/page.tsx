import type { Metadata } from 'next'
import { Column, PageTitle, Wide } from '@/components/site/ui'
import { TravelMap } from '@/components/site/TravelMap'

const description =
  'A map of the countries Oriol Morros has lived in and visited.'

export const metadata: Metadata = {
  title: 'Traveling',
  description,
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
}

// Hidden and unlinked until it gets its own design, so it only takes the
// site's column, title and colours for now.
export default function TravelPage() {
  return (
    <main>
      <Column className="pt-16 sm:pt-[110px]">
        <PageTitle>Traveling</PageTitle>
        <p className="mt-[.5em]">
          A small checklist of the countries I have been to so far. Click one
          for photos and the story.
        </p>
      </Column>
      <Wide className="mt-10">
        <TravelMap />
      </Wide>
    </main>
  )
}
