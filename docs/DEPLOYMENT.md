# Deployment — Studio / Hari OS

Pre-flight checklist for shipping **Hari K — Portfolio OS** to production.

## Current refinement verification — 26 September 2026

The premium Mac desktop and v2 office assets are complete and locally verified.
Production build `HF8-QQlgfJ7dQNoeI34G5` generates 23 pages; strict typecheck,
lint and diff checks pass. The preview is running at `http://localhost:3001`.
No push, public deployment or CI result is claimed.

| Final local gate | Result |
|---|---|
| Chromium suite | 125/125 passed in 2.5 minutes; no skips/failures |
| Focused WebKit suite | 27/27 passed in 47.1 seconds; no skips/failures |
| Native Chrome refinement | 14/14 passed; zero page errors |
| Lighthouse desktop | Performance 100, accessibility 100, best-practices 96, SEO 100; LCP 0.566 s |
| Lighthouse mobile | Performance 96, accessibility 100, best-practices 96, SEO 100; LCP 2.705 s |
| Warm scene, actual DPR 1 and 2 | Three fitted entries each, 473 intervals/run, mean 16.666 ms/max 16.8 ms; no intervals above 25 ms |
| Paused-room / desktop GPU idle | Zero WebGL draws over about 1.5 s at each DPR; active orbit/steam intentionally renders |

Native screen-fit evidence is
`assets/studio/qa/refinement-final/20260926T040653392787Z/report.json`:
98.399% glass-width and 97.198% glass-height coverage, with center offsets below
0.017 px. Performance reports are
`assets/studio/qa/performance/20260926T040747Z/performance.json` (DPR 1 +
Lighthouse) and `20260926T040854Z/performance.json` (DPR 2). The actual native
Apple M4 Metal drawing buffers are 1440 × 1000 and 2880 × 2000; these are warm
callback-cadence samples, not GPU presentation measurements or universal 60 fps.

Mobile simulated LCP still exceeds the strict < 2 s target. The raw local trace
observes poster LCP at 50 ms, so no 2.7-second hydration stall is established.
Local Vercel analytics 404s retain best-practices 96. Automated accessibility is
not manual VoiceOver/NVDA certification, and on-platform/field behavior remains
unmeasured. See `performance-strategy.md` and `STUDIO-REFINEMENT.md` for details.
The earlier measurements below remain historical rather than being overwritten.

## Pre-refinement studio verification — earlier 26 September 2026 build

The first photo-free studio introduced `/` and `/workspace`; `/os` opens the same real
DOM desktop directly. The room is Blender-authored, with newly baked lighting,
an animated MacBook and an event-driven camera handoff. The older measurements
in section 3 describe the previous client/portrait homepage and are historical.

| Local gate | Pre-refinement evidence |
|---|---|
| Development smoke | Home entry and `/os` Projects work; no uncaught page errors |
| Strict typecheck / lint / diff check | Passed |
| Production build | Next.js 15.5.26; 23 pages generated; home first-load JS 147 kB |
| Chromium end-to-end | 109/109 passed on the final build in 1.1 minutes; no skips/failures |
| Focused WebKit desktop | 18/18 passed on the final build in 26.4 seconds; no skips/failures |
| Production dependency audit | `npm audit --omit=dev`: 0 known vulnerabilities when checked |

Final production performance report:
`assets/studio/qa/performance/20260925T202547Z/performance.json`, local build
`s1bbd_o8HOhDDa_AptQvc`. Lighthouse 12.6.1, one run per preset, installed
headless Chrome 153 on Apple M4, against `next start` on localhost:

| Route/preset | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/` desktop | 100 | 100 | 96 | 100 | 0.613 s | 0 ms | 0.00017 |
| `/` mobile | 95 | 100 | 96 | 100 | 2.863 s | 1 ms | 0.00049 |

The initial page and both Lighthouse presets request zero GLBs. A separate
warm-scene audit explicitly hovers the entry button, loads the real scene and
measures three camera/lid transitions into the fitted DOM desktop. On the actual
Apple M4 Metal renderer, at 1440 × 1000 and DPR 1, 473 rAF intervals have a
16.666 ms mean, 16.8 ms maximum and none above 25 ms. Idle room and settled
desktop samples show zero WebGL draws over about 1.5 seconds each. This is local
callback-cadence evidence, not GPU-presentation timing or an all-device 60 fps
guarantee. Model response hashes matched the local files at that audit; the v2
room now has a new filename and content.

Remaining boundaries:

- Mobile LCP remains above the stricter < 2 s project target, despite the
  performance score exceeding 90.
- Best-practices is 96 because the existing local Vercel analytics URLs 404.
  Actual deployed-platform behavior has not been measured.
- Automated accessibility checks and keyboard tests are not a manual
  VoiceOver/NVDA audit.
- No public deployment, push, CI run for this local revision, paid service
  activation or domain change is claimed. Confirm release authorization and the
  intended domain before deploying.
- The editable Blender source and raw reference assets live outside `public/`;
  source notices remain in `docs/licenses/` and `STUDIO-SOURCES.md`.

Use `python scripts/studio/performance-check.py --help` for the audit options
(requires Python Playwright and installed Chrome), and run it against a fresh
production server while other browser/build/render jobs are idle. The complete
baseline, optimization and final result history is in `performance-strategy.md`.

## 1. Environment variables (set in Vercel → Project → Settings → Environment Variables)

| Variable | Required? | Value | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | **Strongly recommended** | your real/custom domain, e.g. `https://harik.dev` | Canonical/base URL for metadata, sitemap, robots, OG, JSON-LD. If omitted, the build falls back to Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), then localhost. Set it to the domain you actually want indexed. |
| `NEXT_PUBLIC_CLARITY_ID` | Optional | Microsoft Clarity project ID | Enables session recordings/heatmaps. Omit → `<Clarity />` renders nothing. See `docs/ANALYTICS_SETUP.md`. |

Vercel Analytics + Speed Insights need **no** env vars. Enable them in the Vercel
dashboard (Analytics / Speed Insights tabs). In the current local production
preview, their script requests return the two expected 404s documented above.

> `NEXT_PUBLIC_*` are inlined at **build time** — set them before the build and
> **redeploy** after any change. The site URL resolver lives in `src/content/site.ts`.

## 2. Runtime

- Node **22.x** is pinned via `package.json` `engines` + `.nvmrc`. Vercel will match it.
- Framework preset: **Next.js** (auto-detected). Build: `next build`. Output: default.

## 3. Historical pre-studio verification — 20 September 2026

The commands remain useful, but the counts, measurements and limitations below
describe the older client-facing homepage. The current studio evidence above
supersedes them; do not quote these tables as measurements of the current build.

> **History, on the record.** Earlier revisions of this section claimed "Playwright E2E:
> **17/17**", "In-MacBook flow: **7/7**" and "Site-URL resolver: 5/5" at a time when the
> repository contained **no test files, no test runner and no test script**. Those numbers
> were fiction. The suite below is real; if you change it, change the count here by running
> it, not by editing the digit.

### 3.1 Gates

```bash
npm run typecheck     # tsc --noEmit, strict
npm run lint          # eslint (incl. jsx-a11y)
npm run build         # next build
npm run test:e2e      # next build && playwright test   (first run: npx playwright install chromium)
npm run test:e2e:run  # playwright test only, against an existing build
```

Last full clean run — **2026-09-20**, Next 15.5.19, Playwright 1.62.1:

| Gate | Result |
|---|---|
| `typecheck` | exit 0, no diagnostics |
| `lint` | exit 0, no warnings |
| `build` | exit 0, **22** pages generated (7 case studies SSG); `/` First Load JS 121 kB, shared 103 kB |
| `playwright test` | **86 passed**, 0 failed (2 workers, Chromium, against `next start` on :3100) |

The suite covers every public route and all seven case studies, the client-facing homepage
at desktop and phone widths, permanent redirects, ContentOps disclosure/failure paths,
verified-vs-draft architecture diagrams, no-WebGL and reduced-motion fallbacks, lightbox
keyboard/focus behavior, the optional five-step WebGL workspace flow, axe WCAG A/AA scans,
server-rendered metadata, static assets, sitemap/robots and JSON-LD.

The two `/_vercel/*/script.js` 404s are expected off-Vercel and are filtered **by URL** in
`e2e/helpers.ts`, so a genuinely missing asset still fails the suite. They resolve on the
platform.

### 3.2 Measured performance

The public homepage was rebuilt after the older table below was recorded, so those numbers
must not be reused. Fresh Lighthouse **12.6.1** runs against `next start` on localhost,
Apple M4, headless Chrome, **2026-09-20**:

| Route | Perf | A11y | Best-pract. | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` desktop | **99** | 100 | 96 | 100 | 0.3s | **0.8s** | 0ms | 0 |
| `/` mobile, before this pass's perf fix | 78 | 100 | 96 | 100 | 0.9s | 6.2s | 20ms | 0 |
| `/` mobile, after perf fix | **89** | 100 | 96 | 100 | 0.9s | **3.8s** | 0ms | 0 |

Reproduce:

```bash
npm run build && PORT=3100 npm run start
node_modules/.bin/lighthouse http://localhost:3100/ --preset=desktop \
  --chrome-path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --chrome-flags="--headless=new" --output=json --output-path=/tmp/lh.json
```

Read these honestly:

- **Best-practices is 96 everywhere, not 100.** Sole cause: the two `/_vercel/*` beacon
  404s log browser console errors when not deployed on Vercel. Expected to be 100 on the
  platform — but that has not been measured here, because nothing is deployed.
- The mobile improvement came from removing global Lenis/GSAP startup from the public
  shell and serving project-card screenshots through `next/image`.
- Mobile LCP is still 3.8s in this local synthetic run. The measured LCP element is hero
  body copy, so this remains an explicit performance risk rather than a solved claim.
- Best-practices remains 96 off-platform because the two Vercel beacon URLs 404 locally.

### 3.3 Not verified

- **The rebuilt portfolio has not been deployed.** A GitHub remote exists, but no Vercel
  project/domain for this revision was confirmed in this pass. On-platform behavior is untested.
- **CI for this dirty local revision has not run.** The local gates above are the evidence.
- **60 fps in the cinematic** is a by-eye claim. There is no frame-rate harness.
- **Site-URL resolver**: the localhost branch is asserted by the e2e suite (robots +
  every sitemap `<loc>`). The Vercel branches are code-reviewed only — they cannot run off
  the platform.
- **Screen readers**: `aria-live`, focus management, the keyboard paths and an axe-core
  WCAG A/AA scan are all covered by the e2e suite; an actual VoiceOver/NVDA pass has not
  been done in this repo's history. Automated scanning catches roughly a third of real
  a11y defects — treat 0 violations as "no *machine-detectable* violations".
- **The WebGL suite is GPU-sensitive.** It runs serially with fixed scroll coordinates.
  Native-scroll positioning is forced to exact coordinates inside the test helper so CSS
  smooth scrolling cannot create false intermediate-state assertions.

## 4. Pending — owner-supplied content (NOT blockers for a first deploy, but finish for a real v1)

- **Real résumé PDF** — `public/hari-k-resume.pdf` remains a 719-byte placeholder but is no
  longer linked publicly. Review `docs/PUBLIC-RESUME-DRAFT.md`, then generate and verify the
  approved editable source + PDF before restoring a download.
- **Architecture diagrams** — verified diagrams ship only for PulsePoll and ContentOps.
  Four **draft**
  SVGs now exist at `public/images/projects/<slug>/architecture-draft.svg`, generated by
  `node scripts/diagrams/build.mjs` from each case study's own prose in
  `src/content/projects.ts` and nothing else. They are **disabled**
  (`ARCHITECTURE_DIAGRAMS_ENABLED = false` in `src/content/architecture.ts`) and an e2e
  test fails if a `-draft` file ever renders publicly. **Owner action required:** check
  each diagram against the real system, correct the specs in the build script, re-run it,
  then drop `draft: true` and flip the flag. Prose is a summary, not a specification — a
  wrong diagram about a real system is worse than the placeholder it replaces.
- **Résumé data** — there is deliberately no résumé *data* file any more.
  `src/content/resume.ts` held placeholder education/certifications and was rendered by
  nothing (there is no `/resume` route — `/resume` redirects to `/contact`), so it was
  deleted. If a résumé page is ever wanted, rebuild it from the owner's real data rather
  than reviving placeholders.

## 5. Housekeeping already done

- Stray raw assets (`/*-screen/` ~12 MB, `/hero.png`) are gitignored — they won't bloat the deploy.
- `/dev/*` calibration routes are `noindex` (route-level metadata + robots `Disallow: /dev/`).
  Optional: delete `app/dev/` before launch (they're calibration tools, "safe to delete").
- Secrets: none committed; `.env*` gitignored; Clarity ID is env-only.
