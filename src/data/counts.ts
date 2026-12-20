import { projects } from '@/data/projects'
import { journal } from '@/data/journal'
import { places } from '@/data/places'
import { roles } from '@/data/work'

// The numbers beside Home's rows (and the 404's), counted from the data at
// build time so they never go stale: every project across all groups, the
// roles on Work, the journal stories and the places on About. Its own file, so
// none of those data files has to import another.
export function homeCounts(): { projects: number; work: number; journal: number; about: number } {
  return {
    projects: projects.length,
    work: roles.length,
    journal: journal.length,
    about: places.length,
  }
}
