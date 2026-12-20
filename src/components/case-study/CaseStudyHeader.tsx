import { A, DisplayTitle } from '@/components/site/ui'
import { factsCells, type FactCell, type Project } from '@/data/projects'

// The same underline as A, for links that always open in a new tab, such as
// a report kept on this site.
const LINK =
  'underline decoration-under decoration-1 underline-offset-[.2em] transition-[text-decoration-color] duration-150 hover:decoration-ink'

// A cell's value: plain text, the team with each name linked where it has a
// link, or one link that opens in a new tab, marked with an arrow.
function FactValue({ cell }: { cell: FactCell }) {
  if (cell.team) {
    const last = cell.team.length - 1
    return cell.team.map((m, i) => (
      <span key={m.name}>
        {i > 0 && (i === last ? ' and ' : ', ')}
        {m.url ? <A href={m.url}>{m.name}</A> : m.name}
      </span>
    ))
  }
  if (cell.url) {
    // The last word and the arrow never part, so the arrow cannot end up
    // alone on a line.
    const cut = cell.value.lastIndexOf(' ') + 1
    return (
      <a href={cell.url} target="_blank" rel="noopener noreferrer" className={LINK}>
        {cell.value.slice(0, cut)}
        <span className="whitespace-nowrap">
          {cell.value.slice(cut)}
          {/* Inline-block keeps the underline off the arrow. */}
          <span aria-hidden="true" className="ml-[.25em] inline-block">
            ↗
          </span>
        </span>
      </a>
    )
  }
  return cell.value
}

// The title, the description, then the facts in a grid: three across from
// 640px and two on phones, each a muted label over its value. Under the grid,
// a muted line for each award that describes itself.
export function CaseStudyHeader({ project }: { project: Project }) {
  const awards = (project.caseStudy.awards ?? []).filter((a) => a.description)

  return (
    <header>
      <DisplayTitle>{project.title}</DisplayTitle>
      <p className="mt-[.5em]">{project.description}</p>

      <dl className="mt-[1.5em] grid grid-cols-2 gap-x-5 gap-y-3 text-caption sm:grid-cols-3 sm:gap-x-7 sm:gap-y-3.5">
        {factsCells(project).map((cell) => (
          <div key={cell.label}>
            <dt className="text-muted">{cell.label}</dt>
            <dd>
              <FactValue cell={cell} />
            </dd>
          </div>
        ))}
      </dl>

      {awards.length > 0 && (
        <div className="mt-5 space-y-1 text-caption text-muted">
          {awards.map((a) => (
            <p key={a.title}>{a.description}</p>
          ))}
        </div>
      )}
    </header>
  )
}
