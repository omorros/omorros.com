import { expect, test, type Page } from '@playwright/test'
import { THEME_KEY } from '@/lib/theme'
import { siteConfig } from '@/lib/constants'

// The page shell: the running head, the footer and the light and dark modes.

const head = (page: Page) => page.getByRole('banner')
const footer = (page: Page) => page.getByRole('contentinfo')
const modeWord = (page: Page) => footer(page).getByRole('button')
// Both drawings are in the page and CSS hides one: the sun shows by day and
// names the switch "Dark mode", the moon shows by night and names it "Light
// mode". Check the drawing that shows and the name a screen reader hears.
async function expectWord(page: Page, word: 'Dark' | 'Light') {
  await expect(modeWord(page).locator(word === 'Dark' ? '.theme-to-dark' : '.theme-to-light')).toBeVisible()
  await expect(modeWord(page)).toHaveAccessibleName(`${word} mode`)
}
const isDark = (page: Page) => page.evaluate(() => document.documentElement.classList.contains('dark'))
const underlined = (page: Page, name: string) =>
  head(page)
    .getByRole('link', { name, exact: true })
    .evaluate((a) => getComputedStyle(a).textDecorationLine.includes('underline'))

test.describe('the running head', () => {
  test('on /projects it links the name home and underlines Projects alone', async ({ page }) => {
    await page.goto('/projects')
    const home = head(page).getByRole('link', { name: 'Oriol Morros' })
    await expect(home).toHaveAttribute('href', '/')
    expect(await underlined(page, 'Projects')).toBe(true)
    expect(await underlined(page, 'Work')).toBe(false)
    expect(await underlined(page, 'Journal')).toBe(false)
  })

  test('pages inside a section underline that section', async ({ page }) => {
    for (const [path, section] of [
      ['/projects/truevoice', 'Projects'],
      ['/hackathons', 'Projects'],
      ['/open-source', 'Work'],
      ['/journal/eat-hack', 'Journal'],
    ]) {
      await page.goto(path)
      expect(await underlined(page, section), `${section} on ${path}`).toBe(true)
    }
  })

  test('a page outside the sections underlines nothing', async ({ page }) => {
    await page.goto('/about')
    for (const section of ['Projects', 'Work', 'Journal']) {
      expect(await underlined(page, section), section).toBe(false)
    }
  })

  test('Home has no running head', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('contentinfo')).toBeVisible()
    await expect(head(page)).toHaveCount(0)
  })
})

test('the footer shows GitHub, LinkedIn, the email and the Dark switch', async ({ page }) => {
  await page.goto('/projects')
  await expect(footer(page).getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', siteConfig.links.github)
  await expect(footer(page).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', siteConfig.links.linkedin)
  await expect(footer(page).getByRole('link', { name: 'hola@omorros.com' })).toHaveAttribute(
    'href',
    'mailto:hola@omorros.com',
  )
  await expectWord(page, 'Dark')
})

// Centred like a book's colophon: one sentence with no arrows, and the mode
// switch under it, in the middle of the page, where a book prints its page
// number. On a phone the sentence wraps and stays centred.
for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test(`at ${viewport.width} wide the footer is one centred sentence with the switch under it`, async ({ browser }) => {
    const page = await browser.newPage({ viewport })
    await page.goto('/projects')
    await expect(footer(page).locator('p')).toHaveText('Find me on GitHub and LinkedIn, or email hola@omorros.com.')
    await expect(footer(page)).not.toContainText('↗')
    const text = (await footer(page).locator('p').boundingBox())!
    const button = (await modeWord(page).boundingBox())!
    const middle = viewport.width / 2
    expect(Math.abs(text.x + text.width / 2 - middle)).toBeLessThan(2)
    expect(await footer(page).locator('p').evaluate((el) => getComputedStyle(el).textAlign)).toBe('center')
    expect(Math.abs(button.x + button.width / 2 - middle)).toBeLessThan(2)
    expect(button.y).toBeGreaterThan(text.y + text.height)
    await page.close()
  })
}

test.describe('with a dark system setting and nothing stored', () => {
  test.use({ colorScheme: 'dark' })

  test('the page is dark before the body is parsed, and the footer word reads Light', async ({ page }) => {
    // Notes the class on <html> the moment <body> is created, before anything
    // in the body can paint or run.
    await page.addInitScript(() => {
      const record = (w: Window & { darkAtBody?: boolean }) => {
        w.darkAtBody = document.documentElement.classList.contains('dark')
      }
      new MutationObserver((_, observer) => {
        if (!document.body) return
        record(window)
        observer.disconnect()
      }).observe(document, { childList: true, subtree: true })
    })
    await page.goto('/projects', { waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(() => (window as Window & { darkAtBody?: boolean }).darkAtBody)).toBe(true)
    expect(await isDark(page)).toBe(true)
    await expectWord(page, 'Light')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(14, 14, 14)')
  })

  test('choosing Light is remembered over the system setting', async ({ page }) => {
    await page.goto('/projects')
    await modeWord(page).click()
    await expect.poll(() => isDark(page)).toBe(false)
    await expectWord(page, 'Dark')
    await page.reload()
    expect(await isDark(page)).toBe(false)
    await expectWord(page, 'Dark')
  })
})

test('clicking the word switches the mode, and the mode survives a reload', async ({ page }) => {
  await page.goto('/projects')
  expect(await isDark(page)).toBe(false)
  // The mode changes a frame after the press, once the browser has the old
  // page for the ink to spread over.
  await modeWord(page).click()
  await expect.poll(() => isDark(page)).toBe(true)
  await expectWord(page, 'Light')
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBe('dark')

  await page.reload()
  expect(await isDark(page)).toBe(true)
  await expectWord(page, 'Light')

  // The fade, or the ink in browsers with view transitions, only lasts for
  // the switch.
  await modeWord(page).click()
  await expect.poll(() => isDark(page)).toBe(false)
  await expect
    .poll(() => page.evaluate(() => ['theme-fade', 'data-flood'].some((k) => document.documentElement.classList.contains(k) || document.documentElement.hasAttribute(k))))
    .toBe(false)
})
