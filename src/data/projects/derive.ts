import type { Img, Project, Story } from './schema'

// Values a project shows in more than one place, decided once: its card
// image, badge, prizes, facts at a glance and share data. The case study's
// hero and media sections read caseStudy directly (components/case-study).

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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// 'Apr 2026' from '2026-04-18' or '2026-04', and '2021' from '2021'. A
// non-breaking space keeps the month with its year when a card line wraps.
function monthYear(date: string) {
  const [year, month] = date.split('-')
  return month ? `${MONTHS[Number(month) - 1]}\u00a0${year}` : year
}

// When the project was built, as pages show it: 'Apr 2026', or a range with
// an en dash (\u2013) that names a shared year once, like the Work page:
// 'Nov – Dec 2025', 'Dec 2025 – Apr 2026'.
export function dateLabel(p: Pick<Project, 'date' | 'endDate'>) {
  const start = monthYear(p.date)
  if (!p.endDate || monthYear(p.endDate) === start) return start
  const sameYear = p.date.slice(0, 4) === p.endDate.slice(0, 4)
  const from = sameYear ? MONTHS[Number(p.date.slice(5, 7)) - 1] : start
  return `${from} \u2013 ${monthYear(p.endDate)}`
}

// The line under a card's title and on its share image: its first award,
// otherwise its event, then when it was built ('Overall Winner - Voice AI
// Hack London · Apr 2026').
export function badge(p: Project) {
  return [p.caseStudy?.awards?.[0]?.title ?? p.event, dateLabel(p)].filter(Boolean).join(' · ')
}

// Every award on one line, for builds that won more than one prize, then
// when it was built.
export function allAwardsBadge(p: Project) {
  const awards = p.caseStudy?.awards ?? []
  return awards.length > 0 ? [...awards.map((a) => a.title), dateLabel(p)].join(' · ') : badge(p)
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

// The at a glance strip: the event and what it won come from the project, so
// they never disagree with the badge; the rest is the story's own facts.
export function glanceFacts(p: Project, story: Story): Story['facts'] {
  const won = prizes(p)
  const where = eventAndPlace(p)
  return [
    ...(where ? [{ label: 'Event', value: where }] : []),
    ...(won.length > 0 ? [{ label: 'Result', value: won.join(' and ') }] : []),
    ...story.facts,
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
