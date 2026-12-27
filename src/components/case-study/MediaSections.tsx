import { PhotoRows, pairUp, type RowPhoto } from '@/components/site/PhotoRows'
import { Column, SectionTitle, Wide } from '@/components/site/ui'
import type { Img, Project } from '@/data/projects'
import { imageDimensions } from '@/lib/image-dimensions'
import { DemoVideo } from './DemoVideo'
import { SECTION } from './StoryBody'
import { VideoClip } from './VideoClip'

const sized = (img: Img): RowPhoto => ({ ...img, ...imageDimensions(img.src) })

// A screen capture wider than 16:10 takes the full row. At half width a
// 1600 by 838 capture shrinks to a short strip whose text cannot be read,
// and a white one reads as an empty tile.
const WIDE_SCREEN = 16 / 10
const wideScreen = (s: RowPhoto) => s.width / s.height > WIDE_SCREEN

// A section whose heading sits in the text column and whose media runs the
// 960px column under it.
function MediaSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={SECTION}>
      <Column>
        <SectionTitle enter>{title}</SectionTitle>
      </Column>
      <Wide className="mt-[.7em]">{children}</Wide>
    </section>
  )
}

// Below the body: the demo when it did not lead the page, then event photos,
// then product screens in the gallery. Three photos share one row; anything
// else pairs up, each row at one height, except wide screens, which take a
// row of their own. Every gallery image is a screen capture, so it is framed.
export function MediaSections({ project }: { project: Project }) {
  const cs = project.caseStudy
  const hero = cs.thumbnail
  const photos = (cs.photos ?? []).map(sized)
  const galleryScreens = (cs.screenshots ?? [])
    .filter((s) => s.src !== hero?.src)
    .map((s) => ({ ...sized(s), screen: true }))

  return (
    <>
      {cs.youtubeId && hero && (
        <MediaSection title="Demo">
          <DemoVideo project={project} />
        </MediaSection>
      )}

      {cs.videoUrl && hero && (
        <MediaSection title="Demo">
          <VideoClip project={project} />
        </MediaSection>
      )}

      {photos.length > 0 && (
        <MediaSection title="Photos">
          <PhotoRows rows={photos.length === 3 ? [photos] : pairUp(photos)} gap={32} />
        </MediaSection>
      )}

      {galleryScreens.length > 0 && (
        <MediaSection title="Gallery">
          <PhotoRows rows={pairUp(galleryScreens, wideScreen)} gap={32} />
        </MediaSection>
      )}
    </>
  )
}
