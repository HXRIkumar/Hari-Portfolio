import { test } from '@playwright/test'

// Temporary reconnaissance — deleted before the task commit.
test('probe boot scroll', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(2500)

  const geom = await page.evaluate(() => {
    const track = document.querySelector('section[aria-label="Hari K — workspace"]')
    return {
      hasLenis: '__lenis' in window,
      trackTop: (track as HTMLElement | null)?.offsetTop ?? null,
      trackH: (track as HTMLElement | null)?.offsetHeight ?? null,
      vh: window.innerHeight,
    }
  })
  console.log('GEOM', JSON.stringify(geom))

  for (const tp of [0, 0.35, 0.55, 0.65, 0.75, 0.95]) {
    await page.evaluate((frac) => {
      const track = document.querySelector(
        'section[aria-label="Hari K — workspace"]',
      ) as HTMLElement
      const scrollable = track.offsetHeight - window.innerHeight
      const y = track.offsetTop + frac * scrollable
      const l = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } })
        .__lenis
      if (l) l.scrollTo(y, { immediate: true })
      else window.scrollTo(0, y)
    }, tp)
    await page.waitForTimeout(700)
    const st = await page.evaluate(() => {
      const g = document.querySelector('[role="group"][aria-label="Hari K — workspace browser"]')
      const wrap = g?.closest('div[style]') as HTMLElement | null
      // the ref'd wrapper is the direct positioned parent of the browser group
      const parent = g?.parentElement as HTMLElement | null
      return {
        scrollY: Math.round(window.scrollY),
        groupFound: !!g,
        parentOpacity: parent?.style.opacity ?? null,
        parentInert: parent?.hasAttribute('inert') ?? null,
        parentW: parent?.style.width ?? null,
        wrapTag: wrap?.tagName ?? null,
        tabsVisible: !!document.querySelector('nav[aria-label="Sections"]'),
        liveText: document.querySelector('[role="status"]')?.textContent ?? null,
      }
    })
    console.log('TP', tp, JSON.stringify(st))
  }
})
