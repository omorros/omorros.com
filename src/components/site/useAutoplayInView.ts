'use client'

import { useEffect, useState, type RefObject } from 'react'

// Plays a muted, looping clip only while it is on screen and pauses it once
// it leaves. Paired with preload="none" on the video, nothing downloads until
// the visitor actually reaches it, so a clip lower down the page costs
// nothing on page load. Visitors who ask for reduced motion keep the poster
// and can press play themselves where the clip has controls.
//
// Returns whether the clip is getting close, a screen or so early, so a
// poster can load before the clip is seen. `startNear` skips that wait, for
// a clip at the top of the page.
export function useAutoplayInView(ref: RefObject<HTMLVideoElement | null>, startNear = false) {
  const [near, setNear] = useState(startNear)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const approach = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        approach.disconnect()
      },
      { rootMargin: '600px 0px' },
    )
    approach.observe(video)
    if (still) return () => approach.disconnect()

    // A pause from the controls means the visitor wants it stopped, so it
    // stays stopped until they press play again.
    let pausingOffScreen = false
    let stoppedByVisitor = false
    const onPause = () => {
      if (!pausingOffScreen) stoppedByVisitor = true
      pausingOffScreen = false
    }
    const onPlay = () => {
      stoppedByVisitor = false
    }
    video.addEventListener('pause', onPause)
    video.addEventListener('play', onPlay)

    const onScreen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!video.paused || stoppedByVisitor) return
        // React sets muted as a property, so make sure before autoplaying.
        video.muted = true
        video.play().catch(() => {})
      } else if (!video.paused) {
        pausingOffScreen = true
        video.pause()
      }
    })
    onScreen.observe(video)

    return () => {
      approach.disconnect()
      onScreen.disconnect()
      video.removeEventListener('pause', onPause)
      video.removeEventListener('play', onPlay)
    }
  }, [ref])

  return near
}
