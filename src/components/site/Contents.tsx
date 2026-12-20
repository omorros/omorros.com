import { DotRow } from '@/components/site/DotRow'
import { homeCounts } from '@/data/counts'

// The site's contents page: one dotted row per part, with how much is inside
// it on the right, like the page numbers of a book. The numbers are counted
// from the data, so they never go stale. Home and the 404 both show it.
export function Contents({ className }: { className?: string }) {
  const counts = homeCounts()
  const rows = [
    { label: 'Projects', href: '/projects', count: counts.projects },
    { label: 'Work', href: '/work', count: counts.work },
    { label: 'Journal', href: '/journal', count: counts.journal },
    { label: 'About', href: '/about', count: counts.about },
  ]

  return (
    <nav aria-label="Contents" className={className}>
      <ul>
        {rows.map((row) => (
          <li key={row.href}>
            <DotRow name={row.label} value={row.count} href={row.href} className="py-[.22em]" />
          </li>
        ))}
      </ul>
    </nav>
  )
}
