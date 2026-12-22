import { expect, test, type Page } from '@playwright/test'

// The diagram on a case study: it plays once when it comes into view, stops
// before the step that waits for the reader, and holds together however the
// reader interrupts it (Review Focus 4) and at any width (Review Focus 5).

const URL = '/projects/truevoice'

const grid = (page: Page) => page.locator('[data-flow]')

// Opens a case study and waits for the diagram to hydrate: its lines are
// only drawn once the browser has measured the boxes.
async function open(page: Page, path = URL) {
  await page.goto(path)
  await page.locator('[data-edge]').first().waitFor({ state: 'attached' })
}
const say = (page: Page) => page.locator('p[aria-live="polite"]')
const step = async (page: Page) => Number(await grid(page).getAttribute('data-step'))

// Starts recording every sentence the narration shows.
async function listen(page: Page) {
  await page.evaluate(() => {
    const p = document.querySelector('p[aria-live="polite"]')!
    const w = window as unknown as { said: string[] }
    w.said = [p.textContent ?? '']
    new MutationObserver(() => w.said.push(p.textContent ?? '')).observe(p, { childList: true, subtree: true, characterData: true })
  })
}
const heard = (page: Page) => page.evaluate(() => [...new Set((window as unknown as { said: string[] }).said)])

// Clicks a control without scrolling it into view, so the diagram stays
// off screen.
const press = (page: Page, word: string) =>
  page.evaluate((w) => [...document.querySelectorAll('button')].find((b) => b.textContent === w)!.click(), word)

// Every mark on screen, counted per line, and every red stroke that is
// drawn part way while no hop is moving.
const marksPerLine = (page: Page) =>
  page.evaluate(() => {
    const count: Record<string, number> = {}
    document.querySelectorAll('[data-mark]').forEach((m) => {
      const key = m.getAttribute('data-mark')!
      count[key] = (count[key] ?? 0) + 1
    })
    return count
  })
const strokesLeft = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<SVGPathElement>('.flow-prog')].filter((p) => p.style.strokeDashoffset !== '').length)

test.describe('the TrueVoice diagram', () => {
  // Playing through takes most of 20 seconds.
  test.describe.configure({ timeout: 60_000 })
  test('autoplays once in view and stops before the report, which waits for the reader', async ({ page }) => {
    await open(page)
    await listen(page)
    await grid(page).scrollIntoViewIfNeeded()
    const ask = page.getByRole('button', { name: 'Ask for the report' })
    await expect(ask).toBeVisible({ timeout: 25_000 })
    expect((await heard(page)).length).toBeGreaterThanOrEqual(5)
    await expect(page.locator('[data-node="gp"][data-on]')).toBeVisible()
    await expect(page.locator('[data-node="report"][data-on]')).toHaveCount(0)
    // It rests there: the reader decides.
    await page.waitForTimeout(2500)
    await expect(ask).toBeVisible()

    await ask.click()
    await expect(page.locator('[data-node="report"][data-on]')).toBeVisible({ timeout: 3000 })
    await expect(say(page)).toContainText('Claude Sonnet writes the summary')
  })

  test('Pause stops the narration from changing', async ({ page }) => {
    await open(page)
    await listen(page)
    await grid(page).scrollIntoViewIfNeeded()
    await expect.poll(async () => (await heard(page)).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(3)
    await page.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
    // A hop in flight finishes, and then nothing moves.
    await page.waitForTimeout(1200)
    const before = await say(page).textContent()
    const at = await step(page)
    await page.waitForTimeout(3000)
    expect(await say(page).textContent()).toBe(before)
    expect(await step(page)).toBe(at)
    expect(await marksPerLine(page)).toEqual({})
    expect(await strokesLeft(page)).toBe(0)
  })

  test('ArrowRight steps once and ArrowLeft steps back', async ({ page }) => {
    await open(page)
    await press(page, 'Pause')
    const figure = page.getByRole('group', { name: /Arrow keys step through it/ })
    await figure.focus()
    await page.keyboard.press('ArrowRight')
    expect(await step(page)).toBe(1)
    await page.keyboard.press('ArrowRight')
    expect(await step(page)).toBe(2)
    await expect(page.locator('[data-node="api"][data-on]')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    expect(await step(page)).toBe(1)
  })

  test('with reduced motion nothing moves on its own', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await open(page)
    await listen(page)
    await grid(page).scrollIntoViewIfNeeded()
    await page.waitForTimeout(5000)
    expect(await heard(page)).toHaveLength(1)
    expect(await step(page)).toBe(0)
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
    // Next swaps the step at once, with nothing travelling.
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    expect(await step(page)).toBe(2)
    expect(await marksPerLine(page)).toEqual({})
    await context.close()
  })

  test('a Pause before it scrolls into view means it never autoplays', async ({ page }) => {
    await open(page)
    await press(page, 'Pause')
    await grid(page).scrollIntoViewIfNeeded()
    await page.waitForTimeout(4000)
    expect(await step(page)).toBe(0)
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  })

  test('switching mode mid-hop leaves at most one mark on any line', async ({ page }) => {
    await open(page)
    await grid(page).scrollIntoViewIfNeeded()
    // As soon as a mark is on its way, let it get part way, then switch.
    const after = await page.evaluate(
      () =>
        new Promise<{ marks: number; strokes: number }>((resolve) => {
          const svg = document.querySelector('[data-flow] svg')!
          const mo = new MutationObserver(() => {
            if (!document.querySelector('[data-mark]')) return
            mo.disconnect()
            setTimeout(() => {
              ;[...document.querySelectorAll('button')].find((b) => b.textContent === 'In person')!.click()
              resolve({
                marks: document.querySelectorAll('[data-mark]').length,
                strokes: [...document.querySelectorAll<SVGPathElement>('.flow-prog')].filter((p) => p.style.strokeDashoffset !== '').length,
              })
            }, 300)
          })
          mo.observe(svg, { childList: true, subtree: true })
        }),
    )
    expect(after).toEqual({ marks: 0, strokes: 0 })
    await expect(page.getByRole('button', { name: 'In person' })).toHaveAttribute('aria-pressed', 'true')
    // It replays the new path from the top, one mark per line throughout.
    for (let i = 0; i < 60; i++) {
      for (const [line, n] of Object.entries(await marksPerLine(page))) {
        expect(n, `marks on ${line}`).toBe(1)
        expect(line.startsWith('call>')).toBe(false)
      }
      await page.waitForTimeout(50)
    }
    await expect(page.locator('[data-node="room"][data-seen]')).toBeVisible()
  })

  test('it waits while scrolled away and carries on when it is back', async ({ page }) => {
    await open(page)
    await grid(page).scrollIntoViewIfNeeded()
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(1)
    await page.evaluate(() => window.scrollTo(0, 0))
    // A hop already on its way may land; after that nothing moves.
    await page.waitForTimeout(1500)
    const away = await step(page)
    await page.waitForTimeout(4000)
    expect(await step(page)).toBe(away)
    expect(await marksPerLine(page)).toEqual({})
    // It still counts as playing, so it offers Pause, and it picks up again.
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(1)
    await grid(page).scrollIntoViewIfNeeded()
    await expect.poll(() => step(page), { timeout: 6000 }).toBeGreaterThan(away)
  })

  test("the reader's Pause still wins after scrolling away and back", async ({ page }) => {
    await open(page)
    await grid(page).scrollIntoViewIfNeeded()
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(1)
    await press(page, 'Pause')
    await page.waitForTimeout(1200)
    const at = await step(page)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(500)
    await grid(page).scrollIntoViewIfNeeded()
    await page.waitForTimeout(3000)
    expect(await step(page)).toBe(at)
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  })

  test('pressing Next rapidly never leaves two marks or a half drawn stroke', async ({ page }) => {
    await open(page)
    await press(page, 'Pause')
    await grid(page).scrollIntoViewIfNeeded()
    const next = page.getByRole('button', { name: 'Next', exact: true })
    for (let i = 0; i < 5; i++) {
      await next.click()
      for (const n of Object.values(await marksPerLine(page))) expect(n).toBeLessThanOrEqual(1)
      await page.waitForTimeout(60)
    }
    expect(await step(page)).toBeGreaterThanOrEqual(4)
    await page.waitForTimeout(1500)
    expect(await marksPerLine(page)).toEqual({})
    expect(await strokesLeft(page)).toBe(0)
  })
})

// 700 is a small phone on its side, still drawn top to bottom; 800 is the
// grid at its narrowest with its longest names.
for (const width of [700, 800]) {
  test.describe(`the diagram at ${width} wide`, () => {
    test.use({ viewport: { width, height: 900 } })

    for (const slug of ['truevoice', 'basket', 'hamyway-city', 'snapshelf', 'university-library-system', 'deep-learning-cnn-comparison']) {
      test(`${slug}: no box text spills out or loses a letter to the next line, and lines follow a resize`, async ({ page }) => {
        await open(page, `/projects/${slug}`)
        await page.evaluate(() => document.fonts.ready)
        await grid(page).scrollIntoViewIfNeeded()
        const spills = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('[data-node]')].flatMap((box) =>
            [box, ...box.querySelectorAll<HTMLElement>('span')].filter((el) => el.scrollWidth > el.clientWidth + 0.5).map(() => box.dataset.node),
          ),
        )
        expect(spills).toEqual([])
        // A box may break a word only with a hyphen. With breaking anywhere
        // turned off, a word that needed it shows as a line wider than its box.
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('[data-node]')].flatMap((box) => {
            box.style.overflowWrap = 'normal'
            const wide = [...box.querySelectorAll<HTMLElement>('span')].filter((el) => !el.children.length && el.scrollWidth > el.clientWidth + 0.5)
            box.style.overflowWrap = ''
            return wide.map((el) => el.textContent)
          }),
        )
        expect(cut).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

        await page.setViewportSize({ width: 1280, height: 800 })
        // Every arrow tip ends on its target box, within 2px.
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                const off: string[] = []
                document.querySelectorAll('[data-edge]').forEach((g) => {
                  const to = g.getAttribute('data-edge')!.split('>')[1]
                  const box = document.querySelector<HTMLElement>(`[data-node="${to}"]`)!
                  const [x, y] = g.querySelector('.flow-head')!.getAttribute('d')!.slice(1).split(' ')[0].split(',').map(Number)
                  const l = box.offsetLeft
                  const t = box.offsetTop
                  const r = l + box.offsetWidth
                  const b = t + box.offsetHeight
                  const onEdge =
                    (Math.abs(x - l) <= 2 || Math.abs(x - r) <= 2 ? y >= t - 2 && y <= b + 2 : false) ||
                    (Math.abs(y - t) <= 2 || Math.abs(y - b) <= 2 ? x >= l - 2 && x <= r + 2 : false)
                  if (!onEdge) off.push(g.getAttribute('data-edge')!)
                })
                return off
              }),
            { timeout: 3000 },
          )
          .toEqual([])
      })
    }
  })
}
