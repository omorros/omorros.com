import { oneLine, rangeLabel } from '@/lib/format'
import type { Img, Project } from './schema'

// Values a project shows in more than one place, decided once: its card
// image, prizes and the order of the wins, the facts grid and share data. The
// case study's hero and media sections read caseStudy directly
// (components/case-study).

export const PLACEHOLDER_IMAGE = '/images/card-placeholder.svg'

// The image that stands for the project in search results and share data.
export function shareImage(p: Project): Img | undefined {
  return p.caseStudy.thumbnail ?? p.caseStudy.cardImage ?? p.caseStudy.screenshots?.[0]
}

// The image on its card, which prefers the card photo over the hero.
export function cardImage(p: Project): Img {
  return (
    p.caseStudy.cardImage ??
    p.caseStudy.thumbnail ??
    p.caseStudy.screenshots?.[0] ?? { src: PLACEHOLDER_IMAGE, alt: p.title }
  )
}

// Every prize the project won, across its awards.
export function prizes(p: Project) {
  return (p.caseStudy.awards ?? []).flatMap((a) => a.prizes ?? [])
}

// The event's name without its place ('Voice AI Hack').
export function eventName(p: Project) {
  return p.event?.split(' \u00b7 ')[0]
}

// The event's name and place ('Voice AI Hack, London').
export function eventAndPlace(p: Project) {
  if (!p.event) return undefined
  const [name, where] = p.event.split(' \u00b7 ')
  return `${name}, ${where}`
}

// Every prize on one line, joined with 'and': 'Overall Winner and Best Use of
// fal'. Each prize keeps its own name, so two track wins read as two:
// 'Cosine Track Winner and EXO Labs Track Winner'. Empty when the project won
// nothing.
export function prizeLine(p: Project): string {
  return prizes(p).join(' and ')
}

// The prize line as the listing pages print it, each prize on one line, so a
// narrow screen breaks between two prizes and never inside one ('EXO Labs
// Track / Winner').
export function prizeLineWhole(p: Project): string {
  return prizes(p).map(oneLine).join(' and ')
}

// Overall wins first, then track wins, then the rest, such as a public vote.
function tier(p: Project) {
  const won = prizes(p)
  if (won.some((w) => w.includes('Overall'))) return 0
  if (won.some((w) => w.includes('Track Winner'))) return 1
  return 2
}

// The order the wins are listed in on /projects and /hackathons: by tier,
// then more prizes first, then the newest. Worked out from the prizes, never
// typed, so a new win finds its own place. Returns a new list.
export function winsRanking(list: Project[]): Project[] {
  const newer = (a: Project, b: Project) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)
  return [...list].sort((a, b) => tier(a) - tier(b) || prizes(b).length - prizes(a).length || newer(a, b))
}

// One cell in a case study's facts grid. A url links the value.
export interface FactCell {
  label: string
  value: string
  url?: string
  // Only on the Team cell: each teammate, so their names can link one by one.
  // value holds the same names as plain text.
  team?: { name: string; url?: string }[]
  // Only on a Result cell with more than one prize: each prize, so the grid
  // can give each its own line and two wins read as two. value holds the same
  // prizes joined with 'and'.
  prizes?: string[]
}

// Names as a sentence lists them: 'Bill', 'Joan and Indigo', 'Ana, Ben and Cai'.
function nameList(people: { name: string }[]) {
  const names = people.map((m) => m.name)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join('')
}

type Award = NonNullable<Project['caseStudy']['awards']>[number]

// An award's title as the page prints it. Titles keep the ' - ' between the
// prize and where it was given, which reads as a dash, so it prints as a
// comma: 'Honourable Mention, 12th Planter de Sondeigs i Experiments'.
export function awardTitle(a: Award): string {
  return a.title.replaceAll(' - ', ', ')
}

// What a project won, for the Result cell: its prizes when it won any at a
// hackathon, otherwise the title of its first award, so a school prize or a
// grade still shows ('Distinction Grade (80%)'). Only the first, because a
// cell holding two long titles runs to five lines; the others are named in
// the lines under the grid (awardLines). Empty when it has no awards.
function result(p: Project): string {
  const first = p.caseStudy.awards?.[0]
  return prizeLine(p) || (first ? awardTitle(first) : '')
}

// The muted lines under the facts grid, one per award that describes itself.
// The first award, and every prize, is already named in the Result cell, so
// its line is the description alone. A further award with no prizes is named
// nowhere else, so its line starts with its title: 'Young Photonics
// Congress, ICFO: Took part with BK-Shoot on 12 April 2021 and received the
// congress diploma.'
export function awardLines(p: Project): string[] {
  return (p.caseStudy.awards ?? []).flatMap((a, i) => {
    if (!a.description) return []
    if (i === 0 || a.prizes?.length) return [a.description]
    return [`${awardTitle(a)}: ${a.description}`]
  })
}

// The facts grid under a case study's title, in order, each only when the
// project has it: the event, when it was built, what it won, the team, the
// story's own facts, then the code, the report and the dataset. The dataset
// is left out when one of the story's facts already links to it, as
// SnapShelf's test set does, so the grid never shows the same link twice.
export function factsCells(p: Project): FactCell[] {
  const cs = p.caseStudy
  const where = eventAndPlace(p)
  const won = result(p)
  const team = cs.story.team
  const dataset = cs.dataset && !cs.story.facts.some((f) => f.url === cs.dataset?.url) ? cs.dataset : undefined
  return [
    ...(where ? [{ label: 'Event', value: where }] : []),
    { label: 'When', value: rangeLabel(p.date, p.endDate) },
    ...(won ? [{ label: 'Result', value: won, ...(prizes(p).length > 1 && { prizes: prizes(p) }) }] : []),
    ...(team && team.length > 0 ? [{ label: 'Team', value: nameList(team), team }] : []),
    ...cs.story.facts,
    ...(p.link ? [{ label: 'Code', value: 'GitHub', url: p.link }] : []),
    ...(cs.reportUrl ? [{ label: 'Report', value: 'Read the report', url: cs.reportUrl }] : []),
    ...(dataset ? [{ label: 'Data', value: dataset.label, url: dataset.url }] : []),
  ]
}

// One entry in a page's list of projects for search engines.
export function listItem(p: Project) {
  return {
    name: p.title,
    description: p.description,
    path: `/projects/${p.slug}`,
    image: shareImage(p)?.src,
  }
}
