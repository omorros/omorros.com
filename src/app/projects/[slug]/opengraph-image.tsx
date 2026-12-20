import { ImageResponse } from 'next/og'
import { projects } from '@/data/projects'
import { ogFonts } from '@/lib/og-fonts'
import { ShareCard } from '@/lib/share-card'

export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'

// Drawn at build time for every project, like the project pages. Any other
// slug is a 404 rather than a generic card.
export const dynamicParams = false

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }))
}

// The project's card: its title and its one sentence description, in the
// same layout as the site card.
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const project = projects.find((p) => p.slug === slug)

  return new ImageResponse(
    <ShareCard title={project?.title ?? 'Projects'} line={project?.description} />,
    {
      ...size,
      fonts: await ogFonts(),
    },
  )
}
