import { ZoomImage } from '@/components/site/ZoomImage'
import { cn } from '@/lib/utils'

export interface RowPhoto {
  src: string
  alt: string
  // Pixel size of the file, so photos in a row share a height and keep
  // their space while they load.
  width: number
  height: number
  caption?: string
  // A screen capture rather than a photo: it gets the hairline frame and the
  // dark-mode dimming of screen.ts.
  screen?: boolean
}

// Groups photos two to a row. A wide photo, and a photo left over at the
// end, take a row on their own.
export function pairUp<T>(photos: T[], isWide: (photo: T) => boolean = () => false): T[][] {
  const rows: T[][] = []
  for (const photo of photos) {
    const last = rows[rows.length - 1]
    if (!isWide(photo) && last?.length === 1 && !isWide(last[0])) last.push(photo)
    else rows.push([photo])
  }
  return rows
}

// The space between photos: 16px for a story's photos, 32px for a case
// study's screens and photos, as in the approved mockups.
const GAPS = { 16: 'gap-4', 32: 'gap-7 sm:gap-8' }

// Rows of photos in the 960px wide column. In a row, each photo's width
// follows its aspect ratio (flex: <ratio> 1 0%), so they all end up the
// same height. On phones the rows stack, one photo under another. Each photo
// opens full size when clicked. Screen captures (`screen` on a photo) are
// framed with a hairline, because a white product screen would otherwise
// melt into the white page, and a dark one into the dark page.
export function PhotoRows({
  rows,
  gap = 16,
  className,
}: {
  rows: RowPhoto[][]
  gap?: 16 | 32
  className?: string
}) {
  return (
    <div className={cn('flex flex-col', GAPS[gap], className)}>
      {rows.map((row) => {
        const total = row.reduce((sum, p) => sum + p.width / p.height, 0)
        const gaps = gap * (row.length - 1)
        return (
          <div key={row[0].src} className={cn('flex flex-col sm:flex-row', GAPS[gap])}>
            {row.map((photo) => {
              const ratio = photo.width / photo.height
              const share = ratio / total
              return (
                <figure
                  key={photo.src}
                  className="min-w-0 sm:[flex:var(--ratio)_1_0%]"
                  style={{ '--ratio': ratio } as React.CSSProperties}
                >
                  <ZoomImage
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes={`(min-width: 1008px) ${Math.round((960 - gaps) * share)}px, (min-width: 640px) calc((100vw - ${48 + gaps}px) * ${share.toFixed(3)}), calc(100vw - 48px)`}
                    className="block h-auto w-full rounded-[2px]"
                    screen={photo.screen}
                  />
                  {photo.caption && <figcaption className="mt-2 text-caption text-muted">{photo.caption}</figcaption>}
                </figure>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
