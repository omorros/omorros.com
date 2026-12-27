'use client'

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import Image from 'next/image'
import { SCREEN_BOX, SCREEN_IMAGE } from '@/components/site/screen'
import type { Walkthrough as WalkthroughData, WalkthroughStep } from '@/data/projects'
import { cn } from '@/lib/utils'

const PINNED = '(min-width: 1200px) 720px, 60vw'
const STACKED = 'calc(100vw - 48px)'

// The product, step by step, as the page scrolls. On a laptop the steps go
// past on the left while a small browser window stays pinned on the right and
// changes with them. On a phone or a small tablet each step simply has its own
// window above it. Either way a click on a window opens the screen large, and
// from there the reader can go through all of them.
export function Walkthrough({ walkthrough }: { walkthrough: WalkthroughData }) {
  const { steps, note, name, bare } = walkthrough
  const [at, setAt] = useState(0)
  const items = useRef<(HTMLLIElement | null)[]>([])
  const viewer = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [shown, setShown] = useState<number | null>(null)

  // The step crossing the middle of the window is the one on screen.
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setAt(items.current.indexOf(e.target as HTMLLIElement))
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    for (const li of items.current) if (li) watch.observe(li)
    return () => watch.disconnect()
  }, [])

  const enlarge = (i: number, from: HTMLElement) => {
    opener.current = from
    setShown(i)
    if (!viewer.current?.open) viewer.current?.showModal()
  }

  return (
    <div data-walkthrough className="lg:grid lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)] lg:gap-x-14">
      <ol className="space-y-14 lg:space-y-0">
        {steps.map((step, i) => (
          <li
            key={step.title}
            ref={(el) => {
              items.current[i] = el
            }}
            data-on={i === at ? '' : undefined}
            className="walk-step flex flex-col justify-center lg:min-h-[var(--walk-h)]"
          >
            <Window name={bare ? undefined : name} className="mb-5 lg:hidden" onClick={(el) => enlarge(i, el)} label={step.title}>
              <Screen step={step} sizes={STACKED} on />
            </Window>
            <div className="walk-text">
              <p className="text-caption text-muted">
                {i + 1} of {steps.length}
              </p>
              <h3 className="mt-0.5 font-medium">{step.title}</h3>
              <p className="mt-1">{step.text}</p>
              {step.points && (
                <ol className="mt-3 space-y-1.5 text-caption">
                  {step.points.map((point, n) => (
                    <li key={point.text} className="flex gap-2.5">
                      <Dot n={n + 1} className="mt-[.18em] bg-ink text-bg" />
                      <span>{point.text}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="hidden lg:block">
        <div data-pinned className="walk-pin sticky">
          <div className={cn('rounded-[2px] bg-well p-6', SCREEN_BOX)}>
            <Window name={bare ? undefined : name} onClick={(el) => enlarge(at, el)} label={steps[at].title}>
              {steps.map((step, i) => (
                <Screen key={step.title} step={step} sizes={PINNED} on={i === at} stacked />
              ))}
            </Window>
          </div>
          <div aria-hidden="true" className="mt-3 flex gap-1.5">
            {steps.map((step, i) => (
              <span key={step.title} className={cn('h-px flex-1 transition-colors duration-300', i <= at ? 'bg-ink' : 'bg-under')} />
            ))}
          </div>
          {note && <p className="mt-2 text-caption text-muted">{note}</p>}
        </div>
      </div>
      {note && <p className="mt-6 text-caption text-muted lg:hidden">{note}</p>}

      <Viewer
        ref={viewer}
        steps={steps}
        at={shown}
        go={setShown}
        onClose={() => {
          setShown(null)
          opener.current?.focus({ preventScroll: true })
        }}
      />
    </div>
  )
}

// A small browser window around the product's screens. The whole window is
// the button that opens the screen large. Without a name it is a plain frame,
// for a phone app that never ran in a browser.
function Window({
  name,
  label,
  className,
  onClick,
  children,
}: {
  name?: string
  label: string
  className?: string
  onClick: (el: HTMLElement) => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={`Enlarge screen: ${label}`}
      onClick={(e) => onClick(e.currentTarget)}
      className={cn('block w-full cursor-zoom-in overflow-hidden rounded-[8px] bg-bg text-left', SCREEN_BOX, className)}
    >
      {name && (
        <span aria-hidden="true" className="flex h-8 items-center gap-1.5 border-b border-under px-3 dark:border-line">
          {[0, 1, 2].map((n) => (
            <span key={n} className="h-2 w-2 rounded-full bg-under dark:bg-line" />
          ))}
          <span className="ml-2 text-[14px] leading-none text-muted">{name}</span>
        </span>
      )}
      <span className="relative block aspect-[16/10]">{children}</span>
    </button>
  )
}

// One whole screen with its numbers. Stacked screens fade into each other in
// place: the new one fades in on top while the old one waits under it, so two
// screens that share a layout change only where they differ.
function Screen({ step, sizes, on, stacked = false }: { step: WalkthroughStep; sizes: string; on: boolean; stacked?: boolean }) {
  return (
    <span data-screen={on ? 'on' : 'off'} className={cn('absolute inset-0', stacked && 'walk-screen')}>
      <Image src={step.image.src} alt={on ? step.image.alt : ''} fill quality={90} sizes={sizes} className={cn('object-cover', SCREEN_IMAGE)} />
      {on &&
        step.points?.map(
          (point, n) =>
            point.at && (
              <span
                key={point.text}
                aria-hidden="true"
                className="absolute -translate-x-1/2 -translate-y-1/2 leading-none"
                style={{ left: `${point.at[0]}%`, top: `${point.at[1]}%` }}
              >
                <Dot
                  n={n + 1}
                  className={cn('bg-[#1c1c1c] text-white shadow-[0_0_0_2px_#fff] max-sm:h-[17px] max-sm:w-[17px] max-sm:text-[12px]', stacked && 'walk-dot')}
                  style={{ '--i': n } as CSSProperties}
                />
              </span>
            ),
        )}
    </span>
  )
}

// The number of a point, beside its words and on the screen. On the screen it
// is always white on black with a white ring, so it reads on any product.
function Dot({ n, className, style }: { n: number; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={cn(
        'inline-flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full text-[14px] leading-none [font-variant-numeric:lining-nums]',
        className,
      )}
      style={style}
    >
      {n}
    </span>
  )
}

const word = 'text-caption text-muted decoration-1 underline-offset-[.2em] hover:text-ink hover:underline'

// The screens one at a time, as large as the window allows. Next, Previous and
// the arrow keys go round. A click on the screen or beside it closes the view,
// like the site's other enlarged photos. On a phone the screen is wider
// than the window and pans sideways, or it would be no larger than on the page.
function Viewer({
  ref,
  steps,
  at,
  go,
  onClose,
}: {
  ref: React.RefObject<HTMLDialogElement | null>
  steps: WalkthroughStep[]
  at: number | null
  go: (i: number) => void
  onClose: () => void
}) {
  const open = at !== null
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const move = (by: number) => {
    if (at !== null) go((at + by + steps.length) % steps.length)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') move(1)
    else if (e.key === 'ArrowLeft') move(-1)
    else return
    e.preventDefault()
  }
  const step = at === null ? null : steps[at]

  return (
    <dialog
      ref={ref}
      aria-label="Screens"
      onClose={onClose}
      onKeyDown={onKey}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none flex-col border-0 bg-bg p-4 text-ink backdrop:bg-bg open:flex sm:p-8"
    >
      <div className="-mt-1 flex items-baseline justify-between gap-6 text-caption">
        <p aria-live="polite">
          {step && (
            <>
              {step.title} <span className="text-muted">{`${at! + 1} of ${steps.length}`}</span>
            </>
          )}
        </p>
        <button type="button" className={word} onClick={() => ref.current?.close()}>
          Close
        </button>
      </div>
      <div
        className="mt-3 flex min-h-0 flex-1 cursor-zoom-out items-center overflow-x-auto sm:justify-center sm:overflow-hidden"
        onClick={() => ref.current?.close()}
      >
        {step && (
          <Image
            key={step.image.src}
            src={step.image.src}
            alt={step.image.alt}
            width={2400}
            height={1500}
            sizes="(min-width: 640px) 100vw, 220vw"
            quality={90}
            className={cn(
              'aspect-[16/10] h-auto w-[220vw] max-w-none rounded-[2px] bg-well sm:w-[min(100%,(100svh_-_160px)*1.6)]',
              SCREEN_BOX,
              SCREEN_IMAGE,
            )}
          />
        )}
      </div>
      <div className="mt-3 flex justify-center gap-6">
        <button type="button" className={word} onClick={() => move(-1)}>
          Previous
        </button>
        <button type="button" className={word} onClick={() => move(1)}>
          Next
        </button>
      </div>
    </dialog>
  )
}
