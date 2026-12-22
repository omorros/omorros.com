import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hackathonProjects, prizeLine, prizeLineWhole, winsRanking, type Project } from '../../src/data/projects/index.ts'
import { hackathonsLead, winsHeading, winsYears } from '../../src/data/hackathons.ts'

// The hackathon wins as /projects and /hackathons tell them: in what order,
// how each prize reads, and the sentences counted from them.

const win = (title: string, date: string, prizes: string[], event = 'Hack · London') =>
  ({
    slug: title.toLowerCase(),
    title,
    date,
    event,
    category: 'hackathon',
    caseStudy: { awards: [{ title: prizes.join(' and '), description: '', prizes }] },
  }) as unknown as Project

const titles = (list: Project[]) => list.map((p) => p.title)
const named = (title: string) => hackathonProjects.find((p) => p.title === title)!

test('the wins run overall first, then tracks, then public votes', () => {
  assert.deepEqual(titles(winsRanking(hackathonProjects)), [
    'Lantern',
    'TrueVoice',
    'WILDSCAN',
    'OffBabel',
    'Echo',
    'Basket',
    'Hamyway City',
  ])
})

test('a better prize outranks more prizes and a newer date', () => {
  const vote = win('Vote', '2026-10-10', ['People’s Choice'])
  const tracks = win('Tracks', '2026-09-01', ['Cosine Track Winner', 'EXO Labs Track Winner'])
  const overall = win('Overall', '2026-01-01', ['Overall Winner'])
  assert.deepEqual(titles(winsRanking([vote, tracks, overall])), ['Overall', 'Tracks', 'Vote'])
})

test('within a tier, more prizes come first, then the newest', () => {
  const older = win('Older', '2026-03-30', ['Overall Winner'])
  const newer = win('Newer', '2026-04-18', ['Overall Winner'])
  const double = win('Double', '2026-01-01', ['Overall Winner', 'Best Use of fal'])
  assert.deepEqual(titles(winsRanking([older, newer, double])), ['Double', 'Newer', 'Older'])
})

test('ranking leaves the list it was given in its own order', () => {
  const list = [win('B', '2026-01-01', ['Track Winner']), win('A', '2026-01-01', ['Overall Winner'])]
  winsRanking(list)
  assert.deepEqual(titles(list), ['B', 'A'])
})

test('prizes are joined with "and", and a shared track ending is said once', () => {
  assert.equal(prizeLine(named('Lantern')), 'Overall Winner and Best Use of fal')
  assert.equal(prizeLine(named('OffBabel')), 'Cosine Track Winner and EXO Labs Track Winner')
  assert.equal(prizeLineWhole(named('OffBabel')), 'Cosine\u00a0Track\u00a0Winner and EXO\u00a0Labs\u00a0Track\u00a0Winner')
  assert.equal(prizeLine(named('Basket')), 'Track Winner')
  assert.equal(prizeLine(named('Hamyway City')), 'People’s Choice')
  assert.equal(prizeLine(win('Mixed', '2026-01-01', ['Cosine Track Winner', 'Best Use of fal'])), 'Cosine Track Winner and Best Use of fal')
  assert.equal(prizeLine(win('None', '2026-01-01', [])), '')
})

test('the wins heading and lead are counted from the data', () => {
  assert.equal(winsHeading(), 'Nine wins at seven hackathons')
  assert.equal(winsYears(), 'All of them in 2026.')
  assert.equal(hackathonsLead(), 'Nine wins at seven hackathons in London, all in 2026.')
})

test('one win reads in the singular, and two builds at one event count it once', () => {
  assert.equal(winsHeading([win('Solo', '2026-04-18', ['Overall Winner'])]), 'One win at one hackathon')
  const twins = [win('A', '2026-04-18', ['Overall Winner']), win('B', '2026-04-18', ['Track Winner'])]
  assert.equal(winsHeading(twins), 'Two wins at one hackathon')
})

test('wins over several years name the first and the last', () => {
  const list = [win('A', '2027-02-01', ['Overall Winner']), win('B', '2026-04-18', ['Track Winner'])]
  assert.equal(winsYears(list), 'Between 2026 and 2027.')
  assert.equal(hackathonsLead(list), 'Two wins at two hackathons in London, between 2026 and 2027.')
})

test('wins in more than one city leave the city out', () => {
  const list = [win('A', '2026-04-18', ['Overall Winner']), win('B', '2026-05-01', ['Track Winner'], 'Hack · Manchester')]
  assert.equal(hackathonsLead(list), 'Two wins at two hackathons, all in 2026.')
})
