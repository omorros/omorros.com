import Link from 'next/link'
import { cn } from '@/lib/utils'

// The site's contents line: a name, a dotted leader and a muted value on the
// right, such as a count or a date. The layout lives in globals.css
// (.dot-row): when the name is too long, the leader and the value wrap onto
// the next line together. The leader is decoration, so screen readers skip it.
export function DotRow({
  name,
  value,
  href,
  className,
}: {
  name: React.ReactNode
  value: React.ReactNode
  href?: string
  className?: string
}) {
  const content = (
    <>
      <div>{name}</div>
      <span className="dot-tail">
        <span className="dot-leader" aria-hidden="true" />
        <span className="dot-value">{value}</span>
      </span>
    </>
  )
  if (href) {
    return (
      <Link href={href} className={cn('dot-row decoration-1 underline-offset-[.2em] hover:underline', className)}>
        {content}
      </Link>
    )
  }
  return <div className={cn('dot-row', className)}>{content}</div>
}
