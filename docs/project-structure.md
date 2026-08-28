# Project Structure

Folder/file layout with a one-line purpose per directory, plus naming conventions and where
types/content/data live. This is the target structure; phases fill it in incrementally
(`implementation-roadmap.md`).

---

## Tree

```
hari-portfolio/
├─ app/                          # Next.js App Router — routes are the crawlable source of truth
│  ├─ layout.tsx                 # RootLayout (S): fonts, metadata defaults, Providers, global chrome
│  ├─ page.tsx                   # Landing + About + Journey (the single-scroll home), SSG
│  ├─ globals.css                # Tailwind layers + design tokens (CSS vars)
│  ├─ opengraph-image.tsx        # dynamic OG image (per-route variants colocated)
│  ├─ sitemap.ts                 # generated sitemap
│  ├─ robots.ts                  # robots policy
│  ├─ manifest.ts                # PWA-lite manifest (icons, theme color)
│  ├─ work/
│  │  ├─ page.tsx                # Projects index (SSG)
│  │  └─ [slug]/page.tsx         # Project case study (generateStaticParams)
│  ├─ research/page.tsx          # Research (SSG)
│  ├─ resume/page.tsx            # Interactive resume (SSG) + PDF link
│  ├─ experience/page.tsx        # Roles & internships (SSG)
│  ├─ contact/page.tsx           # Contact (SSG)
│  └─ api/
│     ├─ assistant/route.ts      # AI inference endpoint (server; provider-swappable, keys server-side)
│     └─ github/route.ts         # GitHub data endpoint (server; mock now, REST later)
│
├─ src/
│  ├─ components/
│  │  ├─ three/                  # ALL WebGL/R3F (client-only, dynamically imported)
│  │  │  ├─ SceneRoot.tsx        # dynamic(ssr:false) wrapper + Suspense + poster fallback
│  │  │  ├─ ExperienceScene.tsx  # cinematic orchestrator + timeline
│  │  │  ├─ CameraRig.tsx        # camera + useFrame lerp
│  │  │  ├─ Lighting.tsx, Environment.tsx
│  │  │  ├─ ScenePerfGuard.tsx   # PerformanceMonitor → quality downgrade/pause
│  │  │  └─ macbook/
│  │  │     ├─ Macbook.tsx       # hand-written wrapper: hinge pivot, refs, screen surface (see model-analysis §8c)
│  │  │     ├─ MacbookModel.tsx  # gltfjsx-generated (regenerated, do not hand-edit)
│  │  │     ├─ ScreenSurface.tsx # our emissive plane ("power on")
│  │  │     ├─ ScreenStage.tsx   # <Html transform> host for boot sequence
│  │  │     └─ nodes.ts          # node-index → semantic role map (model-analysis §7)
│  │  ├─ workspace/              # the "OS" chrome + section host (client)
│  │  ├─ sections/              # About/Projects/Research/Resume/Experience/Contact (mostly server)
│  │  ├─ landing/               # Hero, RoleSwitcher, CTAs
│  │  ├─ journey/               # JourneyTimeline + stages
│  │  ├─ assistant/             # Ask Hari AI (persistent island)
│  │  ├─ github/                # GitHubPanel + cards
│  │  ├─ providers/             # Lenis, reduced-motion, theme, store hydrator
│  │  └─ ui/                    # shadcn-derived primitives, restyled to our system
│  │
│  ├─ content/                   # TYPED CONTENT LAYER — single source of truth
│  │  ├─ profile.ts              # bio, roles, taglines, focus areas
│  │  ├─ projects.ts            # Project[] — the four case studies
│  │  ├─ journey.ts            # 2023→2026 timeline stages
│  │  ├─ site.ts               # siteConfig (URL resolver), navSections
│  │  └─ index.ts              # barrel + content helpers
│  │  # PLANNED, not present: research.ts, experience.ts.
│  │  # DELETED: resume.ts (exported, imported by nothing) and github.mock.ts
│  │  #          (fixtures for a source with zero call sites).
│  │
│  ├─ lib/
│  │  ├─ ai/                    # assistant: types, providers (mock/openai/gemini/langgraph), retriever, tools
│  │  │  ├─ types.ts            # ChatProvider, Retriever, ChatEvent, AssistantToolCall
│  │  │  ├─ provider.ts         # selectProvider() by env (SWAP POINT)
│  │  │  ├─ providers/mock.ts   # fully-functional offline provider
│  │  │  ├─ retriever.ts        # mock cosine/keyword retriever (SWAP POINT)
│  │  │  └─ tools.ts            # tool schemas (Zod) + dispatcher
│  │  ├─ github/                # GitHubSource interface + mock/REST (SWAP POINT)
│  │  ├─ motion/                # easing/duration tokens, lerp helpers, ScrollTrigger setup
│  │  ├─ seo/                   # metadata builders, JSON-LD generators
│  │  └─ utils/                 # cn(), env(), formatters, guards
│  │
│  ├─ stores/                    # Zustand: scene, workspace, assistant, prefs
│  ├─ hooks/                     # useReducedMotion, useScreenRect, useMediaQuery, useInView
│  ├─ types/                     # shared cross-cutting types (Project, ResumeEntry, GLTFResult, …)
│  └─ styles/                    # design tokens source (if not inlined in globals.css)
│
├─ public/
│  ├─ models/
│  │  └─ macbook-opt.glb        # optimized, shipped (meshopt + KTX2) — generated, committed
│  │                            # (the 8.3 MB original was deleted: zero references, and it
│  │                            #  was publicly fetchable on every deploy)
│  ├─ posters/                  # pre-rendered laptop poster(s) for fallback/LCP
│  ├─ images/                   # project screenshots, OG assets (placeholders marked)
│  ├─ hari-k-resume.pdf         # downloadable resume
│  ├─ draco/ | basis/           # decoder assets if self-hosting (else CDN)
│  └─ fonts/                    # self-hosted fonts (next/font)
│
├─ scripts/
│  └─ glb/                      # analyze.mjs, world.mjs, tex.mjs (model inspection, reproducible)
│
├─ docs/                         # this folder (architecture, plans, strategies)
├─ CLAUDE.md                     # how to work in this repo (conventions + stack)
├─ next.config.ts                # transpile drei, GLB loader, image domains, headers
├─ tailwind.config.ts            # design tokens → Tailwind theme
├─ tsconfig.json                 # strict; path aliases (@/…)
├─ .env.example                  # only vars the code reads: NEXT_PUBLIC_SITE_URL,
│                                #   NEXT_PUBLIC_CLARITY_ID (no secrets committed)
└─ package.json
```

---

## Naming conventions

| Thing | Convention | Example |
|---|---|---|
| Components | `PascalCase.tsx`, one component per file (+ colocated sub-parts if small) | `ProjectCard.tsx` |
| Hooks | `useThing.ts` | `useScreenRect.ts` |
| Stores | `useXStore.ts`, selector hooks exported | `useSceneStore.ts` |
| Types | `PascalCase`, in `src/types` or colocated `*.types.ts` | `Project`, `MacbookHandle` |
| Content | `domain.ts` exporting typed const arrays/objects | `projects.ts` |
| Utils | `camelCase.ts` | `cn.ts`, `formatDate.ts` |
| Constants | `SCREAMING_SNAKE` for true constants | `MACBOOK_NODES` |
| Server vs client | `'use client'` only where needed; default server | — |
| Generated files | header comment `// GENERATED — do not edit by hand` | `MacbookModel.tsx` |

Path alias: `@/` → `src/` (and `@/app` where helpful). No deep relative `../../../` imports.

---

## Where types live

- **Domain types** (`Project`, `ResumeEntry`, `ResearchItem`, `JourneyStage`, …) → `src/types`,
  imported by both content and components. Content files **import and satisfy** these types,
  so adding content can't drift from the schema.
- **AI types** (`ChatProvider`, `ChatEvent`, `AssistantToolCall`) → `src/lib/ai/types.ts`.
- **3D types** (`GLTFResult`, `MacbookHandle`) → colocated in `src/components/three/macbook`.
- **No `any`.** Use `unknown` + narrowing at boundaries (API responses, GLTF casts).

---

## Where content/data lives

Everything user-facing originates in `src/content/*` as **typed constants**. This single
layer feeds: SSG pages, the workspace UI, the AI retriever, and JSON-LD. There is no second
copy of the truth. Placeholder assets are referenced from `public/images` and rendered with
a visible `Placeholder` badge until real assets land.

The **swap points** (mock → real) were to be commented in `src/lib/ai/provider.ts`,
`src/lib/ai/retriever.ts` and `src/lib/github/source.ts`. **None of those files exist:**
the `ai/` layer was never written, and `github/source.ts` was deleted for having zero call
sites. See `architecture.md` §6–§7, which are now marked as designs rather than features.
