import { expect, test } from '@playwright/test'
import { journal } from '@/data/journal'
import { eventAndPlace, factsCells, groups, hackathonProjects, prizeLine, projects } from '@/data/projects'
import { rangeLabel } from '@/lib/format'
import { objectPosition } from './helpers'

// What every case study takes from the data: its title and description, the
// facts grid with when it was built and what it won, the award lines under
// the grid, the running head on Projects with no Back link, and the next
// project. Then how the plates crop their photos.

for (const [i, project] of projects.entries()) {
  test(`${project.title}: the header, the running head and the next project follow the data`, async ({ page }) => {
    await page.goto(`/projects/${project.slug}`, { waitUntil: 'domcontentloaded' })
    const header = page.locator('main header')
    await expect(header.locator('h1')).toHaveText(project.title)
    await expect(header.locator('h1 + p')).toHaveText(project.description)

    // The facts grid, cell by cell, in the order the data gives.
    const cells = header.locator('dl > div')
    const expected = factsCells(project)
    await expect(cells.locator('dt')).toHaveText(expected.map((c) => c.label))
    const cell = (label: string) => cells.filter({ has: page.locator('dt', { hasText: label }) }).locator('dd')
    await expect(cell('When'), 'the month and year it was built').toHaveText(rangeLabel(project.date, project.endDate))
    const where = eventAndPlace(project)
    if (where) await expect(cell('Event')).toHaveText(where)
    const awards = project.caseStudy.awards ?? []
    if (awards.length > 0) {
      await expect(cell('Result')).toHaveText(prizeLine(project) || awards.map((a) => a.title).join(' and '))
    }
    // Each award that describes itself gets a grey line under the grid.
    for (const a of awards) if (a.description) await expect(header).toContainText(a.description)
    expect(await header.innerText(), 'no middot').not.toContain('·')

    // The running head files the page under Projects, and there is no Back.
    const nav = page.getByRole('banner').getByRole('navigation')
    await expect(nav.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('main').getByRole('link', { name: /^Back/ })).toHaveCount(0)

    const next = projects[(i + 1) % projects.length]
    const line = page.getByText('Next project:')
    await expect(line).toHaveText(`Next project: ${next.title}`)
    await expect(line.getByRole('link')).toHaveAttribute('href', `/projects/${next.slug}`)
  })
}

// Plates appear on /projects (featured), /hackathons (wins) and /journal.
const listedOn = (slug: string) =>
  groups.featured.some((p) => p.slug === slug) ? '/projects' : hackathonProjects.some((p) => p.slug === slug) ? '/hackathons' : null

const framed = [
  ...projects.flatMap((p) => {
    const where = listedOn(p.slug)
    return p.caseStudy.cardFocus && where ? [{ name: p.title, where, href: `/projects/${p.slug}`, focus: p.caseStudy.cardFocus }] : []
  }),
  ...journal.flatMap((e) => (e.cardFocus ? [{ name: e.title, where: '/journal', href: `/journal/${e.slug}`, focus: e.cardFocus }] : [])),
]

for (const card of framed) {
  test(`${card.name}: its plate crops the photo at ${card.focus}`, async ({ page }) => {
    await page.goto(card.where, { waitUntil: 'domcontentloaded' })
    const media = page.locator(`main a.plate[href="${card.href}"]`).locator('img, video').first()
    await expect(media).toHaveCSS('object-position', objectPosition(card.focus))
  })
}
