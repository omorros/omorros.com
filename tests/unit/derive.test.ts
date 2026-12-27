import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLACEHOLDER_IMAGE, awardLines, awardTitle, cardImage, eventName, factsCells, shareImage } from '../../src/data/projects/derive.ts'
import type { Project } from '../../src/data/projects/schema.ts'
import truevoice from '../../src/data/projects/truevoice.ts'
import lantern from '../../src/data/projects/lantern.ts'
import snapshelf from '../../src/data/projects/snapshelf.ts'
import universityLibrarySystem from '../../src/data/projects/university-library-system.ts'
import bkShoot from '../../src/data/projects/bk-shoot.ts'
import offbabel from '../../src/data/projects/offbabel.ts'

// Which image a project shows when it has some of them but not all, and the
// cells of its facts grid.

const shot = { src: '/shot.jpg', alt: 'shot' }
const thumb = { src: '/thumb.jpg', alt: 'thumb' }
const card = { src: '/card.jpg', alt: 'card' }

const project = (caseStudy: object, extra: object = {}) =>
  ({ slug: 'p', title: 'P', caseStudy, ...extra }) as unknown as Project

test('the share image prefers the thumbnail, then the card image, then the first screenshot', () => {
  assert.equal(shareImage(project({ thumbnail: thumb, cardImage: card, screenshots: [shot] })), thumb)
  assert.equal(shareImage(project({ cardImage: card, screenshots: [shot] })), card)
  assert.equal(shareImage(project({ screenshots: [shot] })), shot)
  assert.equal(shareImage(project({})), undefined)
})

test('the card prefers the card image, then the thumbnail, then the first screenshot', () => {
  assert.equal(cardImage(project({ thumbnail: thumb, cardImage: card, screenshots: [shot] })), card)
  assert.equal(cardImage(project({ thumbnail: thumb, screenshots: [shot] })), thumb)
  assert.equal(cardImage(project({ screenshots: [shot] })), shot)
})

test('a card with no images shows the placeholder, described by the title', () => {
  assert.deepEqual(cardImage(project({})), { src: PLACEHOLDER_IMAGE, alt: 'P' })
})

test("the event's name leaves out its place", () => {
  assert.equal(eventName(truevoice), 'Voice AI Hack')
  assert.equal(eventName(lantern), '{Tech: Europe} \u00d7 VEED Hackathon')
  assert.equal(eventName(project({})), undefined)
})

test('the facts grid runs event, when, result, team, the story facts, then code', () => {
  assert.deepEqual(factsCells(truevoice).map((c) => c.label), ['Event', 'When', 'Result', 'Team', 'Stack', 'Code'])
  assert.deepEqual(factsCells(truevoice), [
    { label: 'Event', value: 'Voice AI Hack, London' },
    { label: 'When', value: 'April\u00a02026' },
    { label: 'Result', value: 'Overall Winner' },
    { label: 'Team', value: 'Indigo Luksch and Joan Torres Gordo', team: truevoice.caseStudy.story.team },
    { label: 'Stack', value: 'Python, FastAPI, WebRTC, Next.js, Claude' },
    { label: 'Code', value: 'GitHub', url: 'https://github.com/omorros/TrueVoice' },
  ])
})

test('the result names the prizes when there are any', () => {
  const awards = [
    { title: 'Overall Winner - Hack', description: '', prizes: ['Overall Winner'] },
    { title: 'Best Use of fal', description: '', prizes: ['Best Use of fal'] },
  ]
  const won = project({ story: { facts: [] }, awards }, { date: '2026-04' })
  assert.equal(factsCells(won).find((c) => c.label === 'Result')?.value, 'Overall Winner and Best Use of fal')
  assert.deepEqual(factsCells(won).find((c) => c.label === 'Result')?.prizes, ['Overall Winner', 'Best Use of fal'])
  assert.equal(factsCells(truevoice).find((c) => c.label === 'Result')?.prizes, undefined)
})

test('with no prizes, the result names the first award only, its dash printed as a comma', () => {
  assert.equal(
    factsCells(bkShoot).find((c) => c.label === 'Result')?.value,
    'Honourable Mention, 12th Planter de Sondeigs i Experiments',
  )
  assert.equal(factsCells(universityLibrarySystem).find((c) => c.label === 'Result')?.value, 'Distinction Grade (80%)')
  const none = project({ story: { facts: [] } }, { date: '2026-04' })
  assert.equal(factsCells(none).find((c) => c.label === 'Result'), undefined)
})

test("an award's title prints its dash as a comma", () => {
  assert.equal(awardTitle({ title: 'Young Photonics Congress - ICFO', description: '' }), 'Young Photonics Congress, ICFO')
  assert.equal(awardTitle({ title: 'Distinction Grade (80%)', description: '' }), 'Distinction Grade (80%)')
})

test('under the grid, the first award is its description and a further award without prizes is named first', () => {
  assert.deepEqual(awardLines(bkShoot), [
    'Menci\u00f3 4 in the 3rd and 4th ESO category on 28 May 2021, \u201cfor combining statistics, Big Data, artificial intelligence and programming with sport\u201d.',
    'Young Photonics Congress, ICFO: Took part with BK-Shoot on 12 April 2021 and received the congress diploma.',
  ])
  assert.deepEqual(awardLines(universityLibrarySystem), ['Marked at 80 percent, a First-Class grade.'])
})

test('hackathon awards with prizes keep their description alone, however many there are', () => {
  assert.deepEqual(
    awardLines(lantern),
    (lantern.caseStudy.awards ?? []).map((a) => a.description),
  )
  assert.deepEqual(awardLines(offbabel), ['OffBabel won two of the event\u2019s tracks, Cosine and EXO Labs. We built parts of it with Cosine and ran the LLM on EXO.'])
  const won = project({
    awards: [
      { title: 'Overall Winner - Hack', description: 'First place.', prizes: ['Overall Winner'] },
      { title: 'Best Use of fal', description: 'Best use of fal.', prizes: ['Best Use of fal'] },
      { title: 'Finalist', description: '' },
    ],
  })
  assert.deepEqual(awardLines(won), ['First place.', 'Best use of fal.'])
})

test('the facts grid ends with the report and the dataset, when a project has them', () => {
  assert.deepEqual(factsCells(snapshelf).map((c) => c.label), ['When', 'Stack', 'Research', 'Training data', 'Test set', 'Code'])
  assert.deepEqual(factsCells(universityLibrarySystem).map((c) => c.label), ['When', 'Result', 'Stack', 'Module', 'Tests', 'Code', 'Report'])
  const solo = project(
    {
      story: { facts: [{ label: 'Stack', value: 'Java' }] },
      reportUrl: '/r.pdf',
      dataset: { label: 'View the test set on Hugging Face', url: 'https://huggingface.co/x' },
    },
    { link: 'https://github.com/x', date: '2025-11', endDate: '2025-12' },
  )
  assert.deepEqual(factsCells(solo), [
    { label: 'When', value: 'November to December\u00a02025' },
    { label: 'Stack', value: 'Java' },
    { label: 'Code', value: 'GitHub', url: 'https://github.com/x' },
    { label: 'Report', value: 'Read the report', url: '/r.pdf' },
    { label: 'Data', value: 'View the test set on Hugging Face', url: 'https://huggingface.co/x' },
  ])
})

test('the facts grid leaves out the dataset when a story fact already links to it', () => {
  const url = 'https://huggingface.co/x'
  const linked = project(
    {
      story: { facts: [{ label: 'Test set', value: '120 photos, on Hugging Face', url }] },
      dataset: { label: 'View the test set on Hugging Face', url },
    },
    { date: '2025-12' },
  )
  assert.deepEqual(factsCells(linked).map((c) => c.label), ['When', 'Test set'])
  assert.equal(factsCells(linked).filter((c) => c.url === url).length, 1)
  const elsewhere = project(
    {
      story: { facts: [{ label: 'Test set', value: '120 photos', url: 'https://example.com/other' }] },
      dataset: { label: 'View the test set on Hugging Face', url },
    },
    { date: '2025-12' },
  )
  assert.deepEqual(factsCells(elsewhere).map((c) => c.label), ['When', 'Test set', 'Data'])
  assert.equal(factsCells(snapshelf).filter((c) => c.url === snapshelf.caseStudy.dataset?.url).length, 1)
})

test('the team cell names everyone, with "and" before the last, and keeps each link', () => {
  const team = [{ name: 'Ana', url: 'https://a.example' }, { name: 'Ben' }, { name: 'Cai' }]
  const three = project({ story: { facts: [], team } }, { date: '2026-04' })
  assert.deepEqual(factsCells(three).find((c) => c.label === 'Team'), { label: 'Team', value: 'Ana, Ben and Cai', team })
  const one = project({ story: { facts: [], team: [{ name: 'Bill' }] } }, { date: '2026-04' })
  assert.equal(factsCells(one).find((c) => c.label === 'Team')?.value, 'Bill')
  const none = project({ story: { facts: [] } }, { date: '2026-04' })
  assert.equal(factsCells(none).find((c) => c.label === 'Team'), undefined)
})
