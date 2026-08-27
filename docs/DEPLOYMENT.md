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

## 3. What's verified (end-to-end, this build)

- `npm run typecheck` / `lint` / `build` all clean; 17 pages prerendered (4 case studies SSG).
- Playwright E2E against `next start`: **17/17** — gallery lightbox (open/next/prev/Esc/focus-return),
  covers on `/work` + mobile, no console/page errors (the two `/_vercel/*/script.js`
  404s are expected off-Vercel and resolve on the platform).
- In-MacBook flow: **7/7** — open project → case study → gallery → full-screen lightbox → close.
- Site-URL resolver: 5/5 across explicit / Vercel-prod / preview / local.
- Routes, SEO endpoints (`sitemap.xml`, `robots.txt`, `opengraph-image`), 404, and all
  assets serve correctly in production mode.

## 4. Pending — owner-supplied content (NOT blockers for a first deploy, but finish for a real v1)

- **Real résumé PDF** — `public/hari-k-resume.pdf` is a 719-byte placeholder wired to the
  "Download Resume" CTAs and the contact terminal. Replace the file in place (same path);
  then drop `placeholder: true` on the resume item in `src/components/contact/TerminalContact.tsx`.
- **Architecture diagrams** — each `/work/[slug]` case study has a badged placeholder
  "Architecture" section (`src/components/sections/ProjectCaseStudy.tsx`). Supply diagrams to wire in.
- **Résumé data** — `src/content/resume.ts` has placeholder education/certifications, but note
  it is **not rendered anywhere** (no `/resume` route), so it's invisible until a resume page exists.

## 5. Housekeeping already done

- Stray raw assets (`/*-screen/` ~12 MB, `/hero.png`) are gitignored — they won't bloat the deploy.
- `/dev/*` calibration routes are `noindex` (route-level metadata + robots `Disallow: /dev/`).
  Optional: delete `app/dev/` before launch (they're calibration tools, "safe to delete").
- Secrets: none committed; `.env*` gitignored; Clarity ID is env-only.
