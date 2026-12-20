import assert from 'node:assert/strict'
import { test } from 'node:test'
import { capitalise, monthYear, numberWord, rangeLabel, sinceLabel, tenure } from '../../src/lib/format.ts'
import { places, placeYears } from '../../src/data/places.ts'
import { roles } from '../../src/data/work.ts'

// Dates, spans of time and numbers in words, as the pages print them. A month
// and its year are joined by a non-breaking space (\u00a0), so a line that
// wraps never leaves a month without its year.

test('a date shows its month in full, then its year', () => {
  assert.equal(monthYear('2026-04-18'), 'April\u00a02026')
  assert.equal(monthYear('2026-04'), 'April\u00a02026')
  assert.equal(monthYear('2021'), '2021')
})

test('a range names a shared year once', () => {
  assert.equal(rangeLabel('2025-12', '2026-04'), 'December\u00a02025 to April\u00a02026')
  assert.equal(rangeLabel('2025-11', '2025-12'), 'November to December\u00a02025')
  assert.equal(rangeLabel('2026-05', '2026-09'), 'May to September\u00a02026')
  assert.equal(rangeLabel('2025-04', '2026-06'), 'April\u00a02025 to June\u00a02026')
  assert.equal(rangeLabel('2020', '2023'), '2020 to 2023')
})

test('a range with no end, or one that ends in its first month, is that month', () => {
  assert.equal(rangeLabel('2026-07'), 'July\u00a02026')
  assert.equal(rangeLabel('2021'), '2021')
  assert.equal(rangeLabel('2026-04-02', '2026-04'), 'April\u00a02026')
})

test('something still going on is dated from its start', () => {
  assert.equal(sinceLabel('2026-07'), 'since July\u00a02026')
  assert.equal(sinceLabel('2026'), 'since 2026')
})

// 20 December 2026, the day the rebrand was planned.
const planned = new Date('2026-12-20T12:00:00Z')

test('time in a role counts whole months, both ends included', () => {
  assert.equal(tenure('2026-07', undefined, planned), '6 months')
  assert.equal(tenure('2025-04', '2026-06', planned), '1 year 3 months')
  assert.equal(tenure('2026-05', '2026-09', planned), '5 months')
  assert.equal(tenure('2026-02', '2026-04', planned), '3 months')
  assert.equal(tenure('2026-12', undefined, planned), '1 month')
  assert.equal(tenure('2025-01', '2025-12', planned), '1 year')
  assert.equal(tenure('2024-01', '2025-12', planned), '2 years')
})

test("a role still going on counts up to this month in London, not in UTC", () => {
  // 23:30 UTC on 31 July is already 00:30 on 1 August in London (BST).
  assert.equal(tenure('2026-07', undefined, new Date('2026-07-31T23:30:00Z')), '2 months')
})

test('time in a role needs months, and an end after the start', () => {
  assert.throws(() => tenure('2020', '2023', planned), /Invalid tenure month: 2020/)
  assert.throws(() => tenure('2026-07', '2026-05', planned), /Tenure ends before it starts: 2026-07/)
})

test('numbers up to twenty are words, and larger ones stay digits', () => {
  assert.equal(numberWord(0), 'zero')
  assert.equal(numberWord(1), 'one')
  assert.equal(numberWord(7), 'seven')
  assert.equal(numberWord(9), 'nine')
  assert.equal(numberWord(12), 'twelve')
  assert.equal(numberWord(20), 'twenty')
  assert.equal(numberWord(21), '21')
})

test('capitalise raises the first letter only', () => {
  assert.equal(capitalise('nine wins'), 'Nine wins')
  assert.equal(capitalise('since 2026'), 'Since 2026')
  assert.equal(capitalise(''), '')
})

test('each place is dated from when Oriol moved there', () => {
  const byName = Object.fromEntries(places.map((p) => [p.name, placeYears(p)]))
  assert.deepEqual(byName, { London: 'since 2026', Cambridge: '2023 to 2026', Manresa: '2005 to 2023' })
})

test('each role on Work reads its dates, and its time there, in words', () => {
  assert.deepEqual(
    roles.map((r) => [r.company, r.end ? rangeLabel(r.start, r.end) : sinceLabel(r.start)]),
    [
      ['Really Good Culture', 'since July\u00a02026'],
      ['Eli by Techbible', 'May to September\u00a02026'],
      ['University of Cambridge', 'April\u00a02025 to June\u00a02026'],
      ['Festival Sant Fruit\u00f3s', 'February to April\u00a02026'],
      ['IBM MCP Context Forge', 'February to April\u00a02026'],
      ['Social media and e-commerce', '2020 to 2023'],
    ],
  )
  assert.deepEqual(
    roles.flatMap((r) => (r.role ? [`${r.role}, ${tenure(r.start, r.end, planned)}`] : [])),
    ['AI Engineer, 6 months', 'Software Engineer, 5 months', 'Digital Technician, 1 year 3 months', 'Web Developer, 3 months', 'Open Source Contributor, 3 months'],
  )
})
