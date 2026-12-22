'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { sectionFor, type Section } from '@/lib/sections'
import { cn } from '@/lib/utils'

const SECTIONS: { key: Section; href: string; label: string }[] = [
  { key: 'work', href: '/work', label: 'Work' },
  { key: 'projects', href: '/projects', label: 'Projects' },
  { key: 'journal', href: '/journal', label: 'Journal' },
]

// The line at the top of every page but Home, like the running head of a
// book: the name on the left, the three sections on the right in the order
// Home lists them, with the one this page belongs to underlined. It reads the path, so it is a client
// component, but it renders on the server too.
export function RunningHead() {
  const pathname = usePathname()
  if (pathname === '/') return null
  const current = sectionFor(pathname)

  return (
    <header className="flex items-baseline justify-between gap-6 px-side pt-[22px] text-caption text-muted sm:pt-[30px]">
      <Link href="/" className="whitespace-nowrap text-ink decoration-1 underline-offset-[.2em] hover:underline">
        Oriol Morros
      </Link>
      <nav className="flex gap-3.5 sm:gap-7">
        {SECTIONS.map(({ key, href, label }) => {
          const here = key === current
          return (
            <Link
              key={key}
              href={href}
              aria-current={here ? (pathname === href ? 'page' : 'true') : undefined}
              className={cn(
                'decoration-1 hover:underline',
                here ? 'text-ink underline underline-offset-[.3em]' : 'underline-offset-[.2em]',
              )}
            >
              {label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
