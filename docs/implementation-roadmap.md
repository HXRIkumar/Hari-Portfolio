# Implementation Roadmap

Phased build order. **`npm run dev` works after every phase.** Each phase is independently
shippable, has a definition of done (DoD), and names its risks. We build the spine first
(content + real DOM site), then layer the cinematic, then the intelligence.

Sequencing principle: **the site must be a complete, accessible, fast portfolio before the
MacBook ever appears.** That way, if 3D slips, we still have a great site — and the 3D is
pure upside, never a dependency.

---

## Phase 0 — Foundation & asset pipeline
**Goal:** scaffold + optimized model + design tokens. No features yet.

- Next.js 15 (App Router, TS strict) + Tailwind + shadcn init + path aliases.
- ESLint (`jsx-a11y`), Prettier, `tsconfig` strict, CI skeleton (lint/typecheck/build).
- `next/font` (Geist Sans/Mono + display face), design tokens in `globals.css` +
  `tailwind.config.ts` (from `design-system.md`).
- **Run the GLB optimization pipeline** (`3d-model-analysis.md` §8), commit
  `public/models/macbook-opt.glb`; record before/after numbers.
- Generate `MacbookModel.tsx` via `gltfjsx`; do **not** wire it up yet.
- `.env.example`; Vercel project connected.

**DoD:** `npm run dev` serves a blank styled page; `npm run build` passes; optimized GLB
≤ 1.8 MB committed; tokens render. **Risk:** KTX2 tooling availability in CI → fallback to
WebP textures (documented).

---

## Phase 1 — Content layer + real, crawlable site (no 3D, no OS)
**Goal:** the entire portfolio as plain, excellent, accessible DOM. This is the safety net.

- Typed content (`src/content/*`): profile, projects (Talbotiq, Apollo, Smart Resume AI, ML),
  research, resume, experience, journey, github mock. Realistic **placeholder** copy/images,
  clearly badged.
- Domain types in `src/types`; content satisfies types.
- All routes as Server Components/SSG: `/`, `/work`, `/work/[slug]`, `/research`, `/resume`,
  `/experience`, `/contact`. Semantic HTML, landmarks, headings.
- Landing hero (DOM): wordmark, RoleSwitcher island, tagline, CTAs. Journey timeline (static
  first).
- SEO baseline: per-route metadata, sitemap, robots, JSON-LD `Person`/`CreativeWork`, OG
  defaults.
- Resume PDF download wired.

**DoD:** every section reachable + readable with JS off; Lighthouse SEO/a11y ≥ 90; LCP is
hero text < 2s; `curl` shows full content. **Risk:** placeholder content masquerading as real
→ enforce the `Placeholder` badge.

---

## Phase 2 — Smooth scroll + motion system + Journey
**Goal:** the motion foundation, still no WebGL.

- Lenis provider + single-ticker wiring with GSAP ScrollTrigger (`architecture.md` §5).
- Motion tokens (`src/lib/motion`), `Reveal` component, `MotionConfig reducedMotion="user"`.
- Journey timeline becomes scroll-driven (with reduced-motion static fallback).
- Section transition micro-interactions (Framer Motion) scaffolded.

**DoD:** buttery scroll; reveals respect reduced motion; no jank; no layout shift.
**Risk:** Lenis vs native scroll/anchor conflicts → test deep links + skip-links carefully.

---

## Phase 3 — The MacBook cinematic (the centerpiece)
**Goal:** the scroll-driven 8-stage sequence, rise → open → power-on → boot.

- `SceneRoot` (dynamic, `ssr:false`, lazy on viewport/idle) + Canvas + Suspense + poster.
- `Macbook.tsx` wrapper: hinge re-pivot, imperative `setLid`/`setScreenPower`, screen
  surface, node/role map (`3d-model-analysis.md` §6–§8).
- Camera rig + lighting + env; pinned ScrollTrigger driving refs → `useFrame` (no React state
  in the loop).
- Stages 1–6 (rise, settle, push-in, lid open, hold, power-on) with the easing tokens.
- `<PerformanceMonitor>` auto-quality; capability gate (no WebGL on phones/low-tier);
  poster + reduced-motion paths.

**DoD:** desktop holds 60fps through the full scrub (and reverse); phones get the poster;
reduced-motion gets the static booted pose; lid rotates about the correct hinge; LCP
unaffected (3D still lazy). **Risk (highest):** hinge axis/sign calibration, and the
multi-library scroll brawl → mitigated by measured pivot + single-ticker rule; calibrate with
`leva`.

---

## Phase 4 — Boot sequence + handoff to the workspace OS
**Goal:** stage 7–8; the `<Html transform>` boot dissolves into the real DOM workspace.

- Boot sequence in `<Html transform>` (decorative, `aria-hidden`): streamed lines, ≤1s feel.
- Screen-rect measurement (ResizeObserver → `useSceneStore`); camera locks head-on.
- Handoff: `bootPhase → 'ready'` mounts/cross-fades the **real DOM Workspace** over the
  screen rect; WebGL parks behind.
- Workspace chrome (menubar/dock/window frame) wrapping the existing routed sections; instant
  section switching via soft-nav; focus management + `aria-live` on switch.

**DoD:** the OS feels instant; URLs stay canonical + deep-linkable; full keyboard/SR path
through the workspace; back button works; no content only-in-canvas. **Risk:** `transform`
Html quirks during boot, and the handoff timing → keep boot Html tiny/short; the workspace is
plain DOM, not transform.

---

## Phase 5 — AI Assistant "Ask Hari AI" (mock, with tool-calling navigation)
**Goal:** the differentiator — persistent assistant that answers *and* navigates.

- `AssistantRoot` (persistent island, portal'd, never unmounts) + launcher (desktop FAB /
  mobile widget) + panel.
- `ChatProvider` interface + **functional offline `mock` provider** (intent matching +
  retrieval over typed content; token-streamed feel).
- `Retriever` mock (in-memory cosine/keyword) — RAG-ready interface, documented swap points.
- Tool layer: Zod-validated `navigate`/`showProject`/`openResume`/`scrollTo`; dispatcher →
  `useWorkspaceStore` (real soft-nav + camera nudge). "Show Apollo Tyres" → opens the case
  study.
- `app/api/assistant/route.ts` server route (keys server-side; mock needs none).
- Full a11y (`accessibility-strategy.md` §6).

**DoD:** assistant answers grounded questions offline; navigation tool actually moves the
workspace + updates URL; survives every route change; fully keyboard/SR operable.
**Risk:** tool-call → navigation race conditions → validate + queue actions; announce before
navigating.

---

## Phase 6 — GitHub integration (mock-first)
**Goal:** activity/repos/current-work, swappable to real API later.

- `GitHubSource` interface; `MockGitHubSource` (typed fixtures) wired into `GitHubPanel`.
- `app/api/github/route.ts` (mock now); documented `RestGitHubSource` swap point + caching
  plan.

**DoD:** GitHub panel renders from the interface; swapping providers is a one-file change.
**Risk:** none significant (mock).

---

## Phase 7 — Polish, performance hardening, a11y/SEO audit, launch
**Goal:** hit every budget; remove every rough edge.

- Lighthouse CI gating (all categories ≥ 90); bundle-analyzer pass; CWV field reporting.
- `axe` + manual VoiceOver/NVDA passes; reduced-motion, 200%/400% zoom, forced-colors.
- Real assets swapped in where available; placeholders clearly remain otherwise.
- Dynamic OG images per route/project; structured data validated (Rich Results).
- Cross-device QA: mobile/tablet/laptop/desktop/ultrawide; WebGL gate verified on real phones.
- Error boundaries (WebGL context loss, assistant failure) verified; copy + empty states.

**DoD:** all budgets met in CI; a11y AA verified manually; the site feels like a product.
**Risk:** scope creep at the finish → freeze features, polish only.

---

## Cross-phase definition of done (applies to every phase)

- `npm run dev` and `npm run build` both pass; TS strict, no `any`, no lint errors.
- The phase's feature has its **keyboard + screen-reader path**, not just mouse.
- The budget that phase could regress is re-checked (`performance-strategy.md` §9).
- Reduced-motion path exists for any new motion.
- Commit-worthy, self-contained increment; risks flagged in the PR.

## Top risks across the whole build (carry-forward watchlist)

1. **Hinge calibration & scroll-library brawl** (Phase 3) — measured pivot + single ticker
   mitigate; budget time for visual calibration.
2. **`<Html transform>` for boot / handoff timing** (Phase 4) — keep transform tiny + short;
   real app is plain DOM.
3. **Performance budget vs 3D** — lazy 3D, mobile no-WebGL, auto-quality; LCP is text.
4. **Assistant tool-calling correctness** (Phase 5) — Zod validation, action queueing,
   announce-before-navigate.
5. **Scope** — the spine-first ordering means a great site exists even if later phases slip.
