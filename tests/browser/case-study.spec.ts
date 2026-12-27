import { expect, test, type Page } from '@playwright/test'
import { projects, type Story } from '@/data/projects'
import { PHONE, sidewaysScroll } from './helpers'

// Every project page, as the rebrand draws it: the story in the right voice,
// the decisions with their trade-offs, the writing rules, and a diagram that
// fits, reaches every box of each mode and prints its key only when it has
// dashed boxes. diagram.spec.ts covers how TrueVoice's diagram plays and
// copes with being interrupted.

const grid = (page: Page) => page.locator('[data-flow]')

const overlap = (a: DOMRect, b: DOMRect) =>
  !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)

// Each mode a visitor can pick and the boxes it uses. A diagram without
// modes is one mode with every box.
function modesOf(story: Story) {
  const boxesIn = (m: string | null) =>
    story.flow.nodes.filter((n) => !m || !n.modes?.length || n.modes.includes(m)).map((n) => n.id)
  const modes = Object.entries(story.flow.modes ?? {})
  return modes.length > 0
    ? modes.map(([id, m]) => ({ id, label: m.label, boxes: boxesIn(id) }))
    : [{ id: null, label: null, boxes: boxesIn(null) }]
}

// The diagram has hydrated once its lines are drawn: they are only routed
// after the browser has measured the boxes.
async function openDiagram(page: Page, path: string) {
  await page.goto(path)
  await page.locator('[data-edge]').first().waitFor({ state: 'attached' })
  await grid(page).scrollIntoViewIfNeeded()
}

// Steps to the end with the arrow key, which swaps each step at once, past
// any step that waits for the reader. There are never more steps than boxes.
async function stepToEnd(page: Page, story: Story) {
  await page.getByRole('group', { name: /Arrow keys step through it/ }).focus()
  for (let i = 0; i < story.flow.nodes.length; i++) await page.keyboard.press('ArrowRight')
  if (!story.technical) await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeDisabled()
}

// Boxes that share a row line up by their tops, within a pixel, in every
// mode. Rows are read from the grid itself, so this holds on a phone too.
async function expectRowsAligned(page: Page, story: Story) {
  for (const mode of modesOf(story)) {
    if (mode.label) await page.getByRole('group', { name: 'Mode', exact: true }).getByRole('button', { name: mode.label }).click()
    const ragged = await grid(page)
      .locator('[data-node]:not([data-off])')
      .evaluateAll((els) => {
        const rows = new Map<string, number[]>()
        for (const el of els) {
          const row = getComputedStyle(el).gridRowStart
          rows.set(row, [...(rows.get(row) ?? []), el.getBoundingClientRect().top])
        }
        return [...rows].filter(([, tops]) => Math.max(...tops) - Math.min(...tops) > 1).map(([row, tops]) => `row ${row}: ${tops.join(', ')}`)
      })
    expect(ragged, mode.label ?? 'the diagram').toEqual([])
  }
}

async function expectDiagramFits(page: Page, story: Story) {
  await expect(grid(page).locator('[data-node]')).toHaveCount(story.flow.nodes.length)
  const boxes = await grid(page)
    .locator('[data-node]:not([data-off])')
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
  const frame = (await grid(page).boundingBox())!
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j]), `boxes ${i} and ${j} overlap`).toBe(false)
    expect(boxes[i].left >= frame.x - 1 && boxes[i].right <= frame.x + frame.width + 1, `box ${i} sticks out`).toBe(true)
  }
  expect(await sidewaysScroll(page)).toBe(0)
}

for (const project of projects) {
  const story = project.caseStudy.story
  const path = `/projects/${project.slug}`
  const team = Boolean(story.team?.length)
  // Stories in the newer format have a technical paragraph instead of decisions.
  const decided = story.decisions ?? []

  test.describe(project.title, () => {
    test('tells the story in order and in the right voice', async ({ page }) => {
      await page.goto(path)
      const decisions = team ? 'Decisions we made' : 'Decisions I made'
      const expected = [
        'Why it matters',
        story.walkthrough && 'What it looks like',
        'How it works',
        story.decisions && decisions,
        story.moment?.title,
      ].filter(Boolean)
      const headings = await page.locator('main h2').allInnerTexts()
      expect(headings.filter((h) => expected.includes(h))).toEqual(expected)
      if (story.technical) {
        await expect(page.locator('main')).toContainText(story.technical)
        expect(headings, 'no decisions in the newer format').not.toContain(decisions)
        return
      }

      const items = page
        .locator('main section')
        .filter({ has: page.getByRole('heading', { level: 2, name: decisions }) })
        .locator('ol > li')
      await expect(items).toHaveCount(decided.length)
      const muted = await page.evaluate(
        () => `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--muted').trim().split(/\s+/).join(', ')})`,
      )
      for (const [i, d] of decided.entries()) {
        await expect(items.nth(i).locator('h3')).toHaveText(d.title)
        const tradeoff = items.nth(i).locator('p').last()
        await expect(tradeoff).toHaveText(d.tradeoff)
        await expect(tradeoff).toHaveCSS('color', muted)
      }
      await expect(page.locator('main')).not.toContainText('Trade-off.')
    })

    test('keeps to the writing rules', async ({ page }) => {
      await page.goto(path)
      const text = await page.locator('main').innerText()
      const headings = await page.locator('main h2').allInnerTexts()
      expect(headings, 'no "My part" section: the project is told as a whole').not.toContain('My part')
      expect(text, 'no commit counts').not.toMatch(/\d+\s+commits?\b/i)
      if (team) expect(text, 'a team build speaks as "we"').not.toMatch(/\bI (built|wrote|made|spent|designed)\b/)
      expect(text, 'no middot').not.toContain('·')
    })

    test('the diagram fits on a laptop, no wider than the rest of the wide media', async ({ page }) => {
      await openDiagram(page, path)
      await expectDiagramFits(page, story)
      expect((await page.locator('.flow-figure').boundingBox())!.width).toBeLessThanOrEqual(960)
    })

    test('boxes in one row line up by their tops on a laptop', async ({ page }) => {
      await openDiagram(page, path)
      await expectRowsAligned(page, story)
    })

    test.describe('on a phone', () => {
      test.use(PHONE)
      test('the diagram fits on a phone', async ({ page }) => {
        await openDiagram(page, path)
        await expectDiagramFits(page, story)
      })

      test('boxes in one row line up by their tops on a phone', async ({ page }) => {
        await openDiagram(page, path)
        await expectRowsAligned(page, story)
      })
    })

    test('the key under the diagram shows only with a dashed box, in the right voice', async ({ page }) => {
      await page.goto(path)
      const key = page.getByText(/^Solid boxes .* are what (we|I) built, dashed ones .* are outside services\.$/)
      if (!story.technical && story.flow.nodes.some((n) => n.service)) {
        await expect(key).toHaveCount(1)
        await expect(key).toContainText(`are what ${team ? 'we' : 'I'} built`)
      } else {
        await expect(key).toHaveCount(0)
      }
    })

    if (!story.technical) test('no narration line repeats its sentence in the detail under it', async ({ page }) => {
      await page.goto(path)
      // Every sentence the narration can show sits in the page, unseen, so
      // the space under the diagram keeps its height.
      const repeats = await page.locator('main p.invisible[aria-hidden="true"]').evaluateAll((ps) =>
        ps.flatMap((p) => {
          const detail = p.querySelector('span')?.textContent ?? ''
          const sentence = (p.textContent ?? '').slice(0, (p.textContent ?? '').length - detail.length)
          return detail && sentence.toLowerCase().includes(detail.toLowerCase()) ? [detail] : []
        }),
      )
      expect(repeats).toEqual([])
    })

    if (story.flow.modes) {
      test('the mode words name each mode, with the first one picked', async ({ page }) => {
        await page.goto(path)
        const words = page.getByRole('group', { name: 'Mode', exact: true }).getByRole('button')
        await expect(words).toHaveText(Object.values(story.flow.modes!).map((m) => m.label))
        await expect(words.first()).toHaveAttribute('aria-pressed', 'true')
      })
    }

    test.describe('with reduced motion', () => {
      test.use({ reducedMotion: 'reduce' })

      for (const mode of modesOf(story)) {
        const name = mode.label ? ` in the "${mode.label}" mode` : ''

        if (!story.technical) test(`before it plays${name}, the line under the diagram already says something`, async ({ page }) => {
          await openDiagram(page, path)
          if (mode.label) await page.getByRole('group', { name: 'Mode', exact: true }).getByRole('button', { name: mode.label }).click()
          await expect(grid(page)).toHaveAttribute('data-step', '0')
          expect((await page.locator('p[aria-live="polite"]').innerText()).trim()).not.toBe('')
        })

        test(`stepping through${name} reaches every box it uses, shows what each puts out, and nothing outside it`, async ({
          page,
        }) => {
          await openDiagram(page, path)
          if (mode.label) {
            const word = page.getByRole('group', { name: 'Mode', exact: true }).getByRole('button', { name: mode.label })
            await word.click()
            await expect(word).toHaveAttribute('aria-pressed', 'true')
          }
          await stepToEnd(page, story)

          for (const n of story.flow.nodes) {
            const box = grid(page).locator(`[data-node="${n.id}"]`)
            if (!mode.boxes.includes(n.id)) {
              await expect(box, `${n.id} is hidden`).toHaveAttribute('data-off', '')
              continue
            }
            await expect(box, `${n.id} was reached`).toHaveAttribute('data-seen', '')
            const live = typeof n.live === 'string' ? n.live : mode.id ? n.live?.[mode.id] : undefined
            if (live) await expect(box, `${n.id} shows its output`).toContainText(live.replaceAll(' · ', ', '))
            for (const reveal of await box.locator('[data-reveal]').all()) await expect(reveal).toHaveCSS('opacity', '1')
          }
        })
      }
    })

    for (const zone of story.flow.zones ?? []) {
      test(`the "${zone.label}" zone is drawn around its boxes`, async ({ page }) => {
        await openDiagram(page, path)
        const area = grid(page).locator(`[data-zone="${zone.label}"]`)
        await expect(area).toContainText(zone.label)
        const outer = (await area.boundingBox())!
        for (const id of zone.nodes) {
          const b = (await grid(page).locator(`[data-node="${id}"]`).boundingBox())!
          const inside =
            b.x >= outer.x - 1 &&
            b.y >= outer.y - 1 &&
            b.x + b.width <= outer.x + outer.width + 1 &&
            b.y + b.height <= outer.y + outer.height + 1
          expect(inside, `${id} inside the zone`).toBe(true)
        }
      })
    }
  })
}
