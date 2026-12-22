'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import type { Img } from '@/data/projects'
import { useAutoplayInView } from '@/components/site/useAutoplayInView'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

// Visitors who ask for reduced motion, or for less data, get a still instead
// of the clip. Both are known only in the browser, so the server and the first
// paint show the poster, and the choice is made once the page has hydrated.
function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function wantsStill() {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
  return window.matchMedia(REDUCED_MOTION).matches || saveData
}

// null on the server and during hydration: not decided yet.
const notDecided = () => null

// The cover of a plate that moves: a short muted clip that plays through once
// when most of it is on screen, then rests on its last frame. Nothing loops.
//
// Until it plays, its first frame shows as an optimised image, so the plate
// looks finished before the clip loads, and the clip only downloads when it
// starts. Under reduced motion or Save-Data the clip is never rendered and
// `end`, its last frame, shows as a still instead.
export function CardVideo({
  src,
  poster,
  end,
  sizes,
  focus,
}: {
  src: string
  poster: Img
  end?: string
  sizes: string
  focus?: string
}) {
  const still = useSyncExternalStore(subscribe, wantsStill, notDecided)
  const position = focus ? { objectPosition: focus } : undefined

  return (
    <div className="relative aspect-[3/2] overflow-hidden rounded-[2px] bg-well">
      <Image
        src={still && end ? end : poster.src}
        alt={poster.alt}
        fill
        quality={90}
        sizes={sizes}
        className="object-cover"
        style={position}
      />
      {still === false && <Clip src={src} style={position} />}
    </div>
  )
}

// The clip itself, mounted only once motion is allowed, so the autoplay hook
// finds the video in place when it starts watching.
function Clip({ src, style }: { src: string; style?: React.CSSProperties }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  useAutoplayInView(videoRef, false, { once: true, threshold: 0.6 })

  // Pointing at the plate plays the clip again from the start, once. Only
  // with a real pointer: a tap on a phone also fires mouseenter, and there it
  // should simply open the page.
  const replay = () => {
    const video = videoRef.current
    if (!video || !video.paused) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    video.currentTime = 0
    // React sets muted as a property, so make sure before playing.
    video.muted = true
    video.play().catch(() => {})
  }

  // It fades in over the poster when it starts, and when it ends it stays,
  // showing its last frame.
  return (
    <video
      ref={videoRef}
      src={src}
      preload="none"
      muted
      playsInline
      aria-hidden="true"
      onPlaying={() => setPlaying(true)}
      onMouseEnter={replay}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${playing ? 'opacity-100' : 'opacity-0'}`}
      style={style}
    />
  )
}
