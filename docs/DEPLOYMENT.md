# Deployment — Vercel (v1)

Pre-flight checklist for shipping **Hari K — Portfolio OS** to production.

## 1. Environment variables (set in Vercel → Project → Settings → Environment Variables)

| Variable | Required? | Value | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | **Strongly recommended** | your real/custom domain, e.g. `https://harik.dev` | Canonical/base URL for metadata, sitemap, robots, OG, JSON-LD. If omitted, the build falls back to Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), then localhost. Set it to the domain you actually want indexed. |
| `NEXT_PUBLIC_CLARITY_ID` | Optional | Microsoft Clarity project ID | Enables session recordings/heatmaps. Omit → `<Clarity />` renders nothing. See `docs/ANALYTICS_SETUP.md`. |

Vercel Analytics + Speed Insights need **no** env vars — they auto-enable on Vercel
(and no-op locally). Enable them in the Vercel dashboard (Analytics / Speed Insights tabs).

> `NEXT_PUBLIC_*` are inlined at **build time** — set them before the build and
> **redeploy** after any change. The site URL resolver lives in `src/content/site.ts`.

## 2. Runtime

- Node **22.x** is pinned via `package.json` `engines` + `.nvmrc`. Vercel will match it.
- Framework preset: **Next.js** (auto-detected). Build: `next build`. Output: default.

## 3. What's verified — and how you check it yourself

Everything in this section is reproducible with the commands shown. Nothing here is a
number someone remembered.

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

Last full run — **2026-08-28**, Node 22.23.1, Next 15.5.19, Playwright 1.62.1:

| Gate | Result |
|---|---|
| `typecheck` | exit 0, no diagnostics |
| `lint` | exit 0, no warnings |
| `build` | exit 0, **17** pages prerendered (4 case studies SSG); `/` First Load JS 141 kB, shared 103 kB |
| `playwright test` | **64 passed**, 0 failed (~2 min, 2 workers, chromium, against `next start` on :3100) |

The 64 tests, by area: **11** routes (all 7 real routes 200 + exactly one `h1` + zero
console/page/failed-request errors; a real 404 page; `robots.txt` + `sitemap.xml` origins;
dependent static assets; JSON-LD parses with Person + WebSite) · **6** legacy redirects
(`/research`, `/experience`, `/resume` — raw 308 + `Location`, and a real navigation) ·
**5** no-3D fallbacks (reduced-motion, no-WebGL2, phone viewport, Save-Data all reach
`FlatWorkspace` with zero canvas / zero GLB / zero three chunk; plus a GLB-abort case
proving the error boundary degrades instead of dying) · **7** lightbox keyboard contract
(open, arrow wrap both ways, Esc, close button, backdrop, 8-stop focus trap, scroll lock) ·
**5** boot cinematic at fixed scroll positions (hero owns scroll 0 with the browser `inert`;
at track progress 0.55 the canvas is mounted, the GLB fetched, the hero faded and the
in-screen browser opaque, interactive and projected; at 0.95 the laptop has receded; tabs
announce via `aria-live`; a project opens in-screen, moves focus, and Back returns) ·
**2** route loading-state motion contract (the sweep animates normally; under reduced
motion it freezes and the bar stays — see the spec header for why the router-level
behaviour is deliberately not asserted) · **4** architecture-diagram invariant (no
`-draft` diagram may ever reach a visitor; the placeholder and its badge are still there) ·
**12** accessibility (axe-core WCAG 2.0/2.1/2.2 A+AA on all 7 routes, the 404 page and the
open lightbox dialog — 0 violations; plus alt-text quality, heading order and JSON-LD
shape, which axe cannot check) · **12** metadata (per-route title/description/canonical/
og:url/og:image/og:image:alt/robots read from the SERVER response, titles and descriptions
unique, every og:image actually serves, case studies share their own screenshot, `/dev/*`
noindex).

The two `/_vercel/*/script.js` 404s are expected off-Vercel and are filtered **by URL** in
`e2e/helpers.ts`, so a genuinely missing asset still fails the suite. They resolve on the
platform.

### 3.2 Measured performance

Lighthouse **13.4.1**, `next start` on localhost, Apple M4, headless Chrome, median of
repeated runs, **2026-08-28**:

| Route | Perf | A11y | Best-pract. | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` desktop | 97–98 | 100 | 96 | 100 | 0.2s | 1.1–1.2s | 0ms | 0 |
| `/work` desktop | 100 | 100 | 96 | 100 | — | 0.8s | 0ms | 0 |
| `/contact` desktop | 100 | 100 | 96 | 100 | — | 0.8s | 0ms | 0 |
| `/work/talentgraph-ai` desktop | 100 | 100 | 96 | 100 | — | 0.7s | 0ms | 0 |
| `/` mobile (LH default throttling) | 84 | 100 | 96 | 100 | 0.8s | 4.5s | 0ms | 0 |

Reproduce:

```bash
npm run build && PORT=3100 npm run start
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  npx lighthouse@13 http://localhost:3100/ --preset=desktop \
  --chrome-flags="--headless=new" --output=json --output-path=/tmp/lh.json
```

Read these honestly:

- **Best-practices is 96 everywhere, not 100.** Sole cause: the two `/_vercel/*` beacon
  404s log browser console errors when not deployed on Vercel. Expected to be 100 on the
  platform — but that has not been measured here, because nothing is deployed.
- **`/` desktop is 97–98, not 100.** Repeated runs agree. The first run of a cold session
  measured 60 with 1,870ms TBT; that was contention from a concurrent download on the same
  machine, not the site. Always discard a cold first run.
- **`/` mobile is 84 with LCP 4.5s** — the biggest honest gap between this site's docs and
  its behaviour. Lighthouse names the LCP element as the hero photo served through
  `/_next/image`, and reports `fetchpriority=high` missing from its preload request. Note
  this also contradicts `docs/performance-strategy.md`'s "LCP element is hero **DOM text**":
  measurably, it is the image. Not yet fixed; no fix has been attempted in this pass.
- The previously documented "desktop 100/100/100/100, mobile Performance 99 / LCP 1.6s"
  does **not** reproduce and has been replaced by the table above.

### 3.3 Not verified

- **Nothing has been deployed.** No Vercel project, no domain, no remote — so every
  on-platform claim (Vercel-resolved base URL, beacons loading, edge caching) is untested.
- **CI has never run.** `.github/workflows/ci.yml` exists and its commands all pass
  locally, but with no remote configured GitHub has never executed it.
- **60 fps in the cinematic** is a by-eye claim. There is no frame-rate harness.
- **Site-URL resolver**: the localhost branch is asserted by the e2e suite (robots +
  every sitemap `<loc>`). The Vercel branches are code-reviewed only — they cannot run off
  the platform.
- **Screen readers**: `aria-live`, focus management, the keyboard paths and an axe-core
  WCAG A/AA scan are all covered by the e2e suite; an actual VoiceOver/NVDA pass has not
  been done in this repo's history. Automated scanning catches roughly a third of real
  a11y defects — treat 0 violations as "no *machine-detectable* violations".
- **One known intermittent test**: `e2e/cinematic.spec.ts` "a project opens as a case
  study in-screen" failed once in six consecutive full-suite runs and has never failed in
  isolation. It mounts a real WebGL scene and is the slowest test in the suite; the file is
  pinned to serial mode with a 120s timeout and CI retries once. If it becomes frequent,
  the cause is contention, not the site.

## 4. Pending — owner-supplied content (NOT blockers for a first deploy, but finish for a real v1)

- **Real résumé PDF** — `public/hari-k-resume.pdf` is a 719-byte placeholder wired to the
  "Download Resume" CTAs and the contact terminal. Replace the file in place (same path);
  then drop `placeholder: true` on the resume item in `src/components/contact/TerminalContact.tsx`.
- **Architecture diagrams** — each `/work/[slug]` case study has a badged placeholder
  "Architecture" section (`src/components/sections/ProjectCaseStudy.tsx`). Four **draft**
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
