import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import { JsonLd } from '@/components/site/JsonLd'
import { Linked } from '@/components/site/Linked'
import { PhotoRows, pairUp, type RowPhoto } from '@/components/site/PhotoRows'
import { Column, DisplayTitle, Muted, PlainLink, Wide } from '@/components/site/ui'
import { VideoEmbed } from '@/components/site/VideoEmbed'
import { journal, type JournalMarginSticker, type JournalPhoto } from '@/data/journal'
import { monthYear } from '@/lib/format'
import { createPageMetadata } from '@/lib/metadata'
import { getJournalEntryJsonLd } from '@/lib/structured-data'

// Stickers are the one thing on the site with a shadow: a faint one, because
// their white cut edge disappears on a white page without it.
const STICKER_SHADOW = '[filter:drop-shadow(0_1px_2px_rgb(0_0_0/.16))]'

// Wide photos take a row on their own and the rest pair up, each pair at one
// height. A photo with no alt text is described by its caption, then by the
// story's title.
function Photos({ photos, title, className }: { photos: JournalPhoto[]; title: string; className?: string }) {
  const described = photos.map((p): RowPhoto & { wide?: boolean } => ({ ...p, alt: p.alt ?? p.caption ?? title }))
  return (
    <Wide className={className}>
      <PhotoRows rows={pairUp(described, (p) => !!p.wide)} />
    </Wide>
  )
}

function Paragraphs({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="space-y-[.8em]">
      {paragraphs.map((paragraph, i) => (
        <p key={i}>
          <Linked text={paragraph} />
        </p>
      ))}
    </div>
  )
}

// A sticker in the margin beside the story's text. It is placed against the
// block of paragraphs, so it never lands on a photo, and shows only from
// 1180px, where the margins are wide enough to hold it clear of the text.
function MarginSticker({ sticker }: { sticker: JournalMarginSticker }) {
  return (
    <Image
      src={sticker.src}
      alt=""
      aria-hidden
      data-sticker="margin"
      width={sticker.width}
      height={sticker.height}
      sizes={`${sticker.size}px`}
      className={`pointer-events-none absolute hidden select-none min-[1180px]:block ${STICKER_SHADOW}`}
      style={{
        top: `${sticker.top}%`,
        [sticker.side === 'left' ? 'right' : 'left']: 'calc(100% + 48px)',
        width: sticker.size,
        height: 'auto',
        transform: `rotate(${sticker.rotate}deg)`,
      }}
    />
  )
}

interface PageProps {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return journal.map((e) => ({ slug: e.slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const entry = journal.find((e) => e.slug === slug)
  if (!entry) notFound()
  return createPageMetadata({
    title: entry.title,
    description: entry.tagline ?? entry.body[0],
    path: `/journal/${entry.slug}`,
    kind: 'article',
    ...(entry.shareImage && {
      image: entry.shareImage,
      imageAlt: entry.shareImageAlt ?? entry.title,
    }),
  })
}

// A story: the title with its sticker, the line under it, the video, the
// paragraphs with stickers in the margins, then the photos, as the data
// orders them. It ends with the next story, the last wrapping to the first.
export default async function JournalEntryPage({ params }: PageProps) {
  const { slug } = await params
  const entry = journal.find((e) => e.slug === slug)
  if (!entry) notFound()
  const entryJsonLd = getJournalEntryJsonLd(entry)
  const next = journal[(journal.indexOf(entry) + 1) % journal.length]

  return (
    <main className="pt-16 sm:pt-[110px]">
      <JsonLd data={entryJsonLd} />
      <Column>
        <div className="flex items-center justify-between gap-6">
          <DisplayTitle>{entry.title}</DisplayTitle>
          {entry.titleSticker && (
            <Image
              src={entry.titleSticker.src}
              alt=""
              aria-hidden
              data-sticker="title"
              preload
              fetchPriority="high"
              width={entry.titleSticker.width}
              height={entry.titleSticker.height}
              sizes="(min-width: 640px) 128px, 88px"
              className={`pointer-events-none w-[88px] shrink-0 select-none sm:w-32 ${STICKER_SHADOW}`}
              style={{ transform: `rotate(${entry.titleSticker.rotate}deg)` }}
            />
          )}
        </div>
        {entry.tagline && <p className="mt-[.3em]">{entry.tagline}</p>}
        <Muted className="mt-[.3em]">
          <time dateTime={entry.published}>{monthYear(entry.published)}</time>
        </Muted>
      </Column>

      {entry.videoUrl && (
        <Wide className="mt-10 sm:mt-14">
          <figure>
            <VideoEmbed
              src={entry.videoUrl}
              poster={entry.videoPoster ?? entry.cardImage}
              title={`${entry.title} video`}
            />
            {entry.videoCaption && (
              <figcaption className="mt-2 text-caption text-muted">{entry.videoCaption}</figcaption>
            )}
          </figure>
        </Wide>
      )}

      <Column className="relative mt-10 sm:mt-14">
        {entry.stickers?.map((sticker) => (
          <MarginSticker key={sticker.src} sticker={sticker} />
        ))}
        <Paragraphs paragraphs={entry.body} />
      </Column>

      {entry.photos && entry.photos.length > 0 && (
        <Photos photos={entry.photos} title={entry.title} className="mt-10 sm:mt-14" />
      )}

      {entry.bodyAfter && entry.bodyAfter.length > 0 && (
        <Column className="mt-10 sm:mt-14">
          <Paragraphs paragraphs={entry.bodyAfter} />
        </Column>
      )}

      {entry.photosAfter && entry.photosAfter.length > 0 && (
        <>
          {entry.photosAfterCaption && (
            <Wide className="mt-10 sm:mt-14">
              <p className="text-caption text-muted">{entry.photosAfterCaption}</p>
            </Wide>
          )}
          <Photos
            photos={entry.photosAfter}
            title={entry.title}
            className={entry.photosAfterCaption ? 'mt-2' : 'mt-10 sm:mt-14'}
          />
        </>
      )}

      <Column className="mt-14 sm:mt-[72px]">
        <p className="text-caption text-muted">
          Next story:{' '}
          <PlainLink href={`/journal/${next.slug}`} className="text-ink">
            {next.title}
          </PlainLink>
        </p>
      </Column>
    </main>
  )
}
