import assert from 'node:assert/strict'
import { test } from 'node:test'
import { imageDimensions } from '../../src/lib/image-dimensions.ts'

// Photo rows on case studies size themselves from the files' own headers.

test('a JPEG and a PNG report their pixel size', () => {
  assert.deepEqual(imageDimensions('/images/truevoice/presenting.jpg'), { width: 1280, height: 853 })
  assert.deepEqual(imageDimensions('/images/bk-shoot/breadboard.jpg'), { width: 1500, height: 2000 })
  assert.deepEqual(imageDimensions('/images/journal/tiktok/profile.png'), { width: 828, height: 785 })
})

test('a file that is neither throws, so a build never guesses a size', () => {
  assert.throws(() => imageDimensions('/images/card-placeholder.svg'), /Cannot read the size/)
})
