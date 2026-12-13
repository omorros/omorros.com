'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import type { Img } from '@/data/projects'
import { useAutoplayInView } from '@/components/site/useAutoplayInView'

// The looping clip on a project card. The card photo sits underneath as an
// optimised image, so the card looks finished before the clip loads, and the
// clip only downloads once the card is on screen. It fades in over the photo
// when it starts playing.
export function CardVideo({
  src,
  poster,
  focus,
  sizes,
  priority = false,
}: {
  src: string
  poster: Img
  focus?: string
  sizes: string
  priority?: boolean
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  useAutoplayInView(videoRef)

  return (
    <>
      <Image
        src={poster.src}
        alt={poster.alt}
        fill
        quality={90}
        sizes={sizes}
        preload={priority}
        fetchPriority={priority ? 'high' : undefined}
        className="object-cover"
        style={{ objectPosition: focus }}
      />
      <video
        ref={videoRef}
        src={src}
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing ? 'opacity-100' : 'opacity-0'}`}
        style={{ objectPosition: focus }}
      />
    </>
  )
}
