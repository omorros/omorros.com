import Image from 'next/image'
import { Wide } from '@/components/site/ui'
import type { Project } from '@/data/projects'
import { imageDimensions } from '@/lib/image-dimensions'
import { DemoVideo } from './DemoVideo'
import { VideoClip } from './VideoClip'

// The top of the page, in the 960px column: the hero image, otherwise the
// YouTube demo, otherwise the video clip.
export function HeroMedia({ project }: { project: Project }) {
  const cs = project.caseStudy
  let media: React.ReactNode = null
  if (cs.thumbnail) {
    media = (
      <Image
        src={cs.thumbnail.src}
        alt={cs.thumbnail.alt}
        {...imageDimensions(cs.thumbnail.src)}
        preload
        fetchPriority="high"
        quality={90}
        sizes="(min-width: 1008px) 960px, calc(100vw - 48px)"
        className="block h-auto w-full rounded-[2px] bg-well"
      />
    )
  } else if (cs.youtubeId) {
    media = <DemoVideo project={project} />
  } else if (cs.videoUrl) {
    media = <VideoClip src={cs.videoUrl} poster={cs.videoPoster} priority />
  }
  if (!media) return null
  return <Wide className="mt-11 sm:mt-16">{media}</Wide>
}
