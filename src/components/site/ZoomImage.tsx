'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { SCREEN } from '@/components/site/screen'
import { cn } from '@/lib/utils'

// A photo that opens full screen, over the page's own colour, with no shadow
// and no zoom on hover. The photo is a real button, so it can be reached and
// opened from the keyboard, and it says what it does: "Enlarge photo: ...".
//
// The open view is a native modal dialog: the page behind it is inert, focus
// moves to its Close word, and Escape, Close or a click anywhere shuts it and
// puts focus back on the photo it came from. Both views go through
// next/image, so the page gets a resized AVIF/WebP that fits `sizes`, and the
// full-resolution file is only fetched when someone opens it. Pass the real
// width and height when known so the space is reserved before the image
// loads. A screen capture (`screen`) keeps its frame in both views.
export function ZoomImage({
  src,
  alt,
  width = 0,
  height = 0,
  sizes = '(min-width: 1024px) 376px, (min-width: 640px) 256px, calc(100vw - 48px)',
  className = '',
  screen = false,
}: {
  src: string
  alt: string
  width?: number
  height?: number
  sizes?: string
  className?: string
  screen?: boolean
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const unoptimized = src.endsWith('.svg') || src.endsWith('.gif')

  // The dialog is in the page from the start, closed. Opening it as a modal
  // makes everything behind it inert. It opens straight from the click, not
  // from an effect, so a press that comes before React has caught up with
  // the last close still opens it.
  const show = () => {
    const view = dialog.current
    if (!view) return
    if (!view.open) view.showModal()
    close.current?.focus()
    setOpen(true)
  }

  // The page stops scrolling under the open view.
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // Escape closes a modal dialog on its own, so this runs however it was
  // closed: it keeps the state in step and returns focus to the photo. The
  // close event comes a moment later, so if the photo was opened again in
  // between, it is ignored.
  const onClose = () => {
    if (dialog.current?.open) return
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={`Enlarge photo: ${alt}`}
        onClick={show}
        className="block w-full cursor-zoom-in rounded-[2px]"
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          quality={90}
          unoptimized={unoptimized}
          className={cn(className, screen && SCREEN)}
        />
      </button>
      <dialog
        ref={dialog}
        aria-label={alt}
        aria-modal="true"
        onClose={onClose}
        onClick={() => dialog.current?.close()}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none cursor-zoom-out flex-col border-0 bg-bg p-4 text-ink backdrop:bg-bg open:flex sm:p-8"
      >
        {/* A plain word, like the site's other controls. Any click in the
            dialog closes it, so this one needs no handler of its own. */}
        <button
          ref={close}
          type="button"
          className="-mt-1 self-end text-caption text-muted decoration-1 underline-offset-[.2em] hover:text-ink hover:underline"
        >
          Close
        </button>
        {/* The full-size file is only fetched once the photo is opened. */}
        <div className="mt-2 flex min-h-0 flex-1 items-center justify-center sm:mt-3">
          {open && (
            <Image
              src={src}
              alt={alt}
              width={0}
              height={0}
              sizes="100vw"
              quality={90}
              unoptimized={unoptimized}
              className={cn('h-auto max-h-full w-auto max-w-full rounded-[2px]', screen && SCREEN)}
            />
          )}
        </div>
      </dialog>
    </>
  )
}
