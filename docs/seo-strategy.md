# SEO Strategy

The hard problem with this kind of site: content that *feels* like it lives inside a 3D
canvas must still be fully crawlable. Our architecture solves it at the root — the workspace
is **real, server-rendered, routed DOM**, and the 3D is enhancement layered on top. This doc
is the concrete plan, not hand-waving.

---

## 1. The crawlability stance (why this works)

- Every section is a **real route** (`/`, `/work`, `/work/[slug]`, `/research`, `/resume`,
  `/experience`, `/contact`) rendered as a **Server Component / SSG**. Crawlers get complete,
  semantic HTML with no JS execution required.
- The `<canvas>` and the cinematic add nothing to the DOM a crawler needs; they are
  `aria-hidden`/presentational enhancement.
- The brief `<Html transform>` boot overlay contains only decorative boot text — **no unique
  content lives only there.** All real content is in the routed DOM (this is also the a11y
  rule). So there is no "content trapped in WebGL/Drei Html" problem to solve, by design.
- Soft-navigation for the "instant OS" feel is layered over real URLs (App Router), so shared
  links and crawler hits resolve to full pages, and history/back works.

> If we had followed the spec's "render the whole app via `<Html transform>`" literally, SEO
> and a11y would both be compromised. The architecture's transform-for-boot / real-DOM-for-app
> split (`architecture.md` §1) is what makes this section honest.

---

## 2. Metadata (Next.js Metadata API)

- **Per-route `metadata`** (static) and `generateMetadata` (dynamic, for `/work/[slug]`).
- Defaults in `app/layout.tsx`; each route overrides title/description/canonical.
- `metadataBase` set so OG/canonical URLs are absolute.

| Field | Plan |
|---|---|
| `title` | template `%s — Hari K` with per-route title; home: "Hari K — AI Engineer & Product Builder" |
| `description` | unique per route, ≤155 chars, written for humans + search |
| `canonical` | self-referential per route via `alternates.canonical` |
| `robots` | index/follow; `max-image-preview:large` |
| `keywords` | light, honest (not stuffed) |
| `authors` / `creator` | Hari K |

---

## 3. Open Graph & Twitter cards

- `openGraph` + `twitter` (`summary_large_image`) on every route.
- **Dynamic OG images** via `app/opengraph-image.tsx` (and per-route variants), generated
  with `next/og` (`ImageResponse`) at the edge — on-brand (the "workstation" look, name,
  role, project title for case studies). 1200×630, ≤ ~300 KB.
- Per-project OG: title + stack + a screenshot/poster, so shared case-study links look
  premium in Slack/LinkedIn/Twitter.
- `twitter.creator` set; image alt text provided.

---

## 4. Structured data (JSON-LD)

Injected as `<script type="application/ld+json">` from typed generators in `src/lib/seo`,
fed by the **same content layer** (no duplicated truth).

| Schema | Where | Key fields |
|---|---|---|
| `Person` | site-wide (home) | name, jobTitle, url, sameAs (GitHub, LinkedIn), knowsAbout (AI/ML, software, product), alumniOf |
| `WebSite` | home | name, url, potential `SearchAction` (if site search added) |
| `BreadcrumbList` | `/work/[slug]`, nested routes | path hierarchy |
| `CreativeWork` / `SoftwareApplication` | each project | name, description, about, keywords (stack), datePublished, author→Person |
| `ProfilePage` | home/about | mainEntity → Person |
| `ScholarlyArticle`/`CreativeWork` | research items | for papers/experiments where appropriate |

All JSON-LD is validated against schema.org shapes and tested with Google's Rich Results
test before ship.

---

## 5. Sitemap & robots

- `app/sitemap.ts` — generated from the content layer (all routes incl. every project slug),
  with `lastModified`, sensible `changeFrequency`/`priority`.
- `app/robots.ts` — allow all; point to sitemap; disallow nothing sensitive (there's nothing
  private). Block obvious junk paths if any appear.
- `manifest.ts` — name, icons, theme color (`--bg`), for link unfurls/installability polish.

---

## 6. Semantic HTML & on-page SEO

- One `<h1>` per page; logical heading order; landmarks (`header/nav/main/footer`).
- Descriptive, kebab-case slugs: `/work/talbotiq-pms`, `/work/apollo-tyres-cad-tool`,
  `/work/smart-resume-ai`, `/work/machine-learning-projects`.
- Internal linking: case studies cross-link to related research/skills; contact reachable
  from everywhere.
- Image `alt`, descriptive link text (no "click here"), `lang="en"` on `<html>`.
- Fast, stable pages (CWV are a ranking input — see `performance-strategy.md`).

---

## 7. Crawl-budget / rendering checks

- Verify with **"View rendered HTML"** (Googlebot) and `curl` (no-JS) that each route's full
  content is in the initial HTML payload — this is the acceptance test for the
  "crawlable inside a 3D site" requirement.
- Confirm soft-nav doesn't strip canonical/metadata (App Router handles per-route metadata).
- Submit sitemap to Search Console; monitor coverage + Core Web Vitals report.

---

## 8. What we explicitly avoid

- No content rendered *only* in WebGL textures or *only* in `<Html transform>`.
- No cloaking, no keyword stuffing, no doorway pages.
- No blocking the main content behind client-only hydration (it's SSG).
- No giant blocking GLB in the critical path harming CWV (it's lazy; LCP is text).
