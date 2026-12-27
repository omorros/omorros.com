import { Reenie_Beanie } from 'next/font/google'
import { DotRow } from '@/components/site/DotRow'
import { JsonLd } from '@/components/site/JsonLd'
import { PlateImage } from '@/components/site/Plate'
import { A, PageTitle, Wide } from '@/components/site/ui'
import { placeYears, places, type Place } from '@/data/places'
import { createPageMetadata } from '@/lib/metadata'
import { getProfilePageJsonLd } from '@/lib/structured-data'

const description =
  'Oriol Morros is an AI engineer from Barcelona, living in London, going deeper into AI engineering and infrastructure.'

export const metadata = createPageMetadata({
  title: 'About',
  description,
  path: '/about',
})

const aboutJsonLd = getProfilePageJsonLd({
  name: 'About | Oriol Morros Vilaseca',
  description,
})

// The handwriting of the note beside a photo, used nowhere else.
const hand = Reenie_Beanie({ subsets: ['latin'], weight: '400' })

// A few handwritten words over the right end of the photo below, with an
// arrow down to it.
function Note({ children }: { children: string }) {
  return (
    <p className={`${hand.className} mb-2 flex items-end justify-end gap-2 pr-4 text-section text-muted sm:pr-10`}>
      <span className="-rotate-3">{children}</span>
      <svg
        viewBox="0 0 34 44"
        width="34"
        height="44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M3 9C17 7 26 18 24 40" />
        <path d="M15.5 31.5 24 40.5 31 30.5" />
      </svg>
    </p>
  )
}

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

// Who Oriol is, beside their photo, then where they have lived. The newest
// place runs wide across the 860px gallery, and the two before it sit side by
// side under it.
export default function AboutPage() {
  const [now, ...before] = places

  return (
    <main>
      <JsonLd data={aboutJsonLd} />
      <Wide width={860} className="grid gap-x-10 pt-16 sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:pt-[110px]">
        <PageTitle>About</PageTitle>
        <div className="mt-6 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0">
          <PlateImage
            src="/images/oriol-home.jpg"
            alt="Oriol working on a laptop in front of a brick wall"
            aspect="1/1"
            sizes="(min-width: 908px) 615px, (min-width: 640px) 75vw, 150vw"
            priority
          />
        </div>
        <div className="mt-6 space-y-[.8em] sm:mt-[.8em]">
          <p>I’m an AI engineer from Barcelona, living in London.</p>
          <p>
            I never really stop building, from personal projects that solve everyday problems to small automations that
            make my life easier.
          </p>
          <p>
            I’m going deeper into AI engineering and infrastructure, and how systems work at scale. I regularly join{' '}
            <A href="/hackathons">hackathons</A> and events to meet people, build projects, try new tools and discover
            what’s happening across the startup ecosystem.
          </p>
        </div>
      </Wide>

      <Wide width={860} className="mt-10 sm:mt-14">
        <Note>absolutely love it here!</Note>
        <PlacePhoto place={now} aspect="3/2" sizes="(min-width: 908px) 860px, calc(100vw - 48px)" />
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
