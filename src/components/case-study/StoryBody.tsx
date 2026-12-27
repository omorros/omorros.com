import { FlowDiagram } from '@/components/site/flow-diagram'
import { Linked } from '@/components/site/Linked'
import { Column, SectionTitle, Wide } from '@/components/site/ui'
import type { Story } from '@/data/projects'
import { Walkthrough } from './Walkthrough'

// Sections are set apart by space alone: 64px on phones, 96px from 640px.
export const SECTION = 'mt-16 sm:mt-24'

// The story: why it matters, what it looks like, how it works, the technical
// part (or the decisions, in projects still to move over), a moment from the
// build, and limits only when a reader would not assume them. Team builds
// speak as "we", solo builds as "I", in the headings and in the diagram's key.
// The insight line stays in the data but is not shown.
export function StoryBody({ story }: { story: Story }) {
  const team = Boolean(story.team?.length)
  return (
    <>
      <Column>
        <section className={SECTION}>
          <SectionTitle enter>Why it matters</SectionTitle>
          <p className="mt-[.7em]">
            <Linked text={story.context} />
          </p>
        </section>
      </Column>

      {story.walkthrough && (
        <section className={SECTION}>
          <Column>
            <SectionTitle enter>What it looks like</SectionTitle>
          </Column>
          <Wide width={1120} className="mt-6 sm:mt-10">
            <Walkthrough walkthrough={story.walkthrough} />
          </Wide>
        </section>
      )}

      <Column>

        {/* The diagram breaks out of the text column to its own width. */}
        <section className={SECTION}>
          <SectionTitle enter>How it works</SectionTitle>
          <FlowDiagram flow={story.flow} team={team} narrated={!story.technical} />
          {story.technical && <p className="mt-8 sm:mt-10">{story.technical}</p>}
        </section>

        {story.decisions && (
          <section className={SECTION}>
            <SectionTitle enter>{team ? 'Decisions we made' : 'Decisions I made'}</SectionTitle>
            <ol className="mt-[.7em] space-y-[1.6em]">
              {story.decisions.map((d) => (
                <li key={d.title}>
                  <h3 className="font-medium">{d.title}</h3>
                  <p className="mt-[.35em]">{d.why}</p>
                  {/* The muted colour marks the trade-off, so it needs no label. */}
                  <p className="mt-[.35em] text-muted">{d.tradeoff}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {story.moment && (
          <section className={SECTION}>
            <SectionTitle enter>{story.moment.title}</SectionTitle>
            <p className="mt-[.7em]">{story.moment.text}</p>
          </section>
        )}

        {story.limits && (
          <section className={SECTION}>
            <SectionTitle enter>What it isn’t</SectionTitle>
            <p className="mt-[.7em]">{story.limits}</p>
          </section>
        )}
      </Column>
    </>
  )
}
