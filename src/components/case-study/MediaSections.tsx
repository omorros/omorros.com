import { PhotoRows, pairUp, type RowPhoto } from '@/components/site/PhotoRows'
import { Column, SectionTitle, Wide } from '@/components/site/ui'
import type { Img, Project } from '@/data/projects'
import { imageDimensions } from '@/lib/image-dimensions'
import { DemoVideo } from './DemoVideo'
import { SECTION } from './StoryBody'
import { VideoClip } from './VideoClip'

const sized = (img: Img): RowPhoto => ({ ...img, ...imageDimensions(img.src) })

// A section whose heading sits in the text column and whose media runs the
// 960px column under it.
function MediaSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={SECTION}>
      <Column>
        <SectionTitle>{title}</SectionTitle>
      </Column>
      <Wide className="mt-[.7em]">{children}</Wide>
    </section>
  )
}

// Below the body: the demo when it did not lead the page, then event photos,
// then product screens in the gallery. Three photos share one row; anything
// else pairs up, each row at one height.
export function MediaSections({ project }: { project: Project }) {
  const cs = project.caseStudy
  const hero = cs.thumbnail
  const photos = (cs.photos ?? []).map(sized)
  const galleryScreens = (cs.screenshots ?? []).filter((s) => s.src !== hero?.src).map(sized)

  return (
    <>
      {cs.youtubeId && hero && (
        <MediaSection title="Demo">
          <DemoVideo project={project} />
        </MediaSection>
      )}

      {cs.videoUrl && hero && (
        <MediaSection title="Demo">
          <VideoClip src={cs.videoUrl} poster={cs.videoPoster} />
        </MediaSection>
      )}

      {photos.length > 0 && (
        <MediaSection title="Photos">
          <PhotoRows rows={photos.length === 3 ? [photos] : pairUp(photos)} gap={32} />
        </MediaSection>
      )}

      {galleryScreens.length > 0 && (
        <MediaSection title="Gallery">
          <PhotoRows rows={pairUp(galleryScreens)} gap={32} framed />
        </MediaSection>
      )}
    </>
  )
}
