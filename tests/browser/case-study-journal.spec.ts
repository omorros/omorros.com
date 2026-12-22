import { expect, test, type Locator, type Page } from '@playwright/test'
import { journal } from '@/data/journal'
import { projects, type Project } from '@/data/projects'
import { monthYear } from '@/lib/format'
import { PHONE, sidewaysScroll } from './helpers'

// The case study page, the Journal index and the Journal story, as the
// rebrand draws them.

const facts = (page: Page) => page.locator('main header dl > div')

// How many cells sit on the grid's first row.
async function perRow(cells: Locator) {
  const tops = await cells.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
  return tops.filter((t) => t === tops[0]).length
}

const intersects = (a: DOMRect, b: DOMRect) =>
  !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)

const after = <T,>(list: T[], item: T) => list[(list.indexOf(item) + 1) % list.length]

const bySlug = (slug: string) => projects.find((p) => p.slug === slug) as Project

test.describe('the case study header', () => {
  test("TrueVoice's facts read event, when, result, team, stack and code, three across", async ({ page }) => {
    await page.goto('/projects/truevoice')
    await expect(facts(page).locator('dt')).toHaveText(['Event', 'When', 'Result', 'Team', 'Stack', 'Code'])
    expect(await perRow(facts(page))).toBe(3)
    const code = facts(page).filter({ hasText: 'Code' }).getByRole('link', { name: 'GitHub' })
    await expect(code).toHaveAttribute('target', '_blank')
    await expect(facts(page).filter({ hasText: 'Code' })).not.toContainText('↗')
    await expect(facts(page).filter({ hasText: 'Team' }).getByRole('link')).toHaveCount(2)
  })

  test('on a phone the facts sit two across', async ({ browser }) => {
    const page = await browser.newPage(PHONE)
    await page.goto('/projects/truevoice')
    expect(await perRow(facts(page))).toBe(2)
    expect(await sidewaysScroll(page)).toBe(0)
    await page.close()
  })

  test("Basket shows its award's description under the grid", async ({ page }) => {
    await page.goto('/projects/basket')
    await expect(page.locator('main header')).toContainText(
      'First place in the prize for the best use of Tavily’s search API.',
    )
  })

  test("BK-Shoot's result names its first award only, and the congress gets a line of its own", async ({ page }) => {
    await page.goto('/projects/bk-shoot')
    const result = facts(page).filter({ has: page.locator('dt', { hasText: 'Result' }) }).locator('dd')
    await expect(result).toHaveText('Honourable Mention, 12th Planter de Sondeigs i Experiments')
    // The cell no longer runs to five lines: at most three at 1280.
    const lines = await result.evaluate((dd) => Math.round(dd.getBoundingClientRect().height / parseFloat(getComputedStyle(dd).lineHeight)))
    expect(lines).toBeLessThanOrEqual(3)
    const under = page.locator('main header > div > p')
    await expect(under).toHaveText([
      'Menci\u00f3 4 in the 3rd and 4th ESO category on 28 May 2021, shared with Alejandro Nu\u00f1ez Navarro, \u201cfor combining statistics, Big Data, artificial intelligence and programming with sport\u201d.',
      'Young Photonics Congress, ICFO: Took part with BK\u2011Shoot on 12 April 2021 and received the congress diploma.',
    ])
    // innerText, because Playwright trims the text it looks for, and ' - '
    // would shrink to the hyphen in BK-Shoot.
    expect(await page.locator('main header').innerText()).not.toContain(' - ')
  })

  test('a name, a tech name or a number never splits across two lines in the facts grid', async ({ page }) => {
    await page.goto('/projects/hamyway-city')
    const team = facts(page).filter({ has: page.locator('dt', { hasText: 'Team' }) }).locator('dd')
    expect(await team.evaluate((dd) => dd.textContent)).toContain('Lu\u00a0Min')
    await page.goto('/projects/wildscan')
    const stack = facts(page).filter({ has: page.locator('dt', { hasText: 'Stack' }) }).locator('dd')
    expect(await stack.evaluate((dd) => dd.textContent)).toContain('GPT\u20114o')
    await page.goto('/projects/offbabel')
    const event = facts(page).filter({ has: page.locator('dt', { hasText: 'Event' }) }).locator('dd')
    expect(await event.evaluate((dd) => dd.textContent)).toContain('On\u2011Device')
    await page.goto('/projects/university-library-system')
    const grade = facts(page).filter({ has: page.locator('dt', { hasText: 'Result' }) }).locator('dd')
    expect(await grade.evaluate((dd) => dd.textContent)).toBe('Distinction Grade\u00a0(80%)')
  })

  test('the insight line is not shown', async ({ page }) => {
    await page.goto('/projects/truevoice')
    await expect(page.getByText(bySlug('truevoice').caseStudy.story.insight)).toHaveCount(0)
  })

  test("SnapShelf links its test set once, from the story's own fact", async ({ page }) => {
    await page.goto('/projects/snapshelf')
    const url = bySlug('snapshelf').caseStudy.dataset!.url
    await expect(page.locator(`main header a[href="${url}"]`)).toHaveCount(1)
  })

  test('no case study header prints a middot', async ({ page }) => {
    for (const p of projects) {
      await page.goto(`/projects/${p.slug}`)
      expect(await page.locator('main header').innerText(), p.slug).not.toContain('·')
    }
  })
})

test.describe('the case study body', () => {
  test('the story sections come in order, with the diagram under How it works', async ({ page }) => {
    await page.goto('/projects/truevoice')
    const story = bySlug('truevoice').caseStudy.story
    const expected = [
      'Why it matters',
      'How it works',
      'Decisions we made',
      story.moment!.title,
      ...(story.limits ? ['What it isn’t'] : []),
    ]
    const headings = await page.locator('main h2').allInnerTexts()
    expect(headings.filter((h) => expected.includes(h))).toEqual(expected)
  })

  test('the page ends with the next project, and the last one wraps to the first', async ({ page }) => {
    for (const p of [projects[0], projects[projects.length - 1]]) {
      await page.goto(`/projects/${p.slug}`)
      const next = after(projects, p)
      const line = page.getByText('Next project:')
      await expect(line).toHaveText(`Next project: ${next.title}`)
      await expect(line.getByRole('link')).toHaveAttribute('href', `/projects/${next.slug}`)
    }
  })

  test('data tables use old-style tabular figures and no boxes', async ({ page }) => {
    await page.goto('/projects/snapshelf')
    const cell = page.locator('main table td').first()
    expect(await cell.evaluate((td) => getComputedStyle(td).fontVariantNumeric)).toContain('oldstyle-nums')
    expect(await page.locator('main table').evaluate((t) => getComputedStyle(t).borderTopWidth)).toBe('0px')
  })

  test('on the narrowest phone, 320px, every results table fits without a sideways swipe', async ({ browser }) => {
    const page = await browser.newPage({ ...PHONE, viewport: { width: 320, height: 640 } })
    for (const slug of projects.filter((p) => p.caseStudy.tables?.length).map((p) => p.slug)) {
      await page.goto(`/projects/${slug}`)
      for (const table of await page.locator('main table').all()) {
        const [inner, outer] = await table.evaluate((t) => [t.scrollWidth, t.parentElement!.clientWidth - 48])
        expect(inner, slug).toBeLessThanOrEqual(outer)
      }
      // A number keeps its unit.
      expect(await page.locator('main table td').allTextContents()).not.toContainEqual(expect.stringMatching(/\d [A-Za-z%]/))
    }
    await page.close()
  })

  // Only the diagrams and the BK-Shoot cover move on their own. A case
  // study's clip waits for its button, with no control bar over the picture,
  // and shows the native controls once it plays.
  for (const [slug, title] of [
    ['bk-shoot', 'BK-Shoot'],
    ['offbabel', 'OffBabel'],
  ]) {
    for (const [where, use] of [
      ['on a laptop', {}],
      ['on a phone', PHONE],
    ] as const) {
      test(`${title}'s clip waits for its button and shows no controls at rest, ${where}`, async ({ browser }) => {
        const page = await browser.newPage(use)
        await page.goto(`/projects/${slug}`)
        const video = page.locator('main video')
        await expect(video).toHaveCount(1)
        await video.scrollIntoViewIfNeeded()
        await page.waitForTimeout(1500)
        expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
        expect(await video.evaluate((v: HTMLVideoElement) => v.controls)).toBe(false)
        expect(await video.evaluate((v: HTMLVideoElement) => v.autoplay || v.loop)).toBe(false)
        await page.getByRole('button', { name: `Play ${title} demo` }).click()
        await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
        expect(await video.evaluate((v: HTMLVideoElement) => v.controls)).toBe(true)
        await page.close()
      })
    }
  }

  test('a wide table shows part of every column on a phone', async ({ browser }) => {
    const page = await browser.newPage(PHONE)
    await page.goto('/projects/deep-learning-cnn-comparison')
    const table = page.locator('main table')
    await table.scrollIntoViewIfNeeded()
    const view = (await table.locator('xpath=..').boundingBox())!
    const headers = table.locator('thead th')
    // Every figure column starts inside the screen, so none is hidden whole.
    for (const th of await headers.all()) {
      if (!(await th.isVisible())) continue
      const b = (await th.boundingBox())!
      expect(b.x, `${await th.innerText()} starts on screen`).toBeLessThan(view.x + view.width - 8)
    }
    // The last column, Training time, shows its figures.
    const last = table.locator('tbody tr:last-child td').last()
    const b = (await last.boundingBox())!
    expect(b.x + b.width).toBeLessThanOrEqual(view.x + view.width + 1)
    // Each row's name sits on its own line above its figures, and the
    // headers stay at two lines at most.
    await expect(table.locator('tbody th[scope="rowgroup"]')).toHaveText(['Custom CNN', 'EfficientNetB0', 'ResNet-50'])
    await page.goto('/projects/snapshelf')
    for (const th of await page.locator('main table thead th').all()) {
      if (!(await th.isVisible())) continue
      const lines = await th.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
      expect(lines, await th.innerText()).toBeLessThanOrEqual(2)
    }
    expect(await sidewaysScroll(page)).toBe(0)
    await page.close()
  })

  test("OffBabel's wide screenshots each take the full width of the gallery", async ({ page }) => {
    await page.goto('/projects/offbabel')
    const gallery = page.locator('main section').filter({ has: page.getByRole('heading', { level: 2, name: 'Gallery' }) })
    const shots = gallery.locator('figure img')
    await expect(shots).toHaveCount(4)
    const column = (await gallery.locator('figure').first().locator('xpath=../..').boundingBox())!
    for (const img of await shots.all()) {
      const b = (await img.boundingBox())!
      expect(Math.abs(b.width - column.width), 'full width').toBeLessThanOrEqual(1)
    }
  })

  test('a gallery photo opens from the keyboard, closes on Escape and gives focus back', async ({ page }) => {
    await page.goto('/projects/offbabel')
    const photo = page.getByRole('button', { name: /^Enlarge photo: OffBabel home screen/ })
    // Tab reaches it: it is a real button.
    await photo.focus()
    await expect(photo).toBeFocused()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: /^OffBabel home screen/ })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    const close = dialog.getByRole('button', { name: 'Close', exact: true })
    await expect(close).toBeVisible()
    await expect(close).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(photo).toBeFocused()
    // Close, and a click anywhere, shut it too.
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await close.click()
    await expect(dialog).toBeHidden()
    await expect(photo).toBeFocused()
    await photo.click()
    await expect(dialog).toBeVisible()
    await page.mouse.click(10, 400)
    await expect(dialog).toBeHidden()
  })

  test('the page behind an open photo cannot be reached by Tab', async ({ page }) => {
    await page.goto('/journal/basketball')
    await page.getByRole('button', { name: /^Enlarge photo:/ }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab')
      const inPage = await page.evaluate(() => {
        const el = document.activeElement
        return !!el && el !== document.body && !el.closest('dialog')
      })
      expect(inPage).toBe(false)
    }
  })
})

test.describe('the Journal', () => {
  test('/journal shows three square plates, one per story', async ({ page }) => {
    await page.goto('/journal')
    const plates = page.locator('main a.plate')
    await expect(plates).toHaveCount(journal.length)
    for (const e of journal) {
      const plate = page.locator(`main a[href="/journal/${e.slug}"]`)
      await expect(plate).toContainText(e.title)
      await expect(plate.locator(`time[datetime="${e.published}"]`)).toHaveText(monthYear(e.published))
    }
    const boxes = await plates.locator('img').evaluateAll((imgs) =>
      imgs.map((i) => i.parentElement!.getBoundingClientRect().toJSON() as DOMRect),
    )
    for (const b of boxes) expect(Math.abs(b.width - b.height)).toBeLessThan(2)
    expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1)
  })

  test('on a phone the plates stack', async ({ browser }) => {
    const page = await browser.newPage(PHONE)
    await page.goto('/journal')
    const tops = await page.locator('main a.plate').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top))
    expect(new Set(tops.map(Math.round)).size).toBe(journal.length)
    expect(await sidewaysScroll(page)).toBe(0)
    await page.close()
  })
})

test.describe('a Journal story', () => {
  const titleSticker = (page: Page) => page.locator('[data-sticker="title"]')
  const marginStickers = (page: Page) => page.locator('[data-sticker="margin"]')

  test('at 1280 the title sticker shows and no margin sticker covers a photo', async ({ page }) => {
    await page.goto('/journal/eat-hack')
    await expect(titleSticker(page)).toBeVisible()
    await expect(marginStickers(page)).toHaveCount(journal[0].stickers!.length)
    for (const s of await marginStickers(page).all()) await expect(s).toBeVisible()
    const stickers = await marginStickers(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
    const media = await page
      .locator('main figure img, main figure video, main figure button')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
    expect(media.length).toBeGreaterThan(0)
    for (const s of stickers) for (const m of media) expect(intersects(s, m)).toBe(false)
  })

  test('on a phone only the title sticker shows', async ({ browser }) => {
    const page = await browser.newPage(PHONE)
    await page.goto('/journal/eat-hack')
    await expect(titleSticker(page)).toBeVisible()
    for (const s of await marginStickers(page).all()) await expect(s).toBeHidden()
    expect(await sidewaysScroll(page)).toBe(0)
    await page.close()
  })

  test('the video only plays once its button is pressed', async ({ page }) => {
    await page.goto('/journal/eat-hack')
    const video = page.locator('main video')
    await video.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1500)
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    await page.getByRole('button', { name: 'Play EAT HACK video' }).click()
    // Playing has started once the video is no longer paused, even while the
    // first seconds are still on their way.
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
  })

  test('each story ends with the next one, and the last wraps to the first', async ({ page }) => {
    for (const e of [journal[0], journal[journal.length - 1]]) {
      await page.goto(`/journal/${e.slug}`)
      const next = after(journal, e)
      const line = page.getByText('Next story:')
      await expect(line).toHaveText(`Next story: ${next.title}`)
      await expect(line.getByRole('link')).toHaveAttribute('href', `/journal/${next.slug}`)
    }
  })

  test('photos in a pair line up at the same height', async ({ page }) => {
    await page.goto('/journal/basketball')
    const heights = await page
      .locator('main figure img')
      .evaluateAll((imgs) => imgs.slice(0, 2).map((i) => Math.round(i.getBoundingClientRect().height)))
    expect(Math.abs(heights[0] - heights[1])).toBeLessThanOrEqual(1)
  })
})
