import { DotRow } from '@/components/site/DotRow'
import { JsonLd } from '@/components/site/JsonLd'
import { Plate, PlateImage } from '@/components/site/Plate'
import { Column, PageTitle, Wide } from '@/components/site/ui'
import { journal } from '@/data/journal'
import { monthYear } from '@/lib/format'
import { createPageMetadata } from '@/lib/metadata'
import { getCollectionJsonLd } from '@/lib/structured-data'

const description = 'Stories from Oriol Morros away from the keyboard.'

export const metadata = createPageMetadata({
  title: 'Journal',
  description,
  path: '/journal',
})

const journalJsonLd = getCollectionJsonLd({
  name: 'Journal | Oriol Morros Vilaseca',
  description,
  path: '/journal',
  itemType: 'BlogPosting',
  items: journal.map((entry) => ({
    name: entry.title,
    description: entry.tagline ?? entry.body[0],
    path: `/journal/${entry.slug}`,
    image: entry.cardImage,
  })),
})

// The stories as square plates, three across in the 960px column, each with
// its title, the month it went up and its line under it. On phones they stack.
export default function JournalPage() {
  return (
    <main className="pt-16 sm:pt-[110px]">
      <JsonLd data={journalJsonLd} />
      <Column>
        <PageTitle>Journal</PageTitle>
        <p className="mt-[.5em]">
          Life away from the keyboard: basketball, social media, hosting a hackathon, and whatever else feels worth
          telling.
        </p>
      </Column>

      <Wide className="mt-11 grid gap-y-10 sm:mt-16 sm:grid-cols-3 sm:gap-x-9 sm:gap-y-12">
        {journal.map((e, i) => (
          <Plate
            key={e.slug}
            href={`/journal/${e.slug}`}
            media={
              <PlateImage
                src={e.cardImage}
                alt={e.title}
                aspect="1/1"
                sizes="(min-width: 1008px) 296px, (min-width: 640px) calc((100vw - 120px) / 3), calc(100vw - 48px)"
                focus={e.cardFocus}
                priority={i === 0}
                screen={e.cardScreen}
              />
            }
          >
            <DotRow
              name={<span className="plate-name">{e.title}</span>}
              value={<time dateTime={e.published}>{monthYear(e.published)}</time>}
              className="py-[.22em]"
            />
            {e.tagline && <p className="mt-0.5 text-muted">{e.tagline}</p>}
          </Plate>
        ))}
      </Wide>
    </main>
  )
}
