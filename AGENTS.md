# AGENTS.md — How to work in this repo

Working agreement + conventions for **Hari K — Portfolio OS**. Read this first; it keeps
future sessions consistent. Deep detail lives in `/docs`.

## What this is

A premium, interactive personal portfolio for **Hari K**. The metaphor: visitors *enter
Hari's workspace* — a 3D MacBook that boots, on scroll, into a real, DOM-based "portfolio OS"
(About / Projects / Research / Resume / Experience / Contact). It must read as a **product**,
not a portfolio template. Restraint over flash; tasteful beats memorable when they conflict.

## Stack

Next.js 15 (App Router) · TypeScript (strict) · Tailwind · shadcn/ui (sparingly) ·
React Three Fiber · Drei · Three.js · GSAP + ScrollTrigger · Framer Motion · Lenis ·
Zustand · deployed on Vercel.

## The docs (source of truth — keep them current)

| Doc | What |
|---|---|
| `docs/3d-model-analysis.md` | **Read before touching 3D.** Measured GLB facts: hinge axis, lid node, screen plane, remediation. |
| `docs/architecture.md` | System design, rendering strategy, state, the 3D↔DOM boundary, AI/GitHub interfaces. |
| `docs/component-tree.md` | Full hierarchy, server/client split, props sketches. |
| `docs/animation-plan.md` | Scroll choreography timeline + easing tokens + reduced-motion. |
| `docs/design-system.md` | Color/type/spacing/motion tokens and the visual POV. |
| `docs/project-structure.md` | Folder layout, naming, where types/content live. |
| `docs/performance-strategy.md` | Budgets + how 3D stays out of the critical path. |
| `docs/accessibility-strategy.md` | WCAG 2.2 AA plan. |
| `docs/seo-strategy.md` | Crawlability of a 3D site. |
| `docs/implementation-roadmap.md` | Phased build order; `npm run dev` works after each phase. |

## Non-negotiable rules

1. **No UI in Three.js textures.** The laptop is a shell; the app is real, routed DOM.
   `<Html transform>` is used **only** for the brief boot sequence, then we hand off to a
   real DOM workspace (`architecture.md` §1).
2. **Content is never locked behind the animation.** Every section is a real SSG route,
   crawlable and keyboard/SR-accessible with WebGL off.
3. **3D is enhancement, loaded late.** Never in the LCP path; never shipped to phones that
   can't hold 60fps (poster fallback).
4. **No per-frame React state.** Scroll/3D motion runs through refs + `useFrame` +
   imperative handles. Scroll progress is not in Zustand.
5. **Strict TS, no `any`.** Typed content layer; typed AI events/tool calls; typed GLTF.
6. **Mock-first, swap-ready.** AI (`mock`/openai/gemini/langgraph) and GitHub
   (mock/REST) sit behind interfaces with documented SWAP POINTs. No secrets in client;
   read from env.
7. **Single animation clock.** Lenis ↔ GSAP ticker ↔ ScrollTrigger wired as one loop;
   Framer Motion only for discrete DOM interactions (`architecture.md` §5).

## Fonts

- **Display:** Satoshi (Fontshare), self-hosted in `src/fonts/` via `next/font/local`
  (weights 400/500/700/900). **License:** Fontshare free license — fine for personal and
  limited use. **Confirm or replace the license before any broad commercial deployment.**
  Loader: `src/lib/fonts.ts`.
- **UI/body:** Geist Sans · **Mono:** Geist Mono — via the `geist` npm package
  (auto self-hosted, no third-party request). CSS vars: `--font-display`,
  `--font-geist-sans`, `--font-geist-mono`, surfaced as `--font-sans`/`--font-mono`.

## Conventions

- Server Components by default; `'use client'` only at interactive/WebGL/browser-API leaves.
- Naming + structure per `project-structure.md`. Path alias `@/` → `src/`.
- Generated files (e.g. `MacbookModel.tsx`) carry `// GENERATED — do not edit by hand`;
  regenerate via the documented `gltfjsx` command instead of hand-editing.
- Address MacBook parts by **node index → role** (`3d-model-analysis.md` §7), never by the
  garbage Sketchfab names.
- Placeholder assets/content carry a visible `Placeholder` badge.
- Every interactive feature ships its keyboard + screen-reader path, not just mouse.
- Reduced-motion path required for any new motion.

## Commands

```bash
npm run dev          # dev server — must work after every phase
npm run build        # production build — must pass
npm run lint         # eslint CLI: `eslint . --max-warnings=0` (incl. jsx-a11y)
npm run typecheck    # tsc --noEmit (strict)

# GLB inspection / optimization (see docs/3d-model-analysis.md §8–§9)
node scripts/glb/analyze.mjs
node scripts/glb/world.mjs
npx @gltf-transform/cli@latest inspect public/models/macbook-opt.glb
```

## Definition of done (every change)

`dev` + `build` pass · TS strict, no `any`, no lint errors · keyboard + SR path · reduced-
motion path · the perf budget the change could regress re-checked · self-contained commit
with risks flagged.

## Current status

### Current candidate — AI scroll story (night-1218), 18 December 2026

The home page (`app/page.tsx` → `src/components/home/HomePage.tsx`) is now a
recruiter-first page for an **AI & Forward Deployed Engineer**: a pinned,
scroll-driven 3D story (`ScrollStory.tsx`, `scene/AIScene.tsx`, `scene/story.ts`)
followed by five case studies (`src/content/case-studies.ts`), "How I work", open
source (`src/content/open-source.ts`) and contact. The scene is built procedurally
in Blender: read `scripts/blender/ai-scene/README.md` before touching 3D. Poster
first (LCP + the whole experience on phones/reduced-motion/no-WebGL2); three.js
loads on intent and never in first-load JS. The story runs at ≥900px with a fine
pointer and motion allowed; everything else gets the flow layout. No permanent
in-scene tags (owner feedback): part names appear on hover only. Content honesty
rules and open questions for the owner are in `PROGRESS.md`. The v6 studio room
still lives at `/workspace` (noindex) and the DOM desktop at `/os`.

### Historical candidate — purposeful studio v6, 22 October 2026

Read `docs/STUDIO-V6.md` before extending the public experience. Editable source
is `assets/studio/hari-studio-v6.blend`; v1–v5 remain preserved. Open oak archive
shelves replace the closed cabinet. The wall Process board illustrates Discover,
Build and Refine; it is not a project architecture claim. Room: 4,031,424 bytes,
70,960 triangles, one primitive/4096² atlas. No game has been reintroduced.

Normal desktop entry opens Start here with real selected-work evidence; explicit
discovery entry can still open Notes/Projects. Finder has gallery/list/sort and
native-modal Quick Look. Contact uses one shared composer in the in-room dialog,
desktop window and SSR route. It sends/persists nothing; mailto delegates to the
visitor's mail app. Enter works on body/main/room surfaces and excludes controls,
editable fields, modifiers and open contact. Preserve these regression tests.
Build `rH4vcZ5AmRcGIBCbc2f3q` passes 158/158 Chromium, 61/61 WebKit,
15/15 native refinement and 4/4 hover-entry checks. Three-run Lighthouse medians
are performance 100 desktop / 96 mobile; mobile LCP 2.705 s remains above the
< 2 s target. Native M4 DPR 1/2 evidence and zero paused/desktop draws are scoped
in STUDIO-V6 and performance-strategy, not universal 60 fps. The Explore controls
retain layout during a failed intent-time WebGL probe, preventing a lost click.
See STUDIO-V6 for fresh verification; older numbers below remain historical.
No public deployment or push is authorized by local QA.

### Historical candidate — systems studio v5, 22 October 2026

Read `docs/STUDIO-V5.md` before extending the public experience. Editable source
is `assets/studio/hari-studio-v5.blend`; v1–v4 remain preserved. The open-front
studio adds warm plaster/oak architecture, shelves, storage, a woven rug, a
curved upholstered chair with support hardware, generic speakers/headphones,
small desk tools and a subordinate shelf planter. The 3,939,812-byte room has
72,280 triangles, one primitive and one 4096² baked atlas. Four accessible
discoveries include System studies; the framed graphic is decorative, not a
verified architecture diagram. Field notes remains; do not reintroduce games.

Manual camera/reset motion now uses a bounded elapsed-time segment, not clamped
delta damping. Keep the slow-frame regression in
`scripts/studio/check-orbit-settle.py` and the hover-to-entry regression. Desktop
CSS is deferred with `MacDesktop`; `/os` remains styled and server-rendered.
Fresh build/results and limitations are recorded in STUDIO-V5 and
performance-strategy. Do not carry the v4 numbers below forward as v5 evidence.
No public deployment or push was performed.

### Historical candidate — tactile studio v4, 22 October 2026

Read `docs/STUDIO-V4.md` before extending the public experience. Editable source
is now `assets/studio/hari-studio-v4.blend`; old sources are preserved. The v4 room
has textured foliage, oak/wool/felt surfaces, an open field journal and a fresh
daylight bake/ground shadow. The room export is 2,897,764 bytes, one primitive.
Desk discoveries open real Notes/projects through accessible DOM, with finite
R3F camera framing. Field notes replaces the removed Arcade/2048 everywhere.
No game should be reintroduced without asking the owner. The landing defers both
the desktop implementation and its disposable WebGL capability probe until intent;
`/os` remains SSR and never probes. Build `hr09lnRB88kGIHBjqwxnh` passes 138/138
Chromium, 41/41 WebKit, 15 native refinement and four hover-entry checks. Lighthouse
has median performance 100 desktop / 96 mobile across three runs per preset;
mobile median LCP 2.704 s remains above the < 2 s target.
Native M4 DPR 1/2 warm-entry and zero-paused-draw evidence is scoped in
STUDIO-V4.md and performance-strategy.md, not universal 60 fps. September numbers
below are historical. See DEPLOYMENT-READINESS.md; no public deployment was done.

### Historical entry contract — premium refinement, 26 September 2026

Read `docs/STUDIO-REFINEMENT.md` before extending the current public experience.
It is a compact, photo-free office with automatic/manual camera exploration,
motion pause and a closer MacBook hover; pointer movement or entry intent wakes
3D, then an elapsed-time camera/lid move enters the real DOM desktop. No scroll
track or global Lenis/GSAP loop drives these routes. `/os` skips the scene.
The desktop begins empty on the owner's graphite wallpaper, with a compact
six-app dock, persisted Settings and a keyboard/touch 2048 Arcade app.

The current editable source is `assets/studio/hari-studio-v2.blend`; v1 is
preserved. The versioned room has a 4096 px bake, a separate denoised ground
shadow and runtime-matched v2 posters. Build `HF8-QQlgfJ7dQNoeI34G5`, typecheck,
lint and diff checks pass. Current local verification: 125/125 Chromium,
27/27 focused WebKit and 14/14 native refinement checks; Lighthouse performance
100 desktop / 96 mobile. Mobile simulated LCP is 2.705 s, still above the < 2 s
target. Native Apple M4 Metal DPR 1/2 warm cadence and zero paused/desktop draws
are documented in `docs/performance-strategy.md`, not universal 60 fps claims.
The production preview runs on localhost:3001; no public deployment was done.
Earlier counts below remain historical.

### Studio revision — 26 September 2026

The public experience now uses `src/components/studio/StudioExperience.tsx` on
`/` and `/workspace`, with a direct DOM desktop at `/os`. It is a photo-free
Blender office → MacBook → macOS-inspired portfolio. The room loads on entry
intent, not a scroll track or an initial timer. R3F owns the demand-rendered,
elapsed-time camera motion; Anime.js WAAPI handles discrete window entrances.
No global Lenis/GSAP loop runs on these routes. Source and notices are retained
in `docs/STUDIO-SOURCES.md`; its first editable scene was `assets/studio/hari-studio.blend`.

Use `docs/STATUS.md`, `docs/STUDIO-HANDOFF.md`, `docs/architecture.md`, and
`docs/performance-strategy.md` for the current implementation and fresh evidence.
The dated v1 notes below describe the previous cinematic and are historical, not
current test counts or performance claims. Do not infer a public deployment from
local verification. Preserve all pre-existing modified and untracked work.

### Historical v1 record

**Phases 0–4 shipped; v1 is deployment-ready** (see `docs/DEPLOYMENT.md`). Spine + the
**MacBook cinematic** (rise → open → power-on → boot) + the **in-screen workspace** (About/Work
browser, click-to-open case studies). Real project screenshots render across all surfaces
(standalone `/work`, in-Mac `WorkPanel`/`CaseStudyPanel`, mobile `FlatWorkspace`); gallery
images open in a shared full-screen **lightbox** (`ImageLightbox` + `ProjectGallery`, portaled
to `<body>` so it escapes the Mac screen rect; Esc/←/→, focus trap + return, reduced-motion).

**v1 hardening done:** a11y pass (card focus ring; `inert` on the hidden 3D workspace so it
can't trap keyboard focus; single-h1 + heading order; aria-live for the state-driven workspace;
focus management on case-study open/close; contrast fixes) · SEO base-URL resolver
(`src/content/site.ts` → `NEXT_PUBLIC_SITE_URL` → `VERCEL_*` → localhost, never ships localhost
by accident) · Node pinned 22.x · `/dev/*` noindex · stray raw assets gitignored.

**Verified (2026-08-28, and re-checkable — see `docs/DEPLOYMENT.md` §3):**
`npm run typecheck` / `npm run lint` / `npm run build` clean (17 pages prerendered);
`npm run test:e2e` -> **64/64** Playwright tests green against `next start`, covering
routes, redirects, the lightbox keyboard contract, the four no-3D fallback paths, the
boot cinematic at fixed scroll positions, the loading state's motion contract, the
"no draft architecture diagram ever ships" invariant, an **axe-core WCAG A/AA scan**
(0 violations) and **per-route metadata** read from the server response.
> Earlier revisions of this file claimed "E2E 17/17 + in-Mac flow 7/7" while the repo
> contained no test files at all. The suite now exists; the number above is what it
> reports. Do not restate a test count here without running the suite.

**Still owner-supplied (not code):** real résumé PDF (placeholder at `public/hari-k-resume.pdf`)
and per-project **architecture diagrams** — four *drafts* now exist
(`public/images/projects/<slug>/architecture-draft.svg`, built by
`node scripts/diagrams/build.mjs` from the prose in `projects.ts`), but they are **off by
default** behind `ARCHITECTURE_DIAGRAMS_ENABLED` in `src/content/architecture.ts` and must
be verified against the real systems before being enabled.

### Phase 3 cinematic — how it works
- `src/components/three/*` — all WebGL, dynamically imported (`SceneRoot` via
  `next/dynamic ssr:false`). Three.js is **never** in the landing first-load JS; the canvas
  mounts only on scroll-approach (`CinematicSection`, scroll-position gate — an
  IntersectionObserver would mis-fire at scroll 0 since the track follows a 1-vh hero).
- Hinge: lid = the 13 meshes in `LID_MESH_NAMES` grouped onto a pivot via `THREE.attach()`
  (preserves world transforms); `pivot.rotation.x` rotates about the world-X hinge derived
  from the dequantized lid `Box3` at runtime. **Closed** = `+CLOSE_ANGLE` (106°, calibrated
  via `app/dev/inspect`: lid folds forward onto the keyboard, Apple logo up — >108° overshoots
  and the keyboard pokes through; the baked-open lean is 112° but the lid rests on the base
  before reaching it). **Open** = rotation 0 (baked pose). `LID_SIGN=+1`.
- Glare control: lights are dim/large/soft (`Lighting.tsx`) + tone-mapping exposure 0.92;
  the mirror-like camera lens/glass (`Object_87`/`Object_83`) are matted at load so the notch
  doesn't catch a specular hotspot.
- Screen: rounded-rect emissive panel (`ShapeGeometry`) inset into the bezel, sized from the
  measured glass mesh (`Object_105`) — not a boxy full-lid rectangle.
- Warm-up: GLB bytes prefetched low-priority on idle; the three chunk imported on first scroll
  intent; canvas mounts on first real scroll (never at load) + fades in. Verified by test:
  `three` is absent from the landing first-load chunk, and the four fallback specs assert
  zero GLB + zero three fetches. For Home's measured Lighthouse numbers see the table below.
- Scroll → `cinematic.progress` (plain object, never React state) → `cinematicState(p)` →
  `useFrame` damps camera + drives `macbook.setLid/setScreenPower` + `bootPhase` store.
- Boot sequence = real DOM via drei `<Html transform>` synced to a screen anchor
  (`BOOT_HTML_SCALE` calibrated). Emissive screen plane ramps for power-on.
- Fallbacks: `useCanRender3D` gates phones / low-tier / reduced-motion / no-WebGL2 /
  Save-Data → zero Three.js. **Correction:** the live home page (`HomeExperience`) falls back
  to `FlatWorkspace`, not `ScenePoster`. `ScenePoster` is `CinematicSection`'s fallback, and
  `CinematicSection` has no call sites — nothing on the site can reach it. E2E-verified for
  all four gates (reduced-motion, no-WebGL2, phone viewport, Save-Data): no canvas, no GLB
  fetch, no three chunk.
- **60 fps** on GPU (Apple M4 / ANGLE-Metal) is an **unmeasured, by-eye claim** — there is no
  frame-rate harness in the repo. Treat it as a target until one exists.
- `app/dev/cinematic/page.tsx` — dev-only calibration harness (`?p=0..1`), noindex
  (robots disallows `/dev/`). Safe to delete.

- GLB optimized: `public/models/macbook-opt.glb` (8.34 MB → 1.18 MB, lid/base separation
  preserved). The unreferenced 8.3 MB original has been **deleted** from `public/models/`.
- `npm run build` / `dev` / `lint` / `typecheck` all clean.
- **Lighthouse — measured 2026-08-28**, Lighthouse 13.4.1 against `next start` on
  localhost, Apple M4, headless Chrome. Median of repeated runs; the full table with
  caveats lives in `docs/DEPLOYMENT.md` §3.

  | Route | Perf | A11y | Best-pract. | SEO | LCP | TBT | CLS |
  |---|---|---|---|---|---|---|---|
  | `/` desktop | 97–98 | 100 | 96 | 100 | 1.1–1.2s | 0ms | 0 |
  | `/work` desktop | 100 | 100 | 96 | 100 | 0.8s | 0ms | 0 |
  | `/contact` desktop | 100 | 100 | 96 | 100 | 0.8s | 0ms | 0 |
  | `/work/[slug]` desktop | 100 | 100 | 96 | 100 | 0.7s | 0ms | 0 |
  | `/` mobile | 84 | 100 | 96 | 100 | 4.5s | 0ms | 0 |

  Best-practices is 96, not 100, on **every** route: the two `/_vercel/*` beacon 404s log
  console errors off-Vercel. That one resolves on the platform. The others do not:
  `/` desktop is 97–98 (not 100) and mobile `/` is **84** with LCP **4.5s** — the LCP
  element is the hero photo through `/_next/image`, and Lighthouse reports no
  `fetchpriority=high` on its preload. The previously documented "100/100/100/100 desktop,
  mobile 99 / LCP 1.6s" is not reproducible here and has been replaced by these numbers.
- Deliberate spine adjustments (flagged): `gltfjsx` component generation deferred to Phase 3
  (so `three`/R3F stay out of the WebGL-free bundle); shadcn/Radix deferred to Phase 4–5
  (hand-written primitives for now); Framer Motion reserved for Phase 4 workspace transitions
  (spine reveals use a dependency-free IntersectionObserver `Reveal`).
- Stack note: `@latest` resolved Tailwind v4 (CSS-first `@theme` in `app/globals.css`, not a
  `tailwind.config.ts`), `motion` v12, `zod` v4, `lucide-react` v1 (brand icons removed →
  inline `BrandIcons.tsx`). Next pinned to **15.x** (latest was 16).

### Run it
- Default port 3000 may be busy (another local project). Use: `PORT=3001 npm run dev` → open
  `http://localhost:3001`. Production check: `npm run build && PORT=3001 npm run start`.
