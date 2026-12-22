import { VideoEmbed } from '@/components/site/VideoEmbed'
import type { Project } from '@/data/projects'

// The project's own clip, click to play like the journal's video: its first
// frame with the round play button, and nothing plays until it is pressed.
// Only the diagrams and the BK-Shoot cover move on their own. A clip at the
// top of the page (`priority`) has its poster load at once. Validation makes
// every clip name its poster, so the placeholder is only a fallback.
export function VideoClip({ project, priority = false }: { project: Project; priority?: boolean }) {
  const cs = project.caseStudy
  if (!cs.videoUrl) return null
  return (
    <VideoEmbed
      src={cs.videoUrl}
      poster={cs.videoPoster ?? '/images/card-placeholder.svg'}
      title={`${project.title} demo`}
      priority={priority}
    />
  )
}
