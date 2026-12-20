import { DotRow } from '@/components/site/DotRow'

// The site's contents page: one dotted row per part with its numeral on the
// right, like the chapters of a book. The order reads from who Oriol is, to
// their job, then what they build, then the stories around it. Home and the
// 404 both show it.
//
// A row grows a little under the pointer or keyboard focus, so the page
// answers back. With reduced motion it stays still.
const ROWS = [
  { label: 'About', href: '/about', numeral: 'I' },
  { label: 'Work', href: '/work', numeral: 'II' },
  { label: 'Projects', href: '/projects', numeral: 'III' },
  { label: 'Journal', href: '/journal', numeral: 'IV' },
]

export function Contents({ className }: { className?: string }) {
  return (
    <nav aria-label="Contents" className={className}>
      <ul>
        {ROWS.map((row) => (
          <li key={row.href}>
            <DotRow
              name={row.label}
              value={row.numeral}
              href={row.href}
              className="py-[.22em] transition-transform duration-100 ease-in-out hover:scale-105 hover:no-underline focus-visible:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:focus-visible:scale-100"
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}
