import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLACEHOLDER_IMAGE, allAwardsBadge, badge, cardImage, dateLabel, eventName, factsCells, glanceFacts, shareImage } from '../../src/data/projects/derive.ts'
import type { Project, Story } from '../../src/data/projects/schema.ts'
import truevoice from '../../src/data/projects/truevoice.ts'
import lantern from '../../src/data/projects/lantern.ts'
import snapshelf from '../../src/data/projects/snapshelf.ts'
import universityLibrarySystem from '../../src/data/projects/university-library-system.ts'
import { homeCounts } from '../../src/data/counts.ts'

// Which image and badge a project shows when it has some of them but not all.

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

test('the badge is the first award, otherwise the event, then the date', () => {
  const award = { title: 'Overall Winner', description: '' }
  const other = { title: 'Best Use of fal', description: '' }
  const hack = { event: 'Hack · London', date: '2026-04-18' }
  assert.equal(badge(project({ awards: [award, other] }, hack)), 'Overall Winner · Apr\u00a02026')
  assert.equal(badge(project({}, hack)), 'Hack · London · Apr\u00a02026')
  assert.equal(badge(project({}, { date: '2021' })), '2021')
  assert.equal(allAwardsBadge(project({ awards: [award, other] }, hack)), 'Overall Winner · Best Use of fal · Apr\u00a02026')
})

test('the date shows the month and year, and a range names a shared year once', () => {
  assert.equal(dateLabel({ date: '2026-04-18' }), 'Apr\u00a02026')
  assert.equal(dateLabel({ date: '2025-12' }), 'Dec\u00a02025')
  assert.equal(dateLabel({ date: '2021' }), '2021')
  assert.equal(dateLabel({ date: '2025-11', endDate: '2025-12' }), 'Nov \u2013 Dec\u00a02025')
  assert.equal(dateLabel({ date: '2025-12', endDate: '2026-04' }), 'Dec\u00a02025 \u2013 Apr\u00a02026')
  assert.equal(dateLabel({ date: '2026-04-02', endDate: '2026-04' }), 'Apr\u00a02026')
})

test("the facts at a glance start with the event and the prizes, then the story's own", () => {
  const story = { facts: [{ label: 'Stack', value: 'Python' }] } as unknown as Story
  const awards = [
    { title: 'Overall Winner', description: '', prizes: ['Overall Winner'] },
    { title: 'Best Use of fal', description: '', prizes: ['Best Use of fal'] },
  ]
  assert.deepEqual(glanceFacts(project({ awards }, { event: 'Voice AI Hack · London' }), story), [
    { label: 'Event', value: 'Voice AI Hack, London' },
    { label: 'Result', value: 'Overall Winner and Best Use of fal' },
    { label: 'Stack', value: 'Python' },
  ])
  assert.deepEqual(glanceFacts(project({}), story), story.facts)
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
    { label: 'Team', value: 'Joan Torres Gordo and Indigo Luksch', team: truevoice.caseStudy.story.team },
    { label: 'Stack', value: 'Python, FastAPI, WebRTC, Next.js, Claude' },
    { label: 'Code', value: 'GitHub', url: 'https://github.com/omorros/TrueVoice' },
  ])
})

test('the facts grid ends with the report and the dataset, when a project has them', () => {
  assert.deepEqual(factsCells(snapshelf).map((c) => c.label), ['When', 'Stack', 'Research', 'Training data', 'Test set', 'Code'])
  assert.deepEqual(factsCells(universityLibrarySystem).map((c) => c.label), ['When', 'Stack', 'Module', 'Tests', 'Code', 'Report'])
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

test('the home counts come from the data', () => {
  assert.deepEqual(homeCounts(), { projects: 12, work: 6, journal: 3, about: 3 })
})
