import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { allAwardsBadge, badge, cardImage, type Project } from '@/data/projects'
import { CardVideo } from '@/components/site/CardVideo'

// Cards shared by the projects and hackathons pages.

const CARD_SIZES = '(min-width: 1024px) 368px, (min-width: 768px) 248px, calc(100vw - 48px)'

function CategoryBadge({ category }: { category: 'personal' | 'hackathon' }) {
  return (
    <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-gray-600">
      {category === 'hackathon' ? 'Hackathon' : 'Personal'}
    </span>
  )
}

export function CardImage({
  project: p,
  showCategory = true,
  allAwards = false,
  priority = false,
  eager = false,
}: {
  project: Project
  showCategory?: boolean
  // Lists every award instead of the first, for builds with two prizes.
  allAwards?: boolean
  // The first card is the largest thing on screen when the page opens, so
  // its photo is preloaded and fetched first.
  priority?: boolean
  // Loads straight away instead of when scrolled near, for the card beside
  // the first one, which is also on screen on wider screens.
  eager?: boolean
}) {
  const image = cardImage(p)
  const subtitle = allAwards ? allAwardsBadge(p) : badge(p)
  return (
    <Link href={`/projects/${p.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-lg shadow-lg aspect-[16/10] group-hover:shadow-xl transition-shadow">
        {p.caseStudy.cardVideo ? (
          <CardVideo
            src={p.caseStudy.cardVideo}
            poster={image}
            focus={p.caseStudy.cardFocus}
            sizes={CARD_SIZES}
            priority={priority}
          />
        ) : (
          <Image
            src={image.src}
            alt={image.alt}
            fill
            quality={90}
            sizes={CARD_SIZES}
            preload={priority}
            fetchPriority={priority ? 'high' : undefined}
            loading={eager && !priority ? 'eager' : undefined}
            unoptimized={image.src.endsWith('.svg')}
            className="object-cover"
            style={{ objectPosition: p.caseStudy.cardFocus }}
          />
        )}
      </div>
      <div className="mt-3">
        <p className="font-semibold text-gray-900 group-hover:text-blue-500 transition-colors">
          {p.title}
          <ChevronRight
            className="inline w-4 h-4 ml-1 align-[-2px]"
            aria-hidden="true"
          />
        </p>
        <p className="mt-1 text-sm text-gray-700">{p.description}</p>
        <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
          {showCategory && <CategoryBadge category={p.category} />}
          {subtitle && <span>{subtitle}</span>}
        </p>
      </div>
    </Link>
  )
}

export function SmallCard({ project: p }: { project: Project }) {
  const subtitle = badge(p)
  return (
    <Link
      href={`/projects/${p.slug}`}
      className="flex flex-col items-center justify-center h-24 px-4 mt-4 leading-snug text-center bg-surface rounded shadow group"
    >
      <p className="font-medium text-gray-600 group-hover:text-gray-700">
        {p.title}
      </p>
      {subtitle && (
        <p className="mt-1 text-xs text-gray-600 line-clamp-2">{subtitle}</p>
      )}
    </Link>
  )
}
