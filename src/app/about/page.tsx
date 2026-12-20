import { DotRow } from '@/components/site/DotRow'
import { JsonLd } from '@/components/site/JsonLd'
import { PlateImage } from '@/components/site/Plate'
import { Column, PageTitle, Wide } from '@/components/site/ui'
import { placeYears, places, type Place } from '@/data/places'
import { createPageMetadata } from '@/lib/metadata'
import { getWebPageJsonLd } from '@/lib/structured-data'

// Told from Oriol's own two sentences on the page.
const description =
  'Oriol Morros grew up in Manresa, a small city near Barcelona, moved to England in 2023 for university, and now lives in London.'

export const metadata = createPageMetadata({
  title: 'About',
  description,
  path: '/about',
})

const aboutJsonLd = getWebPageJsonLd({
  name: 'About | Oriol Morros Vilaseca',
  description,
  path: '/about',
})

// A photo of one place with its years beside its name, on a dotted row.
// On phones the squares turn 3:2 as they stack, so the three photos keep
// one shape and the page stays short; the override reaches into
// PlateImage's frame, its first child.
function PlacePhoto({
  place,
  aspect,
  sizes,
  priority,
}: {
  place: Place
  aspect: '3/2' | '1/1'
  sizes: string
  priority?: boolean
}) {
  return (
    <figure className={aspect === '1/1' ? 'max-sm:[&>div]:aspect-[3/2]' : undefined}>
      <PlateImage
        src={place.img.src}
        alt={place.img.alt}
        aspect={aspect}
        sizes={sizes}
        focus={place.focus}
        priority={priority}
      />
      <figcaption className="mt-2 text-caption">
        <DotRow name={place.name} value={placeYears(place)} />
      </figcaption>
    </figure>
  )
}

// Where Oriol is from and where they have lived. The newest place runs wide
// across the 860px gallery, and the two before it sit side by side under it.
export default function AboutPage() {
  const [now, ...before] = places

  return (
    <main>
      <JsonLd data={aboutJsonLd} />
      <Column className="pt-16 sm:pt-[110px]">
        <PageTitle>About</PageTitle>
        <p className="mt-[.8em]">
          I grew up in Manresa, a small city near Barcelona, and moved to England in 2023 for university.
        </p>
        <p className="mt-[.8em]">Now I live in London and absolutely love it here!</p>
      </Column>

      <Wide width={860} className="mt-9 sm:mt-14">
        <PlacePhoto place={now} aspect="3/2" sizes="(min-width: 908px) 860px, calc(100vw - 48px)" priority />
        <div className="mt-9 grid gap-7 sm:grid-cols-2">
          {before.map((place) => (
            <PlacePhoto
              key={place.name}
              place={place}
              aspect="1/1"
              sizes="(min-width: 908px) 416px, (min-width: 640px) calc(50vw - 38px), calc(100vw - 48px)"
            />
          ))}
        </div>
      </Wide>
    </main>
  )
}
