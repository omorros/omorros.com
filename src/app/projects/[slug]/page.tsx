import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import {
  CaseStudyHeader,
  DataTables,
  HeroMedia,
  MediaSections,
  ProjectPager,
  StoryBody,
} from '@/components/case-study'
import { JsonLd } from '@/components/site/JsonLd'
import { A, Column } from '@/components/site/ui'
import { getProjectBySlug, projects } from '@/data/projects'
import { fileProblems } from '@/data/projects/check-files'
import { createPageMetadata } from '@/lib/metadata'
import { getProjectJsonLd } from '@/lib/structured-data'

interface PageProps {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  const problems = fileProblems(projects)
  if (problems.length > 0) throw new Error(`Project files have ${problems.length} problem(s):\n- ${problems.join('\n- ')}`)
  return projects.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const project = getProjectBySlug(slug)
  if (!project) notFound()
  return createPageMetadata({
    title: project.title,
    description: project.description,
    path: `/projects/${project.slug}`,
    image: `/projects/${project.slug}/opengraph-image`,
    imageAlt: `Browser-style project preview for ${project.title} by Oriol Morros`,
  })
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params
  const project = getProjectBySlug(slug)
  if (!project) notFound()
  const cs = project.caseStudy
  // The next project in the site's order, the last one wrapping to the first.
  const next = projects[(projects.indexOf(project) + 1) % projects.length]

  return (
    <main className="pt-16 sm:pt-[110px]">
      <JsonLd data={getProjectJsonLd(project)} />
      <Column>
        <CaseStudyHeader project={project} />
      </Column>
      <HeroMedia project={project} />
      <StoryBody story={cs.story} />
      <MediaSections project={project} />
      {cs.tables && <DataTables tables={cs.tables} />}

      <Column className="mt-16 sm:mt-24">
        {project.link && (
          <p className="mb-12 sm:mb-16">
            The full engineering is on <A href={project.link}>GitHub</A>.
          </p>
        )}
        <ProjectPager next={next} />
      </Column>
    </main>
  )
}
