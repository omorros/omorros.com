import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLACEHOLDER_IMAGE, allAwardsBadge, badge, cardImage, dateLabel, glanceFacts, shareImage } from '../../src/data/projects/derive.ts'
import type { Project, Story } from '../../src/data/projects/schema.ts'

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
