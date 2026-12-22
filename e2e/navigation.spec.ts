import { expect, test } from '@playwright/test'
import { projects } from '@/content/projects'
import { siteConfig } from '@/content/site'
import { CASE_STUDIES, PAGES, ROUTES, hydrated, localPath } from './helpers'

/** Hosts a link may leave the site for, and why. */
const EXTERNAL_HOSTS = new Set([
  'github.com', // repos, pinned source files, upstream pull requests
  'hxrikumar.github.io', // live demos
  'www.linkedin.com', // profile
])

test.describe('header', () => {
  test('desktop header: wordmark, Work, About, Résumé and the toggle', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phone header has its own test')
    await page.goto('/about')
    const header = page.getByRole('banner')
    const nav = header.getByRole('navigation', { name: 'Main' })
    for (const [name, path] of [
      ['Work', '/work'],
      ['About', '/about'],
      ['Résumé', '/resume'],
    ]) {
      await nav.getByRole('link', { name, exact: true }).click()
      await expect(page).toHaveURL(path)
      await expect(page.locator('h1')).toBeVisible()
    }
    await header.getByRole('link', { name: siteConfig.name, exact: true }).click()
    await expect(page).toHaveURL('/')
    await expect(header.getByRole('button', { name: /theme/ })).toBeVisible()
  })

  test('phone header: Work, Résumé and the toggle only', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only')
    await page.goto('/')
    await hydrated(page)
    const header = page.getByRole('banner')
    const nav = header.getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link', { name: 'Work', exact: true })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Résumé', exact: true })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'About', exact: true })).toBeHidden()
    await expect(header.getByRole('button', { name: /theme/ })).toBeVisible()
    await expect(header.getByRole('link', { name: siteConfig.name, exact: true })).toBeVisible()

    // Everything in the header fits on one row inside the screen.
    const width = page.viewportSize()!.width
    for (const el of await header.locator('a:visible, button:visible').all()) {
      const box = (await el.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    }

    await nav.getByRole('link', { name: 'Work', exact: true }).click()
    await expect(page).toHaveURL('/work')
    await page.getByRole('banner').getByRole('link', { name: 'Résumé', exact: true }).click()
    await expect(page).toHaveURL('/resume')
  })
})

test('footer links go where they say', async ({ page }) => {
  await page.goto('/work')
  const footer = page.getByRole('contentinfo')
  await expect(footer).toContainText('Hari K, Chennai.')
  await expect(footer.getByRole('link', { name: 'Email' })).toHaveAttribute('href', `mailto:${siteConfig.email}`)
  await expect(footer.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', siteConfig.github)
  await expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', siteConfig.linkedin)
  await expect(footer.getByRole('link', { name: 'on GitHub' })).toHaveAttribute('href', siteConfig.sourceRepo)
  // The toggle lives in the header only.
  await expect(footer.getByRole('button')).toHaveCount(0)
  await footer.getByRole('link', { name: 'Résumé' }).click()
  await expect(page).toHaveURL('/resume')
})

test('the skip link is the first stop and moves focus to the main content', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a keyboard')
  await page.goto('/work/switchboard')
  await hydrated(page)
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main$/)
  await expect(page.locator('main#main')).toBeFocused()
  // The next Tab lands inside main, past the header.
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('main'))).toBe(true)
})

test.describe('case study links', () => {
  test('back link and previous/next follow the project order and wrap around', async ({ page }) => {
    for (const [i, project] of projects.entries()) {
      await page.goto(`/work/${project.slug}`)
      const prev = projects[(i - 1 + projects.length) % projects.length]
      const next = projects[(i + 1) % projects.length]
      await expect(page.getByRole('link', { name: 'All work' }).first()).toHaveAttribute('href', '/work')
      const pager = page.getByRole('navigation', { name: 'More case studies' })
      await expect(pager.getByRole('link', { name: `Previous ${prev.name}` })).toHaveAttribute('href', `/work/${prev.slug}`)
      await expect(pager.getByRole('link', { name: `Next ${next.name}` })).toHaveAttribute('href', `/work/${next.slug}`)
    }
  })

  test('clicking back, next and previous navigates', async ({ page }) => {
    await page.goto(CASE_STUDIES[0])
    await page.getByRole('navigation', { name: 'More case studies' }).getByRole('link', { name: /^Next/ }).click()
    await expect(page).toHaveURL(CASE_STUDIES[1])
    await expect(page.locator('h1')).toHaveText(projects[1].name)
    await page.getByRole('navigation', { name: 'More case studies' }).getByRole('link', { name: /^Previous/ }).click()
    await expect(page).toHaveURL(CASE_STUDIES[0])
    await page.getByRole('link', { name: 'All work' }).first().click()
    await expect(page).toHaveURL('/work')
  })

  test('work rows link to their case studies with visible text', async ({ page }) => {
    for (const route of ['/', '/work']) {
      await page.goto(route)
      for (const p of projects) {
        await expect(page.locator(`main a[href="/work/${p.slug}"]`).first(), `${route} -> ${p.slug}`).toBeVisible()
      }
    }
  })
})

test('every link on every page resolves, and external links go to expected hosts', async ({ page, request, isMobile }) => {
  test.skip(isMobile, 'the crawl does not depend on the viewport')
  test.setTimeout(60_000)
  const internal = new Set<string>()
  const anchors: { from: string; id: string }[] = []
  const external = new Set<string>()

  for (const route of PAGES) {
    await page.goto(route)
    const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((a) => a.getAttribute('href')!))
    for (const raw of hrefs) {
      const href = localPath(raw)
      expect(href, `${route} has an empty link`).not.toBe('')
      expect(href.startsWith('tel:'), `${route} links a phone number`).toBe(false)
      if (href.startsWith('#')) anchors.push({ from: route, id: href.slice(1) })
      else if (href.startsWith('/')) internal.add(href)
      else external.add(href)
    }
  }

  // Same-page anchors point at an element that exists.
  for (const { from, id } of anchors) {
    await page.goto(from)
    await expect(page.locator(`[id="${id}"]`), `${from} #${id}`).toHaveCount(1)
  }

  // Each internal URL once. Hash targets are checked on the page they point at.
  const pages = new Map<string, string>()
  for (const href of internal) {
    const [path, hash] = href.split('#')
    if (!pages.has(path)) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)
      pages.set(path, await response.text())
    }
    if (hash) expect(pages.get(path), href).toContain(`id="${hash}"`)
  }
  // The crawl reached every route.
  for (const route of ROUTES) expect(pages.has(route) || route === '/', `nothing links to ${route}`).toBe(true)

  for (const href of external) {
    if (href.startsWith('mailto:')) {
      expect(href).toBe(`mailto:${siteConfig.email}`)
      continue
    }
    const url = new URL(href)
    expect(url.protocol, href).toBe('https:')
    expect(EXTERNAL_HOSTS.has(url.host), `unexpected host in ${href}`).toBe(true)
    if (url.host === 'github.com') {
      const owner = url.pathname.split('/')[1]
      expect(['HXRIkumar', 'promptfoo', '567-labs'], href).toContain(owner)
    }
    if (url.host === 'hxrikumar.github.io') expect(url.pathname, href).toMatch(/^\/[^/]+\/$/)
  }
})
