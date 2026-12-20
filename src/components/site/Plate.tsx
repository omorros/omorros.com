import Image from 'next/image'
import Link from 'next/link'

// A photo on the page with its caption under it, the whole of it one link. No
// card, no shadow and no zoom: hovering only underlines the element with the
// class plate-name (globals.css).
export function Plate({
  href,
  media,
  children,
}: {
  href: string
  media: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Link href={href} className="plate block">
      {media}
      <div className="mt-2 text-caption">{children}</div>
    </Link>
  )
}

const ASPECTS = {
  '3/2': 'aspect-[3/2]',
  '1/1': 'aspect-square',
  '2/1': 'aspect-[2/1]',
}

// The image of a plate, cropped to its frame. The well colour shows while it
// loads.
export function PlateImage({
  src,
  alt,
  aspect,
  sizes,
  focus,
  priority = false,
}: {
  src: string
  alt: string
  aspect: '3/2' | '1/1' | '2/1'
  sizes: string
  focus?: string
  priority?: boolean
}) {
  return (
    <div className={`relative overflow-hidden rounded-[2px] bg-well ${ASPECTS[aspect]}`}>
      <Image
        src={src}
        alt={alt}
        fill
        quality={90}
        sizes={sizes}
        preload={priority}
        fetchPriority={priority ? 'high' : undefined}
        className="object-cover"
        style={focus ? { objectPosition: focus } : undefined}
      />
    </div>
  )
}
