import { narrate } from '@/components/site/flow-diagram/narration'
import { journal, type JournalEntry, type JournalPhoto } from '@/data/journal'
import { contact, summary } from '@/data/llms'
import { placeYears, places } from '@/data/places'
import { awardLines, factsCells, projects, type FactCell, type Project } from '@/data/projects'
import { roles, type Role } from '@/data/work'
import { siteConfig } from '@/lib/constants'
import { capitalise, monthYear, rangeLabel, sinceLabel } from '@/lib/format'

// The whole site as one plain text file, served at /llms-full.txt by
// src/app/llms-full.txt/route.ts, so an assistant can read every case study
// and journal story in a single request. /llms.txt is the short index and
// links here, the way documentation sites pair the two files. Everything
// below comes from the same data the pages render, so the file can never say
// something the site does not. Pages that keep their copy in their own
// component (Home, About's introduction, Open Source) are covered by the
// summary's key facts instead.

// A path on the site as a full address, so links still work out of context.
function absolute(path: string) {
  return path.startsWith('/') ? `${siteConfig.url}${path}` : path
}

// Data writes its links as [text](url), which is Markdown already. Links to
// the site's own pages become full addresses.
function linked(text: string) {
  return text.replace(/\]\((\/[^)]*)\)/g, (_, path: string) => `](${absolute(path)})`)
}

// A heading or a label ends without a full stop; a sentence ends with one.
function sentence(text: string) {
  return /[.!?]$/.test(text) ? text : `${text}.`
}

// A role as the Work page shows it: the company, the title and dates, then
// Oriol's sentence. Work with no title has its dates alone.
function role(r: Role) {
  const when = r.end ? rangeLabel(r.start, r.end) : sinceLabel(r.start)
  return [
    `### ${r.company}`,
    r.role ? `${r.role}, ${when}.` : `${capitalise(when)}.`,
    linked(r.body),
    ...(r.more ? [`[${r.more.label}](${absolute(r.more.href)})`] : []),
  ].join('\n\n')
}

function work() {
  return [`## [Work](${absolute('/work')})`, ...roles.map(role)].join('\n\n')
}

function about() {
  return [
    `## [About](${absolute('/about')})`,
    'Where Oriol has lived, newest first:',
    places.map((p) => `- ${p.name}, ${placeYears(p)}`).join('\n'),
  ].join('\n\n')
}

// A fact from the grid under a case study's title, with its link.
function fact(cell: FactCell) {
  if (cell.team) {
    const names = cell.team.map((m) => (m.url ? `[${m.name}](${m.url})` : m.name))
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('')
    return `- ${cell.label}: ${list}`
  }
  return `- ${cell.label}: ${cell.url ? `[${cell.value}](${absolute(cell.url)})` : cell.value}`
}

// The diagram in words, one numbered line per step as the page narrates it,
// for each of its modes.
function howItWorks(p: Project) {
  const flow = p.caseStudy.story.flow
  const modes: (string | null)[] = flow.modes ? Object.keys(flow.modes) : [null]
  return modes
    .map((mode) => {
      const [intro, ...said] = narrate(flow, mode)
      const label = mode ? flow.modes?.[mode]?.label : undefined
      const lines = said.map((s, i) => `${i + 1}. ${s.sentence}${s.detail ? ` (${s.detail})` : ''}`)
      return [label && `**${label}**`, intro.sentence, lines.join('\n')].filter(Boolean).join('\n\n')
    })
    .join('\n\n')
}

// A table as Markdown, with any pipe in a cell escaped.
function table(t: { title: string; headers: string[]; rows: string[][] }) {
  // A header may mark where it breaks on a phone with a soft hyphen, which a
  // table in plain text has no use for.
  const row = (cells: string[]) => `| ${cells.map((c) => c.replaceAll('|', '\\|').replaceAll('\u00ad', '')).join(' | ')} |`
  return [`#### ${t.title}`, [row(t.headers), row(t.headers.map(() => '---')), ...t.rows.map(row)].join('\n')].join(
    '\n\n',
  )
}

// A case study in the order the page tells it: the title, the description
// and the facts, then why it matters, what it looks like, how it works, the
// technical paragraph or the decisions, a moment
// from the build, its limits and its tables.
function caseStudy(p: Project) {
  const cs = p.caseStudy
  const story = cs.story
  const team = Boolean(story.team?.length)
  const facts = [
    ...factsCells(p).map(fact),
    ...(cs.youtubeId ? [`- Demo: [YouTube](https://www.youtube.com/watch?v=${cs.youtubeId})`] : []),
  ]
  // The same lines as under the page's facts grid, so an award the Result
  // fact does not name is named on its own line.
  const awards = awardLines(p)
  return [
    `### [${p.title}](${absolute(`/projects/${p.slug}`)})`,
    sentence(p.description),
    facts.join('\n'),
    ...awards,
    '#### Why it matters',
    linked(story.context),
    ...(story.walkthrough
      ? [
          '#### What it looks like',
          story.walkthrough.steps
            .map((s, i) => `${i + 1}. **${s.title}.** ${s.text}${s.points ? ` On screen: ${s.points.map((pt) => pt.text).join('; ')}.` : ''}`)
            .join('\n'),
        ]
      : []),
    '#### How it works',
    howItWorks(p),
    ...(story.technical ? [story.technical] : []),
    ...(story.decisions
      ? [
          `#### ${team ? 'Decisions we made' : 'Decisions I made'}`,
          ...story.decisions.map((d) => `**${d.title}**\n\n${d.why}\n\nTrade-off: ${d.tradeoff}`),
        ]
      : []),
    ...(story.moment ? [`#### ${story.moment.title}`, story.moment.text] : []),
    ...(story.limits ? ["#### What it isn't", story.limits] : []),
    ...(cs.tables ?? []).map(table),
  ].join('\n\n')
}

// Photo captions carry facts of their own ("86 million video views"), so
// they are kept; photos without one say nothing in text.
function captions(photos: JournalPhoto[] = []) {
  return photos.flatMap((photo) => (photo.caption ? [`Photo: ${photo.caption}`] : []))
}

// A story in the order the page tells it.
function story(e: JournalEntry) {
  return [
    `### [${e.title}](${absolute(`/journal/${e.slug}`)})`,
    `Published ${monthYear(e.published)}.`,
    ...(e.tagline ? [e.tagline] : []),
    ...e.body.map(linked),
    ...captions(e.photos),
    ...(e.bodyAfter ?? []).map(linked),
    ...captions(e.photosAfter),
    ...(e.photosAfterCaption ? [`Photos: ${e.photosAfterCaption}`] : []),
  ].join('\n\n')
}

export function llmsFullTxt() {
  const text = [
    summary().trimEnd(),
    `This file holds the full text of every case study and journal story on ${siteConfig.url}, with the work history, generated from the same data as the pages. The short index is ${absolute('/llms.txt')}.`,
    work(),
    about(),
    `## [Projects](${absolute('/projects')})`,
    `The hackathon builds and their prizes also have a page of their own: ${absolute('/hackathons')}.`,
    ...projects.map(caseStudy),
    `## [Journal](${absolute('/journal')})`,
    ...journal.map(story),
    contact().trimEnd(),
  ].join('\n\n')
  // Pages keep a month with its year, or a number with its unit, with a
  // non-breaking space. Plain text has no line breaks to guard, so they read
  // as ordinary spaces here.
  return `${text.replaceAll(' ', ' ')}\n`
}
