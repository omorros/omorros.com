export type Section = 'projects' | 'work' | 'journal'

// The first part of each path the running head groups under a section.
// Hackathons are projects built at events, and Open source is part of Work.
const OWNERS = new Map<string, Section>([
  ['projects', 'projects'],
  ['hackathons', 'projects'],
  ['work', 'work'],
  ['open-source', 'work'],
  ['journal', 'journal'],
])

// Which word the running head underlines for a page. Home and About sit
// outside the three sections, so they underline nothing.
export function sectionFor(pathname: string): Section | null {
  return OWNERS.get(pathname.split('/')[1] ?? '') ?? null
}
