import { expect, test, type Locator, type Page } from '@playwright/test'
import { eventName, groups, hackathonProjects, prizeLine, winsRanking } from '@/data/projects'
import { rangeLabel } from '@/lib/format'
import { PHONE, sidewaysScroll } from './helpers'

// /projects and /hackathons: the plates, the wins in their order, the more
// projects list, and BK-Shoot's cover clip, which plays once and rests.

// The wins as the spec words them, in the order they are listed.
const WINS = [
  ['Lantern', 'Overall Winner and Best Use of fal'],
  ['TrueVoice', 'Overall Winner'],
  ['WILDSCAN', 'Overall Winner'],
  ['OffBabel', 'Cosine Track Winner and EXO Labs Track Winner'],
  ['Echo', 'Track Winner'],
  ['Basket', 'Track Winner'],
  ['Hamyway City', 'People’s Choice'],
]

const ranked = winsRanking(hackathonProjects)
const slugOf = (title: string) => hackathonProjects.find((p) => p.title === title)!.slug

const main = (page: Page) => page.getByRole('main')
const winsList = (page: Page) => page.getByRole('region', { name: 'Nine wins at seven hackathons' }).getByRole('listitem')
// The plates: the links in main that hold a picture.
const plates = (page: Page) => main(page).locator('a.plate')
const bkPlate = (page: Page) => main(page).locator('a.plate[href="/projects/bk-shoot"]')
const bkVideo = (page: Page) => bkPlate(page).locator('video')

// Top-left corner, width and height of each element.
const boxes = (list: Locator) =>
  list.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y + window.scrollY), w: r.width, h: r.height }
    }),
  )

test.describe('/projects', () => {
  test('opens with the title and both intro paragraphs, links included', async ({ page }) => {
    await page.goto('/projects')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projects')
    const intro = main(page).locator('p').filter({ hasText: 'I never really stop building.' })
    await expect(intro.getByRole('link', { name: 'SnapShelf' })).toHaveAttribute('href', '/projects/snapshelf')
    const second = main(page).locator('p').filter({ hasText: 'Others come from hackathon weekends around London' })
    await expect(second.getByRole('link', { name: 'hackathons page' })).toHaveAttribute('href', '/hackathons')
  })

  test('six plates, two across at 3:2, in the featured order, each with its date and description', async ({ page }) => {
    await page.goto('/projects')
    await expect(plates(page)).toHaveCount(groups.featured.length)
    for (const [i, p] of groups.featured.entries()) {
      const plate = plates(page).nth(i)
      await expect(plate).toHaveAttribute('href', `/projects/${p.slug}`)
      await expect(plate.locator('.plate-name')).toHaveText(p.title)
      await expect(plate.locator('.dot-value')).toHaveText(rangeLabel(p.date, p.endDate))
      await expect(plate).toContainText(p.description)
    }
    const frames = await boxes(plates(page).locator(':scope > :first-child'))
    for (let i = 0; i < frames.length; i += 2) {
      expect(frames[i].y, `row ${i / 2 + 1} sits level`).toBe(frames[i + 1].y)
      expect(frames[i + 1].x).toBeGreaterThan(frames[i].x)
    }
    for (const f of frames) expect(f.w / f.h).toBeCloseTo(1.5, 1)
  })

  test('the wins heading is counted from the data, with the year under it', async ({ page }) => {
    await page.goto('/projects')
    await expect(page.getByRole('heading', { level: 2, name: 'Nine wins at seven hackathons' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Nine wins at seven hackathons' })).toContainText(
      'All of them in 2026.',
    )
  })

  test('the wins read overall first, then tracks, then the public vote, each linking to its case study', async ({ page }) => {
    await page.goto('/projects')
    const rows = winsList(page)
    await expect(rows).toHaveCount(WINS.length)
    for (const [i, [title, prize]] of WINS.entries()) {
      const link = rows.nth(i).getByRole('link')
      await expect(link).toHaveAttribute('href', `/projects/${slugOf(title)}`)
      await expect(link.locator(':scope > div')).toHaveText(title)
      await expect(link.locator('.dot-value')).toHaveText(prize)
    }
    // The page and the helper agree, so a new win lands where the data says.
    expect(ranked.map((p) => [p.title, prizeLine(p)])).toEqual(WINS)
  })

  test('more projects list each one with its dates and description, linking to its case study', async ({ page }) => {
    await page.goto('/projects')
    const more = page.getByRole('region', { name: 'More projects' }).getByRole('listitem')
    await expect(more).toHaveCount(groups.more.length)
    for (const [i, p] of groups.more.entries()) {
      const link = more.nth(i).getByRole('link')
      await expect(link).toHaveAttribute('href', `/projects/${p.slug}`)
      await expect(link.locator('.dot-value')).toHaveText(rangeLabel(p.date, p.endDate))
      await expect(more.nth(i)).toContainText(p.description)
    }
  })

  test.describe('on a phone', () => {
    test.use(PHONE)

    test('each prize sits under its name with no dots, and nothing scrolls sideways', async ({ page }) => {
      await page.goto('/projects')
      const rows = winsList(page)
      for (let i = 0; i < WINS.length; i++) {
        const row = rows.nth(i)
        await expect(row.locator('.dot-leader')).toBeHidden()
        const name = (await row.getByRole('link').locator(':scope > div').boundingBox())!
        const prize = (await row.locator('.dot-value').boundingBox())!
        expect(prize.y, `${WINS[i][0]}: prize under the name`).toBeGreaterThanOrEqual(name.y + name.height - 1)
        expect(Math.round(prize.x)).toBe(Math.round(name.x))
      }
      // The plates stack, one across.
      const frames = await boxes(plates(page).locator(':scope > :first-child'))
      expect(frames[1].y).toBeGreaterThan(frames[0].y + frames[0].h)
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0)
    })
  })
})

test.describe('/hackathons', () => {
  test('opens with the title and the counted lead', async ({ page }) => {
    await page.goto('/hackathons')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hackathons')
    await expect(main(page)).toContainText('Nine wins at seven hackathons in London, all in 2026.')
  })

  test('seven plates, all the same size, two across, in the wins order', async ({ page }) => {
    await page.goto('/hackathons')
    await expect(plates(page)).toHaveCount(WINS.length)
    for (const [i, [title, prize]] of WINS.entries()) {
      const plate = plates(page).nth(i)
      const p = ranked[i]
      await expect(plate).toHaveAttribute('href', `/projects/${slugOf(title)}`)
      await expect(plate.locator('.plate-name')).toHaveText(title)
      await expect(plate.locator('.dot-value')).toHaveText(rangeLabel(p.date, p.endDate))
      await expect(plate).toContainText(prize)
      const event = eventName(p)!
      await expect(plate).toContainText(event)
      await expect(plate, 'the event without its place').not.toContainText('London')
    }
    const frames = await boxes(plates(page).locator(':scope > :first-child'))
    for (const f of frames) {
      expect(f.w).toBe(frames[0].w)
      expect(f.h).toBe(frames[0].h)
      expect(f.w / f.h).toBeCloseTo(1.5, 1)
    }
    expect(frames[0].y).toBe(frames[1].y)
    expect(frames[1].x).toBeGreaterThan(frames[0].x)
    // Hamyway City sits alone on the last row, on the left.
    expect(frames[6].x).toBe(frames[0].x)
    expect(frames[6].y).toBeGreaterThan(frames[5].y)
  })

  test('the prize is in ink and the event in grey', async ({ page }) => {
    await page.goto('/hackathons')
    const plate = plates(page).first()
    const colour = (text: string) =>
      plate.getByText(text, { exact: true }).evaluate((el) => getComputedStyle(el).color)
    const ink = await page.evaluate(() => getComputedStyle(document.body).color)
    expect(await colour(prizeLine(ranked[0]))).toBe(ink)
    expect(await colour(eventName(ranked[0])!)).not.toBe(ink)
  })

  test.describe('on a phone', () => {
    test.use(PHONE)

    test('the plates stack and nothing scrolls sideways', async ({ page }) => {
      await page.goto('/hackathons')
      const frames = await boxes(plates(page).locator(':scope > :first-child'))
      expect(frames[1].y).toBeGreaterThan(frames[0].y + frames[0].h)
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0)
    })
  })
})

test.describe("BK-Shoot's cover clip", () => {
  test('waits off screen, then plays once when scrolled to, rests on its last frame, and replays on hover', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    const clipRequests: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('card-once.mp4')) clipRequests.push(r.url())
    })
    await page.goto('/projects')

    // Before it is near the screen the first frame shows and the clip has
    // not been fetched.
    const video = bkVideo(page)
    await expect(video).toHaveCount(1)
    expect(await video.evaluate((v: HTMLVideoElement) => v.loop)).toBe(false)
    expect(await video.getAttribute('preload')).toBe('none')
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true)
    expect(await video.getAttribute('aria-hidden')).toBe('true')
    expect(clipRequests).toEqual([])
    const poster = bkPlate(page).locator('img')
    await expect(poster).toHaveAttribute('src', /card-first\.jpg/)

    await bkPlate(page).scrollIntoViewIfNeeded()
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.ended), { timeout: 20_000 })
      .toBe(true)

    // It rests on its last frame: still shown, not looping, not restarting.
    expect(await video.evaluate((v: HTMLVideoElement) => v.loop)).toBe(false)
    await expect(video).toHaveCSS('opacity', '1')
    await page.waitForTimeout(1000)
    const rest = await video.evaluate((v: HTMLVideoElement) => ({
      paused: v.paused,
      atEnd: v.duration - v.currentTime < 0.2,
    }))
    expect(rest).toEqual({ paused: true, atEnd: true })

    // Pointing at it plays it again from the start.
    await page.mouse.move(2, 2)
    await video.hover()
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime < 5)).toBe(true)
  })

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('never renders the clip and shows the last frame as a still', async ({ page }) => {
      await page.goto('/projects')
      await bkPlate(page).scrollIntoViewIfNeeded()
      await expect(bkPlate(page).locator('img')).toHaveAttribute('src', /card-last\.jpg/)
      await page.waitForTimeout(1500)
      await expect(bkVideo(page)).toHaveCount(0)
    })
  })

  test.describe('with Save-Data on', () => {
    test('never renders the clip and shows the last frame as a still', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })
      })
      const clipRequests: string[] = []
      page.on('request', (r) => {
        if (r.url().includes('card-once.mp4')) clipRequests.push(r.url())
      })
      await page.goto('/projects')
      await bkPlate(page).scrollIntoViewIfNeeded()
      await expect(bkPlate(page).locator('img')).toHaveAttribute('src', /card-last\.jpg/)
      await page.waitForTimeout(1500)
      await expect(bkVideo(page)).toHaveCount(0)
      expect(clipRequests).toEqual([])
    })
  })
})
