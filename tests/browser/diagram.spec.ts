import { expect, test, type Page } from '@playwright/test'
import { projects } from '@/data/projects'

// The diagram on a case study: it loops while it is in view and holds together
// however the reader interrupts it (Review Focus 4) and at any width (Review
// Focus 5).

// A diagram with two modes.
const URL = '/projects/offbabel'

const grid = (page: Page) => page.locator('[data-flow]')

// Opens a case study and waits for the diagram to hydrate: its lines are
// only drawn once the browser has measured the boxes.
async function open(page: Page, path = URL) {
  await page.goto(path)
  await page.locator('[data-edge]').first().waitFor({ state: 'attached' })
}
const say = (page: Page) => page.locator('p[aria-live="polite"]:not(dialog *)')
const step = async (page: Page) => Number(await grid(page).getAttribute('data-step'))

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

test.describe('playing the diagram', () => {
  test.describe.configure({ timeout: 60_000 })
  const TV = '/projects/truevoice'
  const report = (page: Page) => page.locator('[data-node="report"][data-on]')

  test('plays right through, starts again on its own, and has no controls under it', async ({ page }) => {
    await open(page, TV)
    await grid(page).scrollIntoViewIfNeeded()
    await expect(report(page)).toBeVisible({ timeout: 20_000 })
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeLessThan(3)
    await expect(report(page)).toBeVisible({ timeout: 20_000 })
    for (const word of ['Play', 'Pause', 'Replay', 'Back', 'Next']) {
      await expect(page.getByRole('button', { name: word, exact: true })).toHaveCount(0)
    }
    await expect(say(page)).toHaveCount(0)
    await expect(page.locator('[data-service]')).toHaveCount(0)
  })

  test('a click pauses it and another carries on', async ({ page }) => {
    await open(page, TV)
    await grid(page).scrollIntoViewIfNeeded()
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeGreaterThan(1)
    await grid(page).click()
    // A hop on its way lands first.
    await page.waitForTimeout(1500)
    const held = await step(page)
    await page.waitForTimeout(2500)
    expect(await step(page)).toBe(held)
    await grid(page).click()
    await expect.poll(() => step(page), { timeout: 10_000 }).not.toBe(held)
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
              ;[...document.querySelectorAll('button')].find((b) => b.textContent === 'Sign')!.click()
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
    await expect(page.getByRole('button', { name: 'Sign', exact: true })).toHaveAttribute('aria-pressed', 'true')
    // It replays the new path from the top, one mark per line throughout.
    for (let i = 0; i < 60; i++) {
      for (const [line, n] of Object.entries(await marksPerLine(page))) {
        expect(n, `marks on ${line}`).toBe(1)
        expect(line.startsWith('mic>')).toBe(false)
      }
      await page.waitForTimeout(50)
    }
    await expect(page.locator('[data-node="camera"][data-seen]')).toBeVisible()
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
    await grid(page).scrollIntoViewIfNeeded()
    await expect.poll(() => step(page), { timeout: 6000 }).not.toBe(away)
  })

  test('with reduced motion it shows the finished drawing, in either mode', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await open(page, TV)
    await expect(report(page)).toBeVisible()
    await page.getByRole('button', { name: 'In person', exact: true }).click()
    await expect(page.locator('[data-node="room"]')).toBeVisible()
    await expect(report(page)).toBeVisible()
    await page.close()
  })
})

// 700 is a small phone on its side, still drawn top to bottom; 800 is the
// grid at its narrowest with its longest names.
for (const width of [700, 800]) {
  test.describe(`the diagram at ${width} wide`, () => {
    test.use({ viewport: { width, height: 900 } })

    for (const { slug } of projects) {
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
