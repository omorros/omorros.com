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
    expect(await isDark(page)).toBe(false)
    await expectWord(page, 'Dark')
    await page.reload()
    expect(await isDark(page)).toBe(false)
    await expectWord(page, 'Dark')
  })
})

test('clicking the word switches the mode, and the mode survives a reload', async ({ page }) => {
  await page.goto('/projects')
  expect(await isDark(page)).toBe(false)
  await modeWord(page).click()
  expect(await isDark(page)).toBe(true)
  await expectWord(page, 'Light')
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBe('dark')

  await page.reload()
  expect(await isDark(page)).toBe(true)
  await expectWord(page, 'Light')

  // The fade class only lasts for the switch.
  await modeWord(page).click()
  expect(await isDark(page)).toBe(false)
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('theme-fade'))).toBe(false)
})
