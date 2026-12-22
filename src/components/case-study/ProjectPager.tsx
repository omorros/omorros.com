import { PlainLink } from '@/components/site/ui'
import type { Project } from '@/data/projects'

// The last line of a case study: the next project in the site's order. The
// page wraps the last project round to the first, so there is always one.
export function ProjectPager({ next }: { next: Project }) {
  return (
    <p className="text-caption text-muted">
      Next project:{' '}
      <PlainLink href={`/projects/${next.slug}`} className="text-ink">
        {next.title}
      </PlainLink>
    </p>
  )
}
