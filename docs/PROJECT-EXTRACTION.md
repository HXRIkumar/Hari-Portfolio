# Project Extraction — Hari K, Portfolio OS

A single, complete, honest description of the project as it exists in the codebase today, for
external research and review. It describes **reality**, not intent — where the code and the older
design docs disagree, this document follows the code and flags the gap. Nothing here is
aspirational; weak spots are called out plainly.

Repository: `/Users/hari/hari-portfolio` · Not currently a git repository (no `.git`). Local dev
runs on port **3100** (`PORT=3100 npm run dev`); port 3000 belongs to a separate project.

---

## 1. What it is

A premium, interactive personal portfolio for **Hari K**, who positions himself as an **agentic
AI developer**. The site's controlling metaphor: the visitor *enters Hari's workspace*. On the
desktop experience, a photoreal 3D MacBook rises, opens, and powers on as you scroll, then hands
off to a **real, DOM-based "portfolio OS"** rendered over the laptop's screen — an in-screen
browser with About and Work "tabs" and clickable project case studies. The stated design bar is
that it should read as a **product**, not a portfolio template, with **restraint over flash**
("tasteful beats memorable when they conflict").

- **Who it's for:** primarily a technical hiring manager or AI-startup founder evaluating Hari —
  someone who will judge both the engineering and the taste. Secondarily, recruiters.
- **Positioning:** agentic AI — LLM reasoning + tool-calling, grounding / anti-hallucination,
  human-in-the-loop safety, shipped to production. Every one of the four featured projects is
  framed this way, deliberately and consistently.
- **Intended emotional experience:** calm, confident, "a workstation in a dark room." The visitor
  should feel they've stepped into a considered, high-craft environment — quiet cinematic motion,
  a near-monochrome palette where the only real color is *emitted light* from the laptop screen.
  The goal is a sense that the person who built this is precise and product-minded.

**Important reality:** this premium 3D experience is **desktop-only**. Mobile, low-tier GPUs,
reduced-motion, no-WebGL2, and Save-Data visitors get a completely different **flat, stacked DOM
layout** (`FlatWorkspace`) with no 3D and no in-Mac browser — just a photo, About text, and a grid
of project cards linking to standalone routes. A large share of real-world traffic (mobile) never
sees the centerpiece. This is a deliberate performance/accessibility tradeoff, but it means "the
product" is genuinely two different experiences.

---

## 2. The full user flow

### Desktop / WebGL path (`Workspace3D`)

The entire hero-through-workspace sequence is **one tall scroll track** — a single `<section>`
sized to `370vh` with a `sticky` inner stage. Scroll position (0→1 across the track, `tp`) drives
everything imperatively; nothing here is a route change.

| Stage | Scroll window (`tp`) | What the user sees / does |
|---|---|---|
| **Hero identity** | 0 – ~0.10 | A `sticky` full-height hero: Hari's photo (grayscaled slightly), an "● Available for work" mono tag, **HARI K** in large display type, a **rotating role label** (crossfade), the tagline, and two CTAs — "Explore Projects" (→ `/work`) and "Download Resume". Behind/around it, the 3D MacBook is present (canvas mounts on first real scroll, not at load). A bouncing "Scroll to explore" chevron cue sits near the bottom. |
| **Laptop move / enlarge / open** | ~0 – 0.30 (`OPEN_END`) | As you scroll, the hero fades out and the 3D MacBook flies in, enlarges, and the lid rotates open about a measured hinge (closed = +106°, open = 0°). Camera pushes in and locks roughly head-on. Motion is scroll-scrubbed and reversible. |
| **Apple-logo power-on** | ~0.14 – 0.37 | The screen "wakes": an Apple-logo SVG fades in centered on the projected screen rect, holds, then fades out. The emissive screen plane ramps up (power-on glow). *(This is the actual current "boot" — see the note below; there is no streamed terminal boot text.)* |
| **Greeting whisper** | ~0.34 – 0.51 | A single quiet word — **"Welcome"** — fades in where the logo was, then clears. One continuous wake, never two things stacked at once. |
| **In-Mac browser appears** | ~0.47 – 0.55 | A real DOM "browser" cross-fades in, positioned edge-to-edge over the measured screen rect. It has a thin title bar (traffic-light dots + About / Work buttons), a toolbar with back/forward + an address pill showing `harik.dev/about` or `/work`, and a content viewport. It becomes interactive only once it's ≈fully visible (`browserOp > 0.6 && exit < 0.1`); before that it is `inert`. |
| **About → Work (in-Mac scroll)** | 0.59 (`SCRUB_START`) – 0.80 (`SCRUB_END`) | Continued page scroll is mapped to scrolling the in-Mac document from the **About** panel down into the **Work** panel — it reads as one continuous in-browser scroll. The title-bar buttons act as a scroll-spy (active state) and as jump targets. A guide cue ("Click a project to explore") fades in on the Work panel. |
| **Open a case study** | (click, any time interactive) | Clicking a project tile swaps the in-Mac viewport to a **CaseStudyPanel** that scrolls **natively** inside the browser rect (the page is not locked). It shows year/role, title, summary, live links (demo/GitHub), description, outcomes, problem/approach, "the hard parts," a **gallery** of screenshots, and a stack list. Scrolling up past the top returns to the Work grid; scrolling down past the bottom (or the "Scroll to continue" cue) continues the page. |
| **Laptop recedes / exit** | 0.81 – 1.0 | The whole laptop stage scales down slightly and fades as the track releases, so there's never a dark gap before the next section. |
| **Journey** | below the track | A scroll-driven **timeline** (2023 → 2026), rendered as normal DOM below the laptop. |
| **Contact** | bottom | A short human closing statement, then a **"terminal"**-styled contact block: email, phone, GitHub, LinkedIn, résumé — all direct `mailto:` / `tel:` / links. **There is no message form or submission** — it's a styled link display. |

Sitewide chrome (outside the laptop): a sticky header (HK logo → `/`, and About / Work / Contact
nav) and a footer (same nav + social links + a privacy-analytics note).

### Mobile / fallback path (`FlatWorkspace`)

No 3D, no laptop, no in-Mac browser. A vertical stack: hero identity (photo, name, rotating role,
tagline, CTAs) → an **About** section (bio, "Current Focus" list, "Selected Technologies" chips,
open-source link) → a **Work** grid of project cards (real cover images) linking to
`/work/[slug]` → Journey → Contact. This is the accessible, crawlable safety net and is what most
phones will see.

### Standalone routes (always real, crawlable, keyboard-accessible)

`/` (home), `/work` (project grid), `/work/[slug]` (full case study, SSG for all 4 projects),
`/contact`. Plus `sitemap.xml`, `robots.txt`, a generated `opengraph-image`, and a 404 page.
`/dev/*` calibration harnesses exist but are `noindex` + robots-disallowed.

> **Reality-vs-docs note (boot):** older docs (`CLAUDE.md`, `animation-plan.md`) describe a
> streamed-lines terminal boot rendered via drei `<Html transform>` (`BootSequence.tsx`). That
> component is **unused dead code** — no importer. The shipped boot is the Apple-logo power-on +
> "Welcome" whisper described above. If a reviewer expects a typewriter boot sequence, it isn't
> there.

---

## 3. Visual design

Design direction (from `app/globals.css` and `docs/design-system.md`): **"Workstation in a dark
room."** Near-monochrome warm graphite; the only accent is emitted light. Colors are authored in
**OKLCH** for perceptual control. It is deliberately restrained and dark; there is no brand color
splash beyond functional accent and the warm screen glow.

### Color tokens (exact, from `globals.css` `@theme`)

| Token | Value (OKLCH) | Role |
|---|---|---|
| `--color-bg` | `oklch(0.16 0.004 60)` | Page background — very dark warm graphite, never pure black |
| `--color-surface-1` | `oklch(0.19 0.004 60)` | Panels / cards |
| `--color-surface-2` | `oklch(0.23 0.005 60)` | Raised surfaces (image wells, chrome) |
| `--color-surface-3` | `oklch(0.28 0.006 60)` | Highest surface |
| `--color-border` | `oklch(0.36 0.006 60 / 0.55)` | Default hairline border |
| `--color-border-strong` | `oklch(0.44 0.008 60)` | Hover/active border |
| `--color-fg` | `oklch(0.96 0.004 80)` | Primary text — warm off-white |
| `--color-fg-muted` | `oklch(0.79 0.005 80)` | Secondary text |
| `--color-fg-subtle` | `oklch(0.64 0.006 80)` | Tertiary / labels |
| `--color-glow` | `oklch(0.97 0.03 95)` | Warm "screen-on" emitted light |
| `--color-accent` | `oklch(0.8 0.07 230)` | **Functional only** — focus / active / AI-live. A low-saturation cool blue. |
| `--color-accent-fg` | `oklch(0.18 0.02 230)` | Text on accent |
| `--color-success` | `oklch(0.8 0.1 155)` | Green (e.g. "Available for work" dot) |
| `--color-warning` | `oklch(0.83 0.1 80)` | Amber — used for the "Placeholder" badges |
| `--color-danger` | `oklch(0.68 0.16 25)` | Red (sparse) |

Selection highlight is the warm glow at 22% opacity. Radii: `sm 6px / md 10px / lg 16px / xl
24px`. Page container max-width `1200px`, `1.5rem` inline padding.

**What it actually looks like:** a dark, warm-gray canvas — closer to espresso-tinted charcoal
than blue-black. Text is warm off-white, stepping down through two grays for hierarchy. Surfaces
are barely-lighter graphite rectangles with a 1px translucent border and a `.panel` treatment (an
inset top highlight `inset 0 1px 0 rgba(white,0.04)` plus a soft `0 12px 40px -12px black/0.6`
drop shadow) that gives cards a faint "lit from above" materiality. The only saturated things on
screen are: the green availability dot, the amber placeholder badges, the cool-blue focus ring,
and the warm glow of the laptop screen. The overall read is quiet, expensive, restrained.

### Typography

| Face | Font | Usage |
|---|---|---|
| Display | **Satoshi** (Fontshare, self-hosted `woff2`, weights 400/500/700/900) | All headings (`h1–h3`), wordmark, big statements. Letter-spacing `-0.02em`, `text-wrap: balance`. |
| UI / body | **Geist Sans** (via `geist` npm, auto self-hosted) | Body copy, most UI. |
| Mono | **Geist Mono** | The "system voice": labels, address pill, meta lines, the contact terminal, chips. |

The `.label-mono` utility (uppercase, `0.75rem`, `0.14em` tracking, subtle color) is the recurring
"system label" motif (e.g. "About", "Selected work", "Contact"). Body has `font-feature-settings:
'cv01','ss03'` and optimized legibility/smoothing.

**License note:** Satoshi ships under Fontshare's free license (personal + limited commercial).
`fonts.ts` flags that the license must be confirmed/replaced before broad commercial deployment.

### The in-Mac browser styling (the distinctive part)

The in-screen browser is intentionally tuned to read like **real Mac software** (Linear / Vercel /
Arc / GitHub): very small type and tight spacing for high information density. The type scale
inside it is tiny by web standards — lead `0.76rem`, body `0.70rem`, H1 `0.95rem`, section labels
`0.55rem` mono. Chrome is deliberately thin so it recedes: traffic-light dots at `size-1.5`,
`0.58rem` tab labels, a pill address bar with a lock icon and `harik.dev/…` path. The whole browser
sits inside a `rounded-[8px]` clip positioned to the measured screen rect. Project tiles are
`16:9` cover images with a hover scale; gallery tiles are `16:10`.

### Dark-studio atmosphere

Behind the canvas, an `Atmosphere` layer provides a very slow, calm ambient light drift
(`ambient-drift` keyframe, ~opacity 0.5↔0.75, gentle translate/scale) that is **frozen under
reduced motion**. Scene lighting is deliberately dim/large/soft with tone-mapping exposure ~0.92,
and the laptop's mirror-like lens/glass meshes are matted at load so the notch doesn't catch a
specular hotspot. The net effect is a moody, low-key product-shot环境 rather than a bright showroom.

---

## 4. The tech

### Stack (from `package.json`)

| Area | Choice / version |
|---|---|
| Framework | Next.js **15.5.19** (App Router), React **19.2.7**, TypeScript strict (`type:module`) |
| Styling | Tailwind **v4** (CSS-first `@theme` in `globals.css`, no `tailwind.config.ts`) |
| 3D | React Three Fiber **9.6.1**, drei **10.7.7**, three **0.184** |
| Motion | GSAP **3.15** + ScrollTrigger, Lenis **1.3.23** (smooth scroll), Framer Motion (`motion` **12.40**) for discrete DOM interactions only |
| State | Zustand **5.0.14** |
| Validation / icons | Zod **4.4.3**, lucide-react **1.20** (brand icons hand-inlined) |
| Analytics | `@vercel/analytics` **2.0.1**, `@vercel/speed-insights` **2.0.0**, Microsoft Clarity (env-gated) |
| Runtime | Node **22.x** pinned (`engines` + `.nvmrc`) |
| Deploy target | Vercel |

### The 3D ↔ DOM boundary (the core architectural idea)

The non-negotiable rule is **no UI in Three.js textures**. The laptop is a shell; the actual
"app" is real, DOM. The 3D scene measures where the laptop screen projects to on-screen (a screen
rect, via `ResizeObserver` + projection into `screenRect`), and a plain `<div>` (`WorkspaceBrowser`)
is absolutely positioned to exactly that rect every frame (`applyRect` sets `left/top/width/height`
in px in the rAF loop). So the "screen content" is crisp DOM overlaid on the WebGL laptop, not a
rendered texture. drei `<Html transform>` is used only briefly during power-on for the Apple logo
anchor.

- All WebGL is dynamically imported: `SceneRoot` is `next/dynamic(..., { ssr:false })` and only
  mounts on scroll approach, so **Three.js is never in the landing first-load JS**.
- `useCanRender3D()` gates the whole thing: phones / low-tier / reduced-motion / no-WebGL2 /
  Save-Data → returns non-3D → `FlatWorkspace` (or a static `ScenePoster` for the canvas slot).
- GLB assets: `public/models/macbook-opt.glb` (**1.18 MB**, optimized from 8.34 MB, lid/base
  separation preserved) is the one used; the original `macbook.glb` (**7.9 MB**) is also still in
  `public/` (ships in the deploy upload unless removed).

### Scroll system (single clock)

One animation loop. `Providers` (a client component) dynamically imports Lenis + GSAP after mount
(kept out of first-load JS, and **disabled entirely under reduced motion**), then wires:
Lenis smooth scroll ↔ `gsap.ticker` ↔ `ScrollTrigger.update` — one ticker, no library fighting.
Lenis is exposed as `window.__lenis` for programmatic scroll (tab jumps, "continue past laptop").

### State management

- **Per-frame scroll values are NOT React state** (hard rule, to avoid re-renders): plain mutable
  singletons — `cinematic.progress` (`three/cinematic/progress.ts`) and `workspace.scrub`
  (`workspace/scrub.ts`) — are written by the scroll rAF and read inside `useFrame`/rAF loops. The
  laptop's lid/power and boot phase are driven through imperative handles/stores per the same rule.
- **Discrete UI state is React/Zustand:** `usePrefsStore` (Zustand) holds `prefersReducedMotion`
  (synced from a `matchMedia` listener in `Providers`); component state holds the in-Mac
  `openSlug` (which case study is open) and `activeId` (About/Work scroll-spy).

### How the in-Mac browser renders

`HomeExperience` (`Workspace3D`) owns the scroll track and a set of refs (hero, apple, greeting,
browser). Its rAF computes opacities from `tp` and toggles `pointerEvents` **and `inert`** on the
browser wrapper so hidden controls can't take focus. `WorkspaceBrowser` reads `workspace.scrub`,
imperatively translates its inner document (`translate3d(0, -scrub*range, 0)`), runs a scroll-spy
to set the active section, and swaps to `CaseStudyPanel` on open (which scrolls natively with
`data-lenis-prevent` + wheel edge-chaining so the user is never trapped). Content panels
(`AboutPanel`, `WorkPanel`, `CaseStudyPanel`) live in `workspace/panels.tsx` and read from the
typed content layer.

### Performance approach

3D is enhancement, loaded late, never in the LCP path. LCP is the hero (text + a small static
`webp` photo, `fetchPriority=high`, not `next/image`). Project images are pre-optimized `webp`
(20 images, ~818 KB total, 1600px wide), lazy-loaded, served as static public assets (never in the
JS bundle). First-load JS (from the last production build): Home **141 kB**, `/work` **116 kB**,
`/work/[slug]` **119 kB**, shared **103 kB**. All 17 pages prerender (4 case studies are SSG).

### Analytics

`<Analytics/>` (Vercel) + `<SpeedInsights/>` (Vercel) + `<Clarity/>` are rendered once in
`app/layout.tsx`, after the app, `afterInteractive`. Clarity is a `next/script` snippet that
renders `null` unless `NEXT_PUBLIC_CLARITY_ID` is set; the ID is env-only (never hardcoded). Vercel
beacons are no-ops off-Vercel (their `script.js` endpoints 404 locally by design). Footer carries a
privacy note. No PII/identify calls. Details in `docs/ANALYTICS_SETUP.md`.

### Accessibility approach

Content is never locked behind the animation — every section is a real SSG route, keyboard- and
screen-reader-accessible with WebGL off. A global `:focus-visible` ring (2px accent) covers focus.
Reduced motion is honored three ways: a Zustand pref, `motion-safe:`/`motion-reduce:` utilities,
and a global CSS reduced-motion net that near-zeroes animations. Specific work done this cycle:
the hidden 3D workspace is `inert` when invisible (no keyboard trap); the gallery lightbox is a
proper `role="dialog"` with focus trap, Esc/arrows, and focus return; the state-driven workspace
has an `aria-live` region announcing section/case-study changes; heading order and a duplicate
`<h1>` were fixed; two contrast fails were corrected. See §6 for what's still imperfect.

---

## 5. Content

All copy below is the **actual** text in the content layer (`src/content/*`), quoted verbatim
where it matters. Content is typed (`src/types/content.ts`).

### Identity (`profile.ts`)

- **Name:** Hari K · **Location:** India
- **Tagline:** *"I build agentic AI systems that reason, stay grounded, and ship."*
- **Rotating roles:** "Agentic AI Developer" · "LLM Systems Builder" · "AI Engineer ·
  Product-Minded" · "From Prompt to Production"
- **Short bio:** *"Agentic AI developer building LLM-powered, agent-based production systems —
  LangGraph orchestration, grounded generation, and human-in-the-loop safety."*
- **Long bio (About):** *"I build agentic AI — systems where an LLM reasons over real data,
  decides what to do, and acts, with a human in the loop and guardrails that keep it honest. My
  work lives at the seam between AI and product… I care less about model demos and more about AI
  that holds up in production."* + a second paragraph on open source (**retail-rfm**, a
  zero-dependency, type-safe RFM library, 95%+ coverage).
- **Current Focus (list):** Agentic AI & LLM orchestration (LangGraph); Grounded /
  anti-hallucination systems; Human-in-the-loop product design; Production AI engineering.
- **Selected technologies (chips):** LangGraph, LLM tool-calling, RAG, OpenAI, Groq, Gemini,
  TypeScript, Python, Next.js, FastAPI, PostgreSQL, Zod.
- **Social (all real):** GitHub `HXRIkumar`, LinkedIn `hari-k-83569a31b`, email
  `hari.dharmaraj18@gmail.com`, phone `+91 74186 92770` (email/phone are intentionally public).

### The four projects (`projects.ts`)

All four are real, shipped, agentic-AI projects with live GitHub (and two with live demos). Each
case study has problem, approach, 2–3 "hard parts" with problem/solution, 4 outcomes, a stack, and
a gallery of real screenshots.

| Project | Slug | One-line summary (verbatim, condensed) | Stack highlights | Links |
|---|---|---|---|---|
| **Loop — AI Marketing Co-Pilot** | `loop-ai-marketing-copilot` | "An AI co-pilot that proposes, executes, attributes, and learns from campaigns — with a human approving every send." | Next.js, LangGraph-style loop, OpenAI gpt-4.1-mini, Prisma, Supabase, Express, Zod | Live demo + GitHub |
| **TalentGraph AI** | `talentgraph-ai` | "An explainable talent-intelligence platform that extracts grounded skill profiles and explains every score" (multi-agent LangGraph). | FastAPI, Python, LangGraph, sentence-transformers (MiniLM), PostgreSQL, React, Docker | GitHub |
| **AURA — Privacy-First Agentic Preprocessor** | `aura-agentic-preprocessor` | "An autonomous LangGraph agent that prepares datasets for ML — reasoning over metadata only, never raw rows." | Python, LangGraph, FastAPI, Groq, scikit-learn, Pandas, React | GitHub |
| **RetailIQ — Customer Intelligence Console** | `retailiq` | "Turns transactions into retention insights — RFM segmentation, grounded AI campaigns, and loyalty analytics." | Next.js, Groq llama-3.3-70b, Zod, Recharts, Vercel | Live demo + GitHub |

Recurring theme across all four (deliberate): the agent is grounded and refuses to fabricate;
a human approves consequential actions; every number is traceable. Example outcome copy: Loop —
"Recommendations cite real per-channel numbers — none invented"; TalentGraph — "Blank / non-résumé
input returns an honest insufficient_content state"; AURA — "88.3% mean accuracy across 7 benchmark
datasets"; RetailIQ — "Lighthouse 95–100 across all four pages."

**Screenshots:** 20 real product screenshots total (covers + galleries), curated and optimized to
`webp` under `public/images/projects/<slug>/`. These render on the `/work` grid, the `/work/[slug]`
case study, the in-Mac `WorkPanel`/`CaseStudyPanel`, and the mobile `FlatWorkspace`. Gallery images
open in a full-screen lightbox.

### Journey (`journey.ts`) — 2023→2026

Foundations (2023, CS fundamentals) → Applied ML (2024, "useful > accurate") → Products (2025,
hackathons / shipping interfaces) → **Agentic AI in Production** (2026: LangGraph orchestration,
grounded generation, human-in-the-loop — "Loop, TalentGraph AI, AURA, RetailIQ").

### Contact

Human closing statement in `app/page.tsx`: *"The goal has never been building models for their own
sake. It's building AI that reasons, stays honest, and earns a place in real work."* Then a
terminal-styled block of direct links (email/phone/GitHub/LinkedIn/résumé). **No form.**

### Real vs placeholder

| Item | Status |
|---|---|
| Profile, tagline, roles, bios, focus, tech, open-source, social | **Real** |
| 4 projects (copy, links, screenshots) | **Real** |
| Journey | **Real** |
| Contact links (email/phone/GitHub/LinkedIn) | **Real** |
| **Résumé PDF** (`public/hari-k-resume.pdf`) | **Placeholder** — a 719-byte, 1-page stub. The "Download Resume" CTAs + footer link work but deliver an empty PDF. |
| **Architecture diagrams** (on each `/work/[slug]`) | **Placeholder** — a badged "Architecture diagram — placeholder" panel on every standalone case study (not shown in the in-Mac panel). |
| `resume.ts` education / 2nd internship / certifications | **Placeholder** copy — BUT this file is **not rendered anywhere** (no `/resume` or `/experience` route imports it), so these placeholders are invisible on the live site. |

---

## 6. Current state — honest

### What works / is verified (most recent verification pass, production build via `next start`)

| Check | Result |
|---|---|
| `npm run typecheck` (tsc strict) | Clean |
| `npm run lint` (next lint incl. jsx-a11y) | Clean, 0 warnings |
| `npm run build` | Clean; 17 pages, 4 case studies SSG |
| Playwright E2E (routes, gallery lightbox open/next/prev/Esc/focus-return, covers, console errors) | **17/17** |
| In-MacBook flow (scroll in → open project → case study → gallery → lightbox → close) | **7/7** (verified headless; screenshot confirms all 4 covers render inside the Mac and the lightbox opens full-screen) |
| Site-URL resolver (explicit / Vercel-prod / preview / local) | **5/5** |
| SEO endpoints, 404, all static assets (images, PDF, GLB, OG) | Serve correctly in prod mode |

### Lighthouse (NOT re-run in the latest pass — recorded from earlier, treat as stale)

`CLAUDE.md` records desktop Lighthouse **100/100/100/100** (Perf/A11y/Best-Practices/SEO), LCP
0.7s, TBT 0; mobile Performance **99**, LCP 1.6s, CLS 0. These were measured in an earlier phase
and have **not** been re-verified after the recent a11y/SEO changes. Do not quote them as current
without re-running.

### Deployment readiness

Deploy-ready modulo owner content. `docs/DEPLOYMENT.md` is the checklist. Key: set
`NEXT_PUBLIC_SITE_URL` in Vercel to the real domain (a resolver falls back to Vercel's domain, then
localhost, if omitted — so it won't silently ship localhost URLs). Enable Vercel Analytics/Speed
Insights + optionally set `NEXT_PUBLIC_CLARITY_ID`. Stray raw assets are gitignored.

### Known bugs, rough edges, and limitations (brutally honest)

- **Résumé download is broken content.** It's a 719-byte placeholder PDF wired to prominent CTAs.
  A visitor who clicks "Download Resume" gets an empty file. This is the most visible gap.
- **Architecture-diagram placeholders** show a literal "Placeholder" badge on every standalone case
  study. Honest, but reads as unfinished.
- **The premium experience is desktop-only.** Mobile/no-WebGL = the flat layout. The 3D
  centerpiece — the whole point — is invisible to most phone traffic.
- **The interactive window for the in-Mac browser is narrow** (`tp` ≈ 0.55–0.80; before that the
  browser is `inert`). A fast scroller can blow past it, and it took precise scroll targeting even
  to drive in tests. Real users who flick-scroll may under-experience the in-Mac interaction or
  find the "scroll does two different things" (page vs in-Mac) model subtly confusing.
- **Tiny in-Mac type.** Deliberately dense "software" scale (0.55–0.76rem). On smaller/hi-DPI
  displays this can be genuinely hard to read; the lightbox mitigates *galleries* only, not body
  copy.
- **Contact has no working form** — just links. Someone expecting to send a message can't.
- **Dead code in the tree:** `LandingHero.tsx`, `three/macbook/BootSequence.tsx`, and
  `sections/About.tsx` have no importers. `BootSequence` in particular means the fancy streamed
  boot described in the docs isn't actually wired.
- **Docs drift:** `CLAUDE.md`/`animation-plan.md` describe a streamed terminal boot that doesn't
  match the shipped Apple-logo+"Welcome" boot. `resume.ts` is dead content.
- **Not a git repository yet.** No version control; no undo safety net. First `git init` should
  respect the `.gitignore` (raw `*-screen/` folders + `hero.png` are already ignored).
- **`/dev/*` harnesses still ship** (noindex + robots-disallowed, and `/dev/inspect|poster` pull
  in Three.js → ~383 kB first-load on those routes). They don't affect real routes but are public
  if the URL is guessed. `CLAUDE.md` says they're safe to delete.
- **No per-project OG images.** All routes share one generated PNG OG card (deliberate — webp
  covers were avoided for share-card compatibility).
- **Two Vercel analytics `script.js` 404s locally** — expected off-platform, not a bug, but noise
  in any local console/QA.
- **Original 7.9 MB `macbook.glb` still in `public/`** alongside the 1.18 MB optimized one; it
  would ship in the deploy upload unless removed.

---

## 7. The interactions

| Interaction | How it behaves | Known issues |
|---|---|---|
| **Hero rotating role** | Crossfade through 4 role labels every 2.8s (not a typewriter). Visual is `aria-hidden`; SR gets the full comma-joined list; reduced motion → static first role. | Solid. No issue. |
| **Scroll-driven laptop cinematic** | Fully scroll-scrubbed (rise → open → power-on → boot → browser → recede), reversible, single ticker. | Timing/feel depends on scroll speed; reverse-scroll works but the "one word / one thing at a time" choreography is tuned to specific `tp` windows. |
| **Tab-to-tab (About/Work)** | Title-bar buttons are a labelled `<nav>` of buttons (converted from a misleading ARIA tablist). They scroll-spy the active section and, on click, jump the page scroll so the in-Mac doc scrolls to that section. | They don't "switch panels" — they scroll. `aria-current` marks the active one. Works; semantics now honest. |
| **In-Mac document scroll** | Page scroll in the `0.59–0.80` window is mapped to translating the in-Mac document (About→Work) via `translate3d`. | The "page scroll drives an inner scroll" model is clever but can feel indirect; two scroll contexts coexist. |
| **Open case study** | Click a project tile → viewport swaps to a natively-scrolling `CaseStudyPanel`; focus moves to its title; closing returns focus to the tile. Edge-chaining: scroll up past top → back to grid; down past bottom → continue page. | Focus management added this cycle. The edge-chaining wheel logic has a short guard to avoid double-firing. |
| **Gallery lightbox** | Click any gallery image → full-window overlay **portaled to `<body>`** (escapes the tiny Mac rect), `z-[200]`, dark backdrop, the screenshot at up to `78vh`, a caption + "n / m" counter, ‹ › nav, ✕ close. Esc + arrows work; focus is trapped and returns to the trigger; body scroll locked + `data-lenis-prevent` so the scene behind doesn't move; reduced-motion disables the fade. Verified 17/17 standalone + 7/7 in-Mac. | Robust. Backdrop is a real button (a11y-clean). The image uses the same 1600px source as the thumbnail, so it's usually already cached (instant). |
| **Guide cues** | "Scroll to explore" chevron (hero), "Click a project to explore" pulse (Work panel, fades in after ~450ms), "Scroll to continue" (case study bottom). Reduced-motion safe. | Subtle by design; a very fast user might miss them. |
| **"Welcome" greeting** | One-word whisper during the boot window, then clears. | Minimal; fine. |

---

## 8. What I'm unsure about (builder's flags)

Genuine risks and things I'd want external eyes on before deploy:

1. **The desktop-only premium experience is a strategic risk.** The centerpiece — the whole
   "portfolio OS" concept — never reaches most mobile visitors, who see a competent-but-ordinary
   flat page. If a hiring manager first opens the link on a phone, the differentiated impression is
   lost. Worth deciding whether that's acceptable.

2. **The "page scroll controls an in-screen scroll" model may confuse users.** There are two scroll
   contexts (the page track, and the in-Mac document). It's elegant when it works, but a first-time
   visitor who scrolls quickly, or expects normal page scrolling, might feel the site is "fighting"
   them or not understand why scrolling sometimes moves content inside a small rectangle. This is
   the interaction I'd most want to usability-test.

3. **In-Mac readability.** The deliberately tiny, dense type reads as "real software" to a designer
   but may simply be hard to read for others, especially the case-study body copy (only galleries
   get a zoom path). The premium feeling could tip into "cramped."

4. **The résumé stub is a credibility hole.** For a portfolio aimed at hiring, a broken/empty
   résumé download is worse than no download. This is content-blocked on the owner but must land
   before any real outreach.

5. **Architecture-diagram placeholders on every case study** visibly signal "unfinished" to exactly
   the technical audience most likely to look for them.

6. **Discoverability of the interaction.** Whether a visitor realizes they can *click a gallery
   image to enlarge*, or that the title-bar buttons jump sections, depends on cues that are
   intentionally subtle. The zoom affordance icon on hover helps, but touch/trackpad discovery is
   unverified with real users.

7. **Not obviously "premium" yet in a few spots:** the placeholder badges, the flat mobile
   fallback, and the fact that the boot is a brief logo+word (not the richer sequence the docs
   imply) mean the "wow" is concentrated in one desktop moment. If that one moment doesn't land
   (e.g., scrolled too fast), there isn't a strong secondary hook.

8. **Unverified since last change:** the Lighthouse numbers, and real-device behavior on a range of
   phones/GPUs (the WebGL capability gate is heuristic). Headless Chromium *did* render the 3D
   scene in testing, but that's not a guarantee across real hardware.

---

## Appendix — repository map (orientation)

```
app/                      # routes: /, /work, /work/[slug], /contact, /dev/*, layout, sitemap, robots, opengraph-image, not-found
src/components/
  workspace/              # HomeExperience (Workspace3D + FlatWorkspace), WorkspaceBrowser, panels, AppleLogo, scrub
  three/                  # SceneRoot, ExperienceScene, Lighting, Atmosphere, ScenePoster, CinematicSection,
                          #   cinematic/{progress,stages,screenRect}, macbook/{Macbook,MacbookModel,BootSequence(unused),macbookConfig}
  sections/               # ProjectCard, ProjectCaseStudy, ProjectGallery, ImageLightbox, About(unused)
  chrome/                 # SiteHeader, NavLinks, MobileNav, SiteFooter, SkipLinks
  contact/TerminalContact · journey/JourneyTimeline · landing/{RoleSwitcher, LandingHero(unused)}
  motion/Reveal · providers/Providers · analytics/Clarity · seo/JsonLd · ui/* (Card, Chip, Cta, Badge, PageHero, Section, VisuallyHidden, icons)
src/content/              # profile, projects, journey, resume(unused), site, github.mock, index (typed content layer)
src/lib/                  # fonts, motion/tokens, seo/{metadata,jsonld}, github/source, utils/cn
src/stores/usePrefsStore · src/hooks/useCanRender3D · src/types/content.ts
public/                   # models/*.glb, images/projects/**, images/hari.webp, posters/*, brand/apple-logo.svg, hari-k-resume.pdf(stub)
docs/                     # architecture, component-tree, animation-plan, design-system, performance-strategy,
                          #   accessibility-strategy, seo-strategy, 3d-model-analysis, implementation-roadmap,
                          #   ANALYTICS_SETUP, DEPLOYMENT, PROJECT-EXTRACTION (this file)
```

Commands: `npm run dev` (use `PORT=3100`), `npm run build`, `npm run start`, `npm run lint`,
`npm run typecheck`. **Do not run `npm run build` while a dev server is live on the same `.next`** —
it causes a `__webpack_modules__` runtime crash in the running dev server; stop dev, build, then
`rm -rf .next` and restart dev.
