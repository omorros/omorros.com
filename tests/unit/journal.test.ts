import assert from 'node:assert/strict'
import { test } from 'node:test'
import { journal } from '../../src/data/journal.ts'

// Every story is dated, the newest comes first, and no story was changed
// before it went up.

test('each story has a real publish date, no later than its last change', () => {
  for (const e of journal) {
    assert.match(e.published, /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, e.slug)
    assert.ok(e.published <= e.lastModified, `${e.slug}: published after its last change`)
  }
})

test('the journal lists the newest story first', () => {
  const dates = journal.map((e) => e.published)
  assert.deepEqual(dates, [...dates].sort().reverse())
})
