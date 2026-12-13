'use client'

import { useRef } from 'react'
import { getImageProps } from 'next/image'
import { useAutoplayInView } from '@/components/site/useAutoplayInView'

// A muted, looping clip with controls, framed like the other case study media.
// Nothing downloads on page load: the poster frame loads as the visitor
// scrolls close, and the clip once it is on screen. A clip at the top of the
// page (`priority`) has its poster in the HTML. Clips are 16:9, like the other
// players on the site, so the frame keeps its height before anything loads.
export function VideoClip({
  src,
  poster,
  priority = false,
  className,
}: {
  src: string
  poster?: string
  priority?: boolean
  className?: string
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const near = useAutoplayInView(videoRef, priority)
  // The poster goes through the image optimiser like every other photo, so it
  // arrives as AVIF or WebP at the clip's own size. Quality 80 rather than the
  // photos' 90: it is a frame of the compressed clip, so 80 already keeps all
  // the detail the clip has, at two thirds of the bytes.
  const posterSrc =
    poster && near
      ? getImageProps({ src: poster, alt: '', fill: true, sizes: '624px', quality: 80 }).props.src
      : undefined

  return (
    <div className={`${className ? `${className} ` : ''}rounded-lg overflow-hidden border border-border-soft bg-background-soft`}>
      <video
        ref={videoRef}
        src={src}
        poster={posterSrc}
        preload="none"
        muted
        loop
        playsInline
        controls
        className="w-full aspect-video object-cover block"
      />
    </div>
  )
}
