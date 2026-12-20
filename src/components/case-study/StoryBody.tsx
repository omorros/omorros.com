import { FlowDiagram } from '@/components/site/flow-diagram'
import { Column, SectionTitle } from '@/components/site/ui'
import type { Story } from '@/data/projects'

// Sections are set apart by space alone: 64px on phones, 96px from 640px.
export const SECTION = 'mt-16 sm:mt-24'

// The story: why it matters, how it works, the decisions, a moment from the
// build, and limits only when a reader would not assume them. Team builds
// speak as "we", solo builds as "I", in the headings and in the diagram's key.
// The insight line stays in the data but is not shown.
export function StoryBody({ story }: { story: Story }) {
  const team = Boolean(story.team?.length)
  return (
    <Column>
      <section className={SECTION}>
        <SectionTitle>Why it matters</SectionTitle>
        <p className="mt-[.7em]">{story.context}</p>
      </section>

      {/* The diagram breaks out of the text column to its own width. */}
      <section className={SECTION}>
        <SectionTitle>How it works</SectionTitle>
        <FlowDiagram flow={story.flow} team={team} />
      </section>

      <section className={SECTION}>
        <SectionTitle>{team ? 'Decisions we made' : 'Decisions I made'}</SectionTitle>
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

      {story.moment && (
        <section className={SECTION}>
          <SectionTitle>{story.moment.title}</SectionTitle>
          <p className="mt-[.7em]">{story.moment.text}</p>
        </section>
      )}

      {story.limits && (
        <section className={SECTION}>
          <SectionTitle>What it isn&apos;t</SectionTitle>
          <p className="mt-[.7em]">{story.limits}</p>
        </section>
      )}
    </Column>
  )
}
