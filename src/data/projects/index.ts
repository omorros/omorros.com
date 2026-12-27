// Every project on the site, one file each, named after its slug. To add one:
// create its file, import it below, and put it in exactly one group. To remove
// one: delete the file and its two lines here. A file left out of every group
// fails the build (check-files.ts), and so does bad data (validate.ts).

import type { Project } from './schema'
import { validateProjects } from './validate'
import hamywayCity from './hamyway-city'
import lantern from './lantern'
import echo from './echo'
import basket from './basket'
import offbabel from './offbabel'
import truevoice from './truevoice'
import wildscan from './wildscan'
import snapshelf from './snapshelf'
import bkShoot from './bk-shoot'
import deepLearningCnnComparison from './deep-learning-cnn-comparison'
import wikipediaScraper from './wikipedia-scraper'
import universityLibrarySystem from './university-library-system'

export type { CaseStudy, Img, Project, Story, Walkthrough, WalkthroughStep } from './schema'
export type { FactCell } from './derive'
export {
  awardLines,
  awardTitle,
  cardImage,
  eventAndPlace,
  eventName,
  factsCells,
  listItem,
  PLACEHOLDER_IMAGE,
  prizeLine,
  prizeLineWhole,
  prizes,
  shareImage,
  winsRanking,
} from './derive'

// The table of contents. The order inside a group is the order on the page.
export const groups = {
  // Big cards on /projects.
  featured: [truevoice, lantern, wildscan, offbabel, snapshelf, bkShoot],
  // Winning builds shown only on /hackathons.
  hackathons: [echo, hamywayCity, basket],
  // Small cards under "More projects" on /projects.
  more: [deepLearningCnnComparison, wikipediaScraper, universityLibrarySystem],
} satisfies Record<string, Project[]>

// Every slug on the site. Linking to a project through projectHref means a
// renamed or removed project fails the type check instead of becoming a 404.
export type Slug = (typeof groups)[keyof typeof groups][number]['slug']

export function projectHref(slug: Slug) {
  return `/projects/${slug}`
}

// /hackathons lists every hackathon build from the first two groups, in order.
export const hackathonProjects = [...groups.featured, ...groups.hackathons].filter(
  (p) => p.category === 'hackathon',
)

// Every project in group order, which is also the order of the next project
// line at the foot of each case study and of the sitemap.
export const projects: Project[] = Object.values(groups).flat()

export function getProjectBySlug(slug: string) {
  return projects.find((p) => p.slug === slug)
}

validateProjects(groups, hackathonProjects)
