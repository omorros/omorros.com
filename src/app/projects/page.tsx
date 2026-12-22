import { A, Column, Muted, PageTitle, Wide } from '@/components/site/ui'
import { CardVideo } from '@/components/site/CardVideo'
import { DotRow } from '@/components/site/DotRow'
import { JsonLd } from '@/components/site/JsonLd'
import { Plate, PlateImage } from '@/components/site/Plate'
import { winsHeading, winsYears } from '@/data/hackathons'
import {
  cardImage,
  groups,
  hackathonProjects,
  listItem,
  prizeLineWhole,
  projectHref,
  winsRanking,
  type Project,
} from '@/data/projects'
import { rangeLabel } from '@/lib/format'
import { createPageMetadata } from '@/lib/metadata'
import { getCollectionJsonLd } from '@/lib/structured-data'

const description =
  'Personal projects and award-winning hackathon builds by Oriol Morros, each with a case study of how it works and the decisions behind it.'

export const metadata = createPageMetadata({
  title: 'Projects',
  description,
  path: '/projects',
})

// Search engines get every project the page links to, once each, in the
// order the page first shows it: the plates, then the wins that have no plate
// here, then the more projects list. The wins rows link every hackathon build,
// so the list would otherwise leave out builds a reader can open from here.
const listed = [...new Set([...groups.featured, ...winsRanking(hackathonProjects), ...groups.more])]

const projectsJsonLd = getCollectionJsonLd({
  name: 'Projects by Oriol Morros',
  description,
  path: '/projects',
  itemType: 'SoftwareSourceCode',
  items: listed.map(listItem),
})

// Two plates across the 960px column from 640px up, one full width below.
const PLATE_SIZES = '(min-width: 1024px) 460px, (min-width: 640px) calc(50vw - 44px), calc(100vw - 48px)'

// The photo of a plate, or its clip when the project has one.
function PlateMedia({ project: p, priority }: { project: Project; priority: boolean }) {
  const image = cardImage(p)
  if (p.caseStudy.cardVideo) {
    return (
      <CardVideo
        src={p.caseStudy.cardVideo}
        poster={image}
        end={p.caseStudy.cardVideoEnd}
        sizes={PLATE_SIZES}
        focus={p.caseStudy.cardFocus}
      />
    )
  }
  return (
    <PlateImage
      src={image.src}
      alt={image.alt}
      aspect="3/2"
      sizes={PLATE_SIZES}
      focus={p.caseStudy.cardFocus}
      priority={priority}
      screen={image.screen}
    />
  )
}

export default function ProjectsPage() {
  const wins = winsRanking(hackathonProjects)

  return (
    <main>
      <JsonLd data={projectsJsonLd} />

      <Column className="mt-16 sm:mt-[110px]">
        <PageTitle>Projects</PageTitle>
        <p className="mt-[.8em]">
          I never really stop building. Most of these start as problems from
          my own life, like <A href={projectHref('snapshelf')}>SnapShelf</A>, or
          small automations that make it a little easier. A lot of them I
          build to learn new tools, concepts, and approaches.
        </p>
        <p className="mt-[.8em]">
          Others come from hackathon weekends around London, where I go to
          learn, try new tools, network, and meet new people. Some of them
          ended in wins, and you can see every one on my{' '}
          <A href="/hackathons">hackathons page</A>.
        </p>
      </Column>

      {/* The first row is on screen when the page opens, so those two
          photos load straight away. BK-Shoot's clip is the last plate and
          waits until it is scrolled to. */}
      <Wide className="mt-11 grid grid-cols-1 gap-y-11 sm:mt-[70px] sm:grid-cols-2 sm:gap-x-10 sm:gap-y-14">
        {groups.featured.map((p, i) => (
          <Plate key={p.slug} href={projectHref(p.slug)} media={<PlateMedia project={p} priority={i < 2} />}>
            <DotRow
              name={<span className="plate-name">{p.title}</span>}
              value={rangeLabel(p.date, p.endDate)}
              className="py-[.22em]"
            />
            <Muted className="mt-[2px]">{p.description}</Muted>
          </Plate>
        ))}
      </Wide>

      <Column className="mt-[72px] sm:mt-[110px]">
        <section aria-labelledby="wins">
          {/* On a phone the heading takes two lines, so they are balanced
              rather than leaving one word on the second. */}
          <h2 id="wins" className="text-balance text-display font-normal tracking-[-.005em]">
            {winsHeading()}
          </h2>
          <Muted className="mt-[.8em]">{winsYears()}</Muted>
          {/* On phones a long prize goes under the name instead of
              squeezing the dots, so the leader is dropped there. */}
          <ul className="mt-[1.1em] max-sm:[&_.dot-leader]:hidden max-sm:[&_.dot-row]:block max-sm:[&_.dot-tail]:block max-sm:[&_.dot-value]:whitespace-normal max-sm:[&>li+li]:mt-[.35em]">
            {wins.map((p) => (
              <li key={p.slug}>
                <DotRow name={p.title} value={prizeLineWhole(p)} href={`/projects/${p.slug}`} className="py-[.22em]" />
              </li>
            ))}
          </ul>
        </section>
      </Column>

      <Column className="mt-[72px] sm:mt-[110px]">
        <section aria-labelledby="more">
          <h2 id="more" className="text-body font-medium">
            More projects
          </h2>
          <ul className="mt-[1.1em] [&>li+li]:mt-[.9em]">
            {groups.more.map((p) => (
              <li key={p.slug}>
                <DotRow
                  name={p.title}
                  value={rangeLabel(p.date, p.endDate)}
                  href={projectHref(p.slug)}
                  className="py-[.22em]"
                />
                <Muted className="text-caption">{p.description}</Muted>
              </li>
            ))}
          </ul>
        </section>
      </Column>
    </main>
  )
}
