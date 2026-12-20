'use client'

import { useRef } from 'react'
import { getImageProps } from 'next/image'
import { useAutoplayInView } from '@/components/site/useAutoplayInView'

// A muted clip with controls that plays through once, when most of it is on
// screen, and then rests on its last frame: nothing on the site loops.
// Nothing downloads on page load: the poster frame loads as the visitor
// scrolls close, and the clip once it is on screen. A clip at the top of the
// page (`priority`) has its poster in the HTML. Clips are 16:9, like the other
// players on the site, so the frame keeps its height before anything loads.
export function VideoClip({ src, poster, priority = false }: { src: string; poster?: string; priority?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const near = useAutoplayInView(videoRef, priority, { once: true, threshold: 0.6 })
  // The poster goes through the image optimiser like every other photo, so it
  // arrives as AVIF or WebP at the clip's own size. Quality 80 rather than the
  // photos' 90: it is a frame of the compressed clip, so 80 already keeps all
  // the detail the clip has, at two thirds of the bytes.
  const posterSrc =
    poster && near
      ? getImageProps({ src: poster, alt: '', fill: true, sizes: '960px', quality: 80 }).props.src
      : undefined

  return (
    <div className="overflow-hidden rounded-[2px] bg-well">
      <video
        ref={videoRef}
        src={src}
        poster={posterSrc}
        preload="none"
        muted
        playsInline
        controls
        className="block aspect-video w-full object-cover"
      />
    </div>
  )
}
