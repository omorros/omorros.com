import { PlainLink } from '@/components/site/ui'
import { ThemeToggle } from '@/components/site/ThemeToggle'
import { siteConfig } from '@/lib/constants'

const LINK = 'decoration-ink'

// On every page: where to find Oriol on the left, the mode switch on the
// right. On phones the three links stack and the switch sits level with the
// last one.
export function Footer() {
  return (
    <footer className="flex items-end justify-between gap-6 px-side pb-10 pt-16 text-caption text-muted sm:items-baseline sm:pb-14 sm:pt-24">
      <div className="flex flex-col gap-1 sm:flex-row sm:gap-7">
        <PlainLink href={siteConfig.links.github} className={LINK}>
          GitHub<span aria-hidden="true"> ↗</span>
        </PlainLink>
        <PlainLink href={siteConfig.links.linkedin} className={LINK}>
          LinkedIn<span aria-hidden="true"> ↗</span>
        </PlainLink>
        <PlainLink href={`mailto:${siteConfig.links.email}`} className={LINK}>
          {siteConfig.links.email}
        </PlainLink>
      </div>
      <ThemeToggle />
    </footer>
  )
}
