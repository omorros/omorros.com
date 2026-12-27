import { expect, test, type Page } from '@playwright/test'
import { projects } from '@/data/projects'
import { PHONE, sidewaysScroll } from './helpers'

// The walkthrough on a case study: a pinned browser window that changes as its
// steps scroll past, a window per step on a phone, and the large view.

const walk = (page: Page) => page.locator('[data-walkthrough]')
const pinned = (page: Page) => page.locator('[data-pinned]')
const viewer = (page: Page) => page.getByRole('dialog', { name: 'Screens' })

// Bring a step's middle to the middle of the window.
const scrollToStep = (page: Page, i: number) =>
  page.locator('.walk-step').nth(i).evaluate((li) => {
    const r = li.getBoundingClientRect()
    window.scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' })
  })

for (const project of projects) {
  const steps = project.caseStudy.story.walkthrough?.steps
  if (!steps) continue
  const path = `/projects/${project.slug}`

  for (const height of [640, 800, 1100]) {
    test(`${project.title}: at ${height}px tall, each step scrolls in level with its own screen, all of it in view`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height })
      await page.goto(path)
      for (const i of [...steps.keys(), 1, 0]) {
        await scrollToStep(page, i)
        await expect(page.locator('.walk-step[data-on] h3')).toHaveText(steps[i].title)
        const on = pinned(page).locator('[data-screen="on"]')
        await expect(on).toHaveCount(1)
        await expect(on.locator('img')).toHaveAttribute('alt', steps[i].image.alt)
        await expect(on.locator('> span')).toHaveCount((steps[i].points ?? []).filter((p) => p.at).length)
        const box = (await pinned(page).getByRole('button').boundingBox())!
        expect(box.y).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height).toBeLessThanOrEqual(height)
        const text = (await page.locator('.walk-step[data-on] .walk-text').boundingBox())!
        expect(Math.abs(text.y + text.height / 2 - (box.y + box.height / 2)), 'text level with the window').toBeLessThan(60)
      }
    })
  }

  test(`${project.title}: a screen opens as large as the window allows, goes round by word and arrow key, and closes on a click`, async ({ page }) => {
    await page.goto(path)
    await scrollToStep(page, 1)
    await expect(page.locator('.walk-step[data-on] h3')).toHaveText(steps[1].title)
    const button = pinned(page).getByRole('button')
    await button.click()
    await expect(viewer(page).locator('img')).toHaveAttribute('alt', steps[1].image.alt)
    const size = (await viewer(page).locator('img').boundingBox())!
    const view = page.viewportSize()!
    expect(Math.max(size.width / view.width, size.height / view.height)).toBeGreaterThan(0.75)
    expect(size.y + size.height).toBeLessThan(view.height)
    await viewer(page).getByRole('button', { name: 'Next' }).click()
    await expect(viewer(page).locator('img')).toHaveAttribute('alt', steps[2].image.alt)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(viewer(page).locator('img')).toHaveAttribute('alt', steps[steps.length - 1].image.alt)
    await viewer(page).getByRole('button', { name: 'Next' }).click()
    await expect(viewer(page).locator('img')).toHaveAttribute('alt', steps[0].image.alt)
    await viewer(page).locator('img').click()
    await expect(viewer(page)).toBeHidden()
    await expect(button).toBeFocused()
    await button.click()
    await page.keyboard.press('Escape')
    await expect(viewer(page)).toBeHidden()
    await expect(button).toBeFocused()
  })

  test(`${project.title}: every large screen loads`, async ({ page }) => {
    await page.goto(path)
    await scrollToStep(page, 0)
    await pinned(page).getByRole('button').click()
    for (const s of steps) {
      const img = viewer(page).locator('img')
      await expect(img).toHaveAttribute('alt', s.image.alt)
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
      await viewer(page).getByRole('button', { name: 'Next' }).click()
    }
  })

  test.describe('on a phone', () => {
    test.use(PHONE)
    test(`${project.title}: every step has its own window, which opens large`, async ({ page }) => {
      await page.goto(path)
      await expect(pinned(page)).toBeHidden()
      const windows = walk(page).locator('ol').first().getByRole('button', { name: 'Enlarge screen' })
      await expect(windows).toHaveCount(steps.length)
      await windows.nth(2).click()
      await expect(viewer(page).locator('img')).toHaveAttribute('alt', steps[2].image.alt)
      await viewer(page).getByRole('button', { name: 'Close' }).click()
      await expect(viewer(page)).toBeHidden()
      expect(await sidewaysScroll(page)).toBe(0)
    })
  })
}
