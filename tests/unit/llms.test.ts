import assert from 'node:assert/strict'
import { test } from 'node:test'
import { narrate } from '../../src/components/site/flow-diagram/narration.ts'
import { defineFlow } from '../../src/components/site/flow-diagram/types.ts'
import { journal } from '../../src/data/journal.ts'
import { llmsTxt, summary } from '../../src/data/llms.ts'
import { llmsFullTxt } from '../../src/data/llms-full.ts'
import { awardLines, projects } from '../../src/data/projects/index.ts'
import { roles } from '../../src/data/work.ts'
import { monthYear } from '../../src/lib/format.ts'

// The two files for AI assistants: /llms.txt, the index, and /llms-full.txt,
// every case study and story in full. Both come from the site's data, so these
// check that nothing is left out and that the text keeps the site's rules.

const SITE = 'https://www.omorros.com'
const full = llmsFullTxt()
const index = llmsTxt()

// Data links to the site's own pages are written as paths; the files make
// them full addresses so they still work when the text is read on its own.
const absolute = (text: string) => text.replace(/\]\((\/[^)]*)\)/g, `](${SITE}$1)`)

test('the narration tells a mode its note, then one line per step', () => {
  const flow = defineFlow({
    modes: { a: { label: 'A', note: 'Mode A.' }, b: { label: 'B', note: 'Mode B.' } },
    tones: { t: { mark: 'dot' } },
    nodes: [
      { id: 'start', label: 'Start', note: 'Where it begins', col: 0, row: 0 },
      { id: 'only', label: 'Only A', note: 'A fragment', detail: 'x · y', col: 1, row: 0, modes: ['a'] },
      { id: 'end', label: 'End', note: 'Done', say: 'It ends here.', col: 2, row: 0 },
    ],
    edges: [
      ['start', 'only'],
      ['only', 'end'],
      ['start', 'end'],
    ],
  })
  assert.deepEqual(narrate(flow, 'a'), [
    { sentence: 'Mode A.' },
    { sentence: 'Start: Where it begins.', detail: undefined },
    { sentence: 'Only A: A fragment.', detail: 'x, y' },
    { sentence: 'It ends here.', detail: undefined },
  ])
  // Mode B leaves out the box that belongs to A alone.
  assert.deepEqual(
    narrate(flow, 'b').map((s) => s.sentence),
    ['Mode B.', 'Start: Where it begins.', 'It ends here.'],
  )
})

test('llms-full.txt opens with the same summary as llms.txt, and llms.txt links to it', () => {
  assert.ok(full.startsWith(summary().trimEnd()))
  assert.ok(index.startsWith(summary()))
  assert.match(index, /^## Optional\n\n- \[Full text\]\(https:\/\/www\.omorros\.com\/llms-full\.txt\): .+$/m)
})

test('llms.txt lists every journal story with its line', () => {
  for (const e of journal) {
    assert.ok(index.includes(`- [${e.title}](${SITE}/journal/${e.slug}): ${e.tagline}`), e.title)
  }
})

test('llms-full.txt holds every case study in full, diagram included', () => {
  // The file prints a non-breaking space as a plain one, so the page copy is
  // compared the same way.
  const has = (s: string) => full.includes(s.replaceAll('\u00a0', ' '))
  for (const p of projects) {
    const story = p.caseStudy.story
    assert.ok(full.includes(`### [${p.title}](${SITE}/projects/${p.slug})`), p.title)
    assert.ok(has(p.description), `${p.title} description`)
    assert.ok(has(story.context), `${p.title} context`)
    for (const line of awardLines(p)) assert.ok(has(line), `${p.title}: ${line}`)
    for (const d of story.decisions ?? []) {
      assert.ok(has(`**${d.title}**\n\n${d.why}\n\nTrade-off: ${d.tradeoff}`), `${p.title}: ${d.title}`)
    }
    if (story.technical) assert.ok(has(story.technical), `${p.title} technical`)
    for (const s of story.walkthrough?.steps ?? []) assert.ok(has(`**${s.title}.** ${s.text}`), `${p.title}: ${s.title}`)
    if (story.moment) assert.ok(has(story.moment.text), `${p.title} moment`)
    if (story.limits) assert.ok(has(story.limits), `${p.title} limits`)
    if (p.link) assert.ok(full.includes(`[GitHub](${p.link})`), `${p.title} code`)
    const modes = story.flow.modes ? Object.keys(story.flow.modes) : [null]
    for (const mode of modes) {
      for (const said of narrate(story.flow, mode).slice(1)) {
        assert.ok(full.includes(said.sentence.replaceAll(' ', ' ')), `${p.title}: ${said.sentence}`)
      }
    }
  }
})

test('llms-full.txt gives a result as the page does, the first award only, and names a further award on its line', () => {
  const bk = full.slice(full.indexOf('### [BK-Shoot]'), full.indexOf('#### Why it matters', full.indexOf('### [BK-Shoot]')))
  assert.ok(bk.includes('- Result: Honourable Mention, 12th Planter de Sondeigs i Experiments\n'), bk)
  assert.ok(bk.includes('\n\nYoung Photonics Congress, ICFO: Took part with BK-Shoot on 12 April 2021 and received the congress diploma.'), bk)
  for (const line of full.split('\n').filter((l) => l.startsWith('- Result: '))) {
    assert.doesNotMatch(line, / - /, line)
  }
})

test('llms-full.txt holds every journal story and every role, with full addresses for site links', () => {
  for (const e of journal) {
    assert.ok(full.includes(`Published ${monthYear(e.published).replace('\u00a0', ' ')}.`), `${e.title}: its date`)
    for (const paragraph of [...e.body, ...(e.bodyAfter ?? [])]) {
      assert.ok(full.includes(absolute(paragraph)), `${e.title}: ${paragraph.slice(0, 40)}`)
    }
  }
  for (const r of roles) assert.ok(full.includes(absolute(r.body)), r.company)
  assert.doesNotMatch(full, /\]\(\//, 'no link is left as a bare path')
})

test('neither file prints a dash the site never uses, a middle dot or a non-breaking space', () => {
  for (const [name, text] of [
    ['llms.txt', index],
    ['llms-full.txt', full],
  ]) {
    assert.doesNotMatch(text, /[–—· ]/, name)
    // Every address on the site uses its one canonical host.
    for (const match of text.match(/https?:\/\/[^\s)]*omorros\.com[^\s)]*/g) ?? []) {
      const url = match.replace(/[.,;:!?]+$/, '')
      assert.ok(url.startsWith(`${SITE}/`) || url === SITE, `${name}: ${url}`)
    }
  }
})
