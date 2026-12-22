import { Column, Muted, PageTitle, Wide } from '@/components/site/ui'
import { DotRow } from '@/components/site/DotRow'
import { JsonLd } from '@/components/site/JsonLd'
import { Plate, PlateImage } from '@/components/site/Plate'
import { HACKATHON_COUNT, HACKATHON_WINS, hackathonsLead } from '@/data/hackathons'
import { cardImage, eventName, hackathonProjects, listItem, prizeLineWhole, winsRanking } from '@/data/projects'
import { rangeLabel } from '@/lib/format'
import { createPageMetadata } from '@/lib/metadata'
import { getCollectionJsonLd } from '@/lib/structured-data'

const description = `Hackathon wins by Oriol Morros: ${HACKATHON_WINS} wins at ${HACKATHON_COUNT} hackathons in London, 2026.`

export const metadata = createPageMetadata({
  title: 'Hackathons',
  description,
  path: '/hackathons',
})

const hackathonsJsonLd = getCollectionJsonLd({
  name: 'Hackathon wins by Oriol Morros',
  description,
  path: '/hackathons',
  itemType: 'SoftwareSourceCode',
  items: hackathonProjects.map(listItem),
})

// Two plates across the 960px column from 640px up, one full width below.
const PLATE_SIZES = '(min-width: 1024px) 460px, (min-width: 640px) calc(50vw - 44px), calc(100vw - 48px)'

// Every winning build, all the same size and in the same order as the wins on
// /projects. Seven do not split into pairs, so the last one sits alone.
export default function HackathonsPage() {
  return (
    <main>
      <JsonLd data={hackathonsJsonLd} />

      <Column className="mt-16 sm:mt-[110px]">
        <PageTitle>Hackathons</PageTitle>
        <p className="mt-[.5em]">{hackathonsLead()}</p>
      </Column>

      {/* As on /projects, the first row loads straight away. */}
      <Wide className="mt-11 grid grid-cols-1 gap-y-11 sm:mt-16 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-14">
        {winsRanking(hackathonProjects).map((p, i) => {
          const image = cardImage(p)
          return (
            <Plate
              key={p.slug}
              href={`/projects/${p.slug}`}
              media={
                <PlateImage
                  src={image.src}
                  alt={image.alt}
                  aspect="3/2"
                  sizes={PLATE_SIZES}
                  focus={p.caseStudy.cardFocus}
                  priority={i < 2}
                  screen={image.screen}
                />
              }
            >
              <DotRow
                name={<span className="plate-name">{p.title}</span>}
                value={rangeLabel(p.date, p.endDate)}
                className="py-[.22em]"
              />
              <p>{prizeLineWhole(p)}</p>
              <Muted>{eventName(p)}</Muted>
            </Plate>
          )
        })}
      </Wide>
    </main>
  )
}
