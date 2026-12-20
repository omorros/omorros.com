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
  width?: 960 | 860
}) {
  const widths = {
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

export function SectionTitle({
  children,
  id,
  className,
}: {
  children: React.ReactNode
  id?: string
  className?: string
}) {
  return (
    <h2 id={id} className={cn('text-section font-normal', className)}>
      {children}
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

// legacy: removed in Task 8. The old page primitives, restyled to the new
// tokens so the pages not yet rebuilt still compile and read well.

export function Container({ children }: { children: React.ReactNode }) {
  return <div className="max-w-xl px-6 mx-auto lg:max-w-3xl lg:px-0">{children}</div>
}

export function Spacer({ size = 'md' }: { size?: 'md' | 'lg' | 'xl' }) {
  const styles = {
    md: 'mt-8',
    lg: 'mt-8 md:mt-10 xl:mt-16',
    xl: 'mt-8 md:mt-16 xl:mt-24',
  }
  return <div className={styles[size]} />
}

export function Title({ size = 'md', children }: { size?: 'sm' | 'md'; children: React.ReactNode }) {
  const styles = {
    sm: 'text-display font-normal',
    md: 'text-display font-normal',
  }
  return <h1 className={styles[size]}>{children}</h1>
}

export function Lead({ children }: { children: React.ReactNode }) {
  return <p className="mt-[.5em] text-body">{children}</p>
}
