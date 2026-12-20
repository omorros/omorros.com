import { hackathonProjects, prizes, type Project } from '@/data/projects'
import { capitalise, numberWord } from '@/lib/format'

// The hackathon record, derived from the project files: one entry per prize,
// in /hackathons order. Lantern and OffBabel each won two.
export const HACKATHON_PRIZES = hackathonProjects.flatMap((p) =>
  prizes(p).map((award) => ({ award, project: p.title })),
)

export type HackathonPrize = (typeof HACKATHON_PRIZES)[number]

export const HACKATHON_WINS = HACKATHON_PRIZES.length

// Distinct events, so two builds from one hackathon would still count once.
// Validation makes every build write its event as 'Name · Place'; the year
// tells one edition of an event from the next.
function eventCount(list: Project[]) {
  return new Set(list.map((p) => `${p.event} ${p.date.slice(0, 4)}`)).size
}

export const HACKATHON_COUNT = eventCount(hackathonProjects)

// The sentences below take the list so tests can try other records. The
// pages call them with no argument, which means every hackathon build.

// 'nine wins', 'one win'.
function counted(n: number, one: string, many: string) {
  return `${numberWord(n)} ${n === 1 ? one : many}`
}

// The years with a win, oldest first.
function years(list: Project[]) {
  return [...new Set(list.map((p) => p.date.slice(0, 4)))].sort()
}

// ' in London' when every event was in the same city, otherwise nothing: the
// sentence stays true without it.
function city(list: Project[]) {
  const places = new Set(list.map((p) => p.event?.split(' \u00b7 ')[1]))
  const [only] = places
  return places.size === 1 && only ? ` in ${only}` : ''
}

// The wins heading on /projects: 'Nine wins at seven hackathons'.
export function winsHeading(list: Project[] = hackathonProjects): string {
  const wins = list.reduce((n, p) => n + prizes(p).length, 0)
  return capitalise(`${counted(wins, 'win', 'wins')} at ${counted(eventCount(list), 'hackathon', 'hackathons')}`)
}

// The line under that heading: 'All of them in 2026.', or 'Between 2026 and
// 2027.' once the wins span more than one year.
export function winsYears(list: Project[] = hackathonProjects): string {
  const ys = years(list)
  return ys.length === 1 ? `All of them in ${ys[0]}.` : `Between ${ys[0]} and ${ys[ys.length - 1]}.`
}

// The opening line of /hackathons: 'Nine wins at seven hackathons in London,
// all in 2026.'
export function hackathonsLead(list: Project[] = hackathonProjects): string {
  const ys = years(list)
  const when = ys.length === 1 ? `all in ${ys[0]}` : `between ${ys[0]} and ${ys[ys.length - 1]}`
  return `${winsHeading(list)}${city(list)}, ${when}.`
}
