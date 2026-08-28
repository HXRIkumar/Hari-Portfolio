# Performance Strategy

Explicit budgets and the mechanisms to hold them. The centerpiece is an 8.1 MB WebGL model;
the discipline here is what keeps it from tanking Core Web Vitals.

---

## 1. Budgets (hold to these; CI-checkable)

### Core Web Vitals (field targets, p75)

| Metric | Target | Notes |
|---|---|---|
| **LCP** | **< 2.0s** | Never the GLB — that part holds. But **measurably not DOM text either**: Lighthouse names the LCP element as the hero photo via `/_next/image`. Desktop 1.1–1.2s (in budget); **mobile 4.5s (out of budget)**. See `DEPLOYMENT.md` §3.2 |
| **INP** | **< 200ms** | assistant + section switching must stay snappy |
| **CLS** | **< 0.05** | reserve space for hero, canvas, images; `next/font` (no FOUT) |
| Lighthouse (all categories) | **≥ 90** | perf, a11y, best-practices, SEO. Measured 2026-08-28: met on desktop (97–100) — **missed on mobile perf (84)** |

### Asset / bundle budgets

| Asset | Budget | Mechanism |
|---|---|---|
| Initial JS (landing route, gzip) | **≤ 130 KB** | Three.js/drei/GSAP all lazy & code-split out of first load |
| Three.js + R3F + drei chunk | **≤ 180 KB** gz, **lazy** | `dynamic(ssr:false)`, loaded on viewport/idle only |
| `macbook-opt.glb` | **≤ 1.8 MB** (stretch 1.3) | meshopt + strip UV sets + KTX2 + keyboard decimate (model-analysis §8) |
| Hero poster image | ≤ 120 KB | AVIF/WebP, responsive `sizes` |
| Per-route JS (workspace sections) | ≤ 60 KB gz each | server components + small islands |
| Total transfer, landing, first view | ≤ 350 KB (excl. lazy 3D) | budget excludes below-the-fold 3D |
| Fonts | ≤ 3 files, ≤ 120 KB total | variable, `font-display: swap`, subset |

> **The GLB is explicitly out of the LCP path.** It is never required to paint the hero.
> If the model never loads, the page is still complete.

---

## 2. The non-negotiable: 3D is enhancement, loaded late

1. **Landing paints with zero WebGL.** Hero is server-rendered DOM text + a static poster.
   LCP is text.
2. **Canvas mounts lazily**: `dynamic(() => import(...), { ssr: false })`, triggered by
   `IntersectionObserver` (cinematic section approaching) **and** `requestIdleCallback`
   after first paint — whichever first, but never before LCP.
3. **GLB fetched only when the canvas mounts**, with `useGLTF.preload` kicked off at the same
   gate (not earlier). meshopt/draco decoder loaded alongside.
4. **Suspense** wraps the Canvas and the GLB; fallback is the poster (no spinner).

```tsx
const SceneRoot = dynamic(() => import('@/components/three/SceneRoot'), {
  ssr: false,
  loading: () => <ScenePoster />,
})
```

---

## 3. GLB compression & texture strategy

From `3d-model-analysis.md` §8 — summary of the pipeline (run once, commit `macbook-opt.glb`):

- **Geometry**: `EXT_meshopt_compression` (or DRACO) + **strip unused `TEXCOORD_1/2/3`**
  (~1.12 MB saved) + dedup/weld/prune. meshopt preferred (faster decode, smaller decoder).
- **Keyboard decimation**: the keycap mesh is 31% of all triangles; simplify ~40–50% (it's
  never inspected up close at our camera distances).
- **Textures**: KTX2/Basis (`--texture-compress ktx2 --texture-size 512`); WebP as the
  fallback if KTX2 tooling is unavailable in CI. KTX2 also cuts **GPU memory**, not just
  transfer.
- **Decoders**: self-host meshopt/KTX2 decoders under `public/` (or pin a CDN) so there's no
  surprise third-party fetch.

Quantify before/after in the PR that lands the optimized asset (file size, tris, draw calls,
GPU memory via `gltf-transform inspect`).

---

## 4. Runtime rendering discipline

| Lever | Setting |
|---|---|
| DPR | `dpr={[1, 1.75]}` capped; lowered to `[1, 1]` under PerformanceMonitor stress |
| Frameloop | `frameloop="demand"` when cinematic idle/off-screen; `"always"` only while pinned section active |
| Pause when hidden | `document.visibilitychange` → stop the loop when tab/section not visible |
| Shadows | one soft contact shadow (baked-feel); drop entirely under low quality |
| Lights | 3–4 lights max; no real-time shadow-casting spam |
| Env map | small compressed HDRI or drei lightformers; reduce resolution under stress |
| Antialias | MSAA on high quality; off + cheap FXAA-equivalent or none on low |
| Post-processing | **avoid heavy bloom/SSAO**; the "glow" is an emissive plane + light, not a postFX stack |
| Hot loop | zero allocations in `useFrame`; reuse scratch `Vector3`/`Quaternion`; transforms via refs (no React state) |
| Auto-quality | drei `<PerformanceMonitor>`: `high → low → off(poster)` based on sustained fps |

---

## 5. Mobile & weak-device policy — do NOT ship Three.js to phones

The MacBook experience **degrades to a static path, not a degraded WebGL path**, when the
device can't reliably hold 60fps.

**Capability gate (before mounting any WebGL):**
- `matchMedia('(pointer: coarse)')` + viewport width `< 768px` → **phone path: no WebGL.**
- `navigator.hardwareConcurrency < 4` or `deviceMemory < 4` → low-tier → no WebGL or forced
  low quality on tablets.
- `prefers-reduced-motion: reduce` → static path (see `animation-plan.md` §6).
- No `WebGL2` context available → poster path.
- Save-Data header / slow connection → poster path.

**Phone path** = the **poster fallback**: a pre-rendered, optimized image (or a short, muted,
`playsInline` looped MP4/WebM under ~500 KB) of the open, booted laptop framing the
workspace — then the **real DOM workspace** directly below/within. Full content, full
navigation, full assistant; zero Three.js bytes shipped. This is a hard rule from the spec
and we agree: a janky 3D laptop on a phone is worse than a beautiful static one.

**Tablet** = WebGL allowed at capped quality if the gate passes; else poster.

---

## 6. Images & media

- `next/image` everywhere; AVIF/WebP; explicit `width/height` or `sizes` (no CLS).
- Project screenshots lazy-loaded below the fold; hero poster `priority`.
- Diagrams as inline SVG where possible (crisp, tiny, themeable).
- Resume PDF served statically; prefetched on Resume route hover.

---

## 7. JS shipping discipline

- Server Components by default; client islands kept tiny and leaf-level.
- `@react-three/*`, `gsap`, `three`, `framer-motion` must **not** appear in the landing
  route's first-load JS — verify with `@next/bundle-analyzer` in CI.
- Tree-shake drei imports (named, not namespace).
- `modularizeImports` / barrel hygiene so icon and util imports don't pull the world.
- Lenis is light and loads with the providers; ScrollTrigger loads with the cinematic.

---

## 8. Caching & delivery

- Static assets (GLB, poster, fonts) → immutable, long `max-age`, hashed filenames; set via
  `next.config` headers.
- Route segments SSG/ISR; assistant + GitHub API responses cached/revalidated server-side.
- Vercel Edge for static; Node runtime only for the AI route if a provider SDK needs it.

---

## 9. Measurement & guardrails

> Everything in this section is a **plan**, not a description of the repo, except where
> marked. Current measured numbers and the commands that produce them:
> `docs/DEPLOYMENT.md` §3.2.

- **CI** (*planned*): Lighthouse CI (mobile + desktop) with the budgets above as assertions;
  bundle-size check on the landing route; fail the build on regressions. What exists today is
  `.github/workflows/ci.yml` running typecheck / lint / build / Playwright — no Lighthouse
  step yet.
- **Field**: `web-vitals` reporting (LCP/INP/CLS) to an analytics endpoint.
- **Dev**: r3f `<Perf>` overlay (drei) behind a flag; `gltf-transform inspect` in the asset PR.
- Every phase's "definition of done" (`implementation-roadmap.md`) re-checks the budget that
  phase could regress.
