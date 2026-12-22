import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sectionFor } from '../../src/lib/sections.ts'

// Which word the running head underlines on each page.

test('each path belongs to its section in the running head', () => {
  assert.equal(sectionFor('/projects'), 'projects')
  assert.equal(sectionFor('/projects/truevoice'), 'projects')
  assert.equal(sectionFor('/hackathons'), 'projects')
  assert.equal(sectionFor('/work'), 'work')
  assert.equal(sectionFor('/open-source'), 'work')
  assert.equal(sectionFor('/journal'), 'journal')
  assert.equal(sectionFor('/journal/eat-hack'), 'journal')
  assert.equal(sectionFor('/about'), null)
  assert.equal(sectionFor('/'), null)
})

test('a path that only starts with a section word belongs to no section', () => {
  assert.equal(sectionFor('/projectsx'), null)
  assert.equal(sectionFor('/workshop'), null)
})
