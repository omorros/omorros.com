import Link from 'next/link'
import { cn } from '@/lib/utils'

// Shared page primitives. Widths, sizes and colours come from the tokens in
// tailwind.config.ts and globals.css.

// The text column and the wide media column. Both keep 24px from each edge
// on narrow screens.
export function Column({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-[min(620px,calc(100%_-_48px))]', className)}>{children}</div>
}

export function Wide({
  children,
  className,
  width = 960,
}: {
  children: React.ReactNode
  className?: string
  width?: 1120 | 960 | 860
}) {
  const widths = {
    1120: 'w-[min(1120px,calc(100%_-_48px))]',
    960: 'w-[min(960px,calc(100%_-_48px))]',
    860: 'w-[min(860px,calc(100%_-_48px))]',
  }
  return <div className={cn('mx-auto', widths[width], className)}>{children}</div>
}

// Index page titles (Projects, Work, Journal, About) sit at reading size.
export function PageTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h1 className={cn('text-body font-medium', className)}>{children}</h1>
}

// Case study and story titles.
export function DisplayTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h1 className={cn('text-display font-normal', className)}>{children}</h1>
}

// With `enter`, the title slides up into place as it scrolls into view.
export function SectionTitle({
  children,
  id,
  className,
  enter = false,
}: {
  children: React.ReactNode
  id?: string
  className?: string
  enter?: boolean
}) {
  return (
    <h2 id={id} className={cn('text-section font-normal', enter && 'enter-title', className)}>
      {enter ? <span>{children}</span> : children}
    </h2>
  )
}

export function Muted({
  children,
  as: Tag = 'p',
  className,
}: {
  children: React.ReactNode
  as?: 'p' | 'span' | 'div'
  className?: string
}) {
  return <Tag className={cn('text-muted', className)}>{children}</Tag>
}

// Internal links go through next/link. External links open in a new tab so
// visitors never leave the site, and mail links open the mail app.
function AnyLink({
  href,
  className,
  children,
}: {
  href: string
  className: string
  children: React.ReactNode
}) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  const external = /^https?:/.test(href)
  return (
    <a
      href={href}
      className={className}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  )
}

// A link inside running text: a light underline at rest that darkens on hover.
export function A({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <AnyLink
      href={href}
      className={cn(
        'underline decoration-under decoration-1 underline-offset-[.2em] transition-[text-decoration-color] duration-150 hover:decoration-ink',
        className,
      )}
    >
      {children}
    </AnyLink>
  )
}

// A navigation word: no underline at rest, underlined on hover.
export function PlainLink({
  href,
  children,
  className,
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <AnyLink href={href} className={cn('decoration-1 underline-offset-[.2em] hover:underline', className)}>
      {children}
    </AnyLink>
  )
}
