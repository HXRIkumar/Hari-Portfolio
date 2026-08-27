# PROJECT_AUDIT.md

_Read-only audit, 2026-08-28. Reflects the code, not the docs._

## 1. IDENTITY

**Hari K — Portfolio OS** (`package.json` → `hari-portfolio`). A static personal portfolio for one person. A 3D MacBook (`public/models/macbook-opt.glb`) rises, opens and powers on as you scroll, then hands off to a DOM "in-screen browser" with About/Work tabs and case studies for 4 projects. There is **no backend, no database, no API route, and no user input** — it is a brochure site with an elaborate WebGL intro. The user is a technical hiring manager; the problem solved is Hari getting hired.

Do not trust the framing in `CLAUDE.md`/`docs/`: the "AI assistant" and "GitHub integration" are phases 5–6 that **do not exist in code**.

## 2. STACK & ARCHITECTURE

- **TypeScript**, `strict` + `noUnusedLocals`/`noUnusedParameters` (`tsconfig.json`). Zero `any`, zero `@ts-ignore` (verified by grep).
- **Next.js 15.5** App Router, React 19. All routes static/SSG.
- **3D:** three 0.184 + @react-three/fiber 9 + drei 10, via `next/dynamic ssr:false` in `src/components/three/CinematicSection.tsx`.
- **Motion:** GSAP/ScrollTrigger, `motion` v12, `lenis`. **State:** zustand (`src/stores/`).
- **Tailwind v4** (CSS-first `@theme`, no config file); Geist + self-hosted Satoshi.
- **Database:** none. **External APIs called at runtime:** none.
- **Third-party:** `@vercel/analytics`, `@vercel/speed-insights` (zero-config); optional Microsoft Clarity via `NEXT_PUBLIC_CLARITY_ID`.
- **Hosting:** Vercel assumed (`docs/DEPLOYMENT.md`); Node pinned 22.x.

Pieces talk through a typed content layer only: `src/content/*.ts` → components → `app/*/page.tsx`. Scroll drives 3D through a plain mutable object (`three/cinematic/progress.ts`) into `useFrame`, deliberately bypassing React state. No network boundary exists anywhere.

## 3. WHAT ACTUALLY WORKS

- 3D MacBook rise → open → power-on → boot, scroll-driven — **[WORKS]**
- In-screen browser, About/Work tabs, scroll-scrubbed — **[WORKS]** (`WorkspaceBrowser.tsx`, `panels.tsx`)
- Case study open/close inside the Mac screen — **[WORKS]** (`panels.tsx:159`)
- `/work` + `/work/[slug]` SSG, 4 projects, real screenshots — **[WORKS]**
- Lightbox with Esc/←/→, focus trap and return — **[WORKS]** (`ImageLightbox.tsx`)
- Landing hero, role switcher, journey timeline — **[WORKS]**
- Poster fallback for phone/low-tier/reduced-motion/no-WebGL2 — **[WORKS]** (`useCanRender3D.ts`)
- SEO: sitemap, robots, JSON-LD, OG image, base-URL resolver, `/dev/*` noindex, 404 — **[WORKS]**
- Contact "terminal" — **[PARTIAL]** styled `mailto:`/`tel:`/external links. No form, no submission, no backend.
- Résumé data `src/content/resume.ts` — **[MOCKED DATA]** and **dead code**: exported from the barrel, imported by no component.
- GitHub layer (`src/lib/github/source.ts`, `src/content/github.mock.ts`) — **[MOCKED DATA]**, fully **dead**: `getGitHubSource()` has zero call sites; `GITHUB_SOURCE` is read only inside a comment (`source.ts:32`).
- AI assistant — **absent entirely** despite `.env.example` `AI_PROVIDER`.

## 4. WHAT IS BROKEN OR MISSING

1. **Not under version control.** No `.git` (`git status` → `fatal: not a git repository`). No history, no remote, no undo.
2. **The résumé is a 719-byte placeholder PDF** printing "Resume - placeholder". Wired to three CTAs (`LandingHero.tsx:81`, `HomeExperience.tsx:89`, `SiteFooter.tsx:11`) plus the contact terminal. Worst single embarrassment on a hiring portfolio.
3. **Zero tests.** No `*.spec.*`/`*.test.*`, no playwright/vitest/jest dependency, no test script. `docs/DEPLOYMENT.md` §3 claims "Playwright E2E: **17/17**" and "In-MacBook flow: **7/7**" — those artifacts are not in the repo. The claim is unverifiable.
4. **No error boundary anywhere.** No `app/error.tsx`, no `app/global-error.tsx`. `SceneRoot.tsx:22` uses `<Suspense fallback={null}>`, which catches *pending*, not *throw*. If the GLB 404s or fails to parse, `useGLTF` throws past the Canvas to no boundary → the entire home page becomes Next's default error page. Highest-probability runtime failure.
5. **Architecture diagrams missing on all 4 case studies** — badged placeholder (`ProjectCaseStudy.tsx:60-67`), on the pages meant to prove depth.
6. **8.3 MB served for nothing.** `public/models/macbook.glb` (8,335,676 bytes) is unreferenced — only `macbook-opt.glb` is used (`macbookConfig.ts:12`) — but sits in `public/`, so it deploys and is publicly fetchable.
7. **Dead code + misleading env surface:** `resume.ts`, `lib/github/`, `github.mock.ts`, and `.env.example` entries `AI_PROVIDER`, `GITHUB_SOURCE`, `NEXT_PUBLIC_ENABLE_3D` (the last read nowhere).
8. **No CI.** No `.github/workflows`. Nothing enforces typecheck/lint/build.
9. **Personal phone number in static HTML** (`profile.ts:24`) — scrapable. A decision, but flag it.
10. **`npm run lint` uses `next lint`**, deprecated in 15 and removed in 16.
11. Stale 95 MB `.next/` and 414 KB `tsconfig.tsbuildinfo` in the tree.
12. **Auth absent and correctly so** — a static site needs none. Not a gap.

Not broken despite appearances: `/research`, `/experience`, `/resume` are permanent redirects in `next.config.ts`. No dead nav links.

## 5. COMPLETION ESTIMATE

- **Data model — 90%.** `src/types/content.ts` complete and strict; only the unused résumé shape is stale.
- **Backend/API — N/A.** None exists; none needed as scoped.
- **Core logic — 90%.** Scroll→3D→DOM handoff, hinge math, progress mapping all done.
- **Frontend — 85%.** Every intended surface renders; gaps are assets, not components.
- **Auth — N/A.** No accounts, no protected data.
- **Error handling — 35%.** 404 and per-image `onError` only; no error boundary, no GLB-failure path.
- **Tests — 0%.** Zero files, contradicting the docs.
- **Deployment — 70%.** Env resolution robust and `DEPLOYMENT.md` thorough; blocked by no git and no CI.

Unverified: `typecheck`/`lint`/`build` and the Lighthouse 100s — **UNKNOWN, needs a `npm run build` run** (barred by this audit's read-only scope).

## 6. PATH TO DEPLOYABLE

**MUST-HAVE-FOR-V1**
1. `git init`, commit, push to a remote — whole repo — **0.5h**
2. Real résumé PDF; drop `placeholder: true` at `TerminalContact.tsx:28` — **0.25h** (owner asset)
3. Add `app/error.tsx` + `global-error.tsx`, and an error boundary degrading `SceneRoot` → `ScenePoster` — `app/`, `CinematicSection.tsx`, `SceneRoot.tsx` — **2h**
4. Delete `public/models/macbook.glb` — **0.1h**
5. Run typecheck/lint/build, fix fallout — **1h**
6. Supply + wire 4 architecture diagrams — `ProjectCaseStudy.tsx`, `projects.ts`, `public/images/projects/` — **3h** (owner asset)
7. Playwright smoke suite (routes 200, no console errors, lightbox keyboard, poster fallback) — new `e2e/`, `package.json` — **4h**
8. CI running typecheck + lint + build + smoke — `.github/workflows/ci.yml` — **1.5h**

**NICE-TO-HAVE**
9. Delete dead code; prune `.env.example` to the 2 vars actually read — **1h**
10. Migrate `next lint` → `eslint` CLI — **0.5h**
11. Real GitHub REST source behind the existing interface — **4h**
12. Decide if the phone number stays public — **0.25h**
13. `app/loading.tsx` — **0.5h**

## 7. AUTONOMOUS WORK PLAN

**(a) SAFE TO DO UNATTENDED**
- 1 (local `git init` + commit only, **not** the push), 3, 4 (safe: zero references, grep-verified), 5, 7 (installs `@playwright/test`; no paid API, no credentials), 8 (author YAML; unvalidatable without a remote), 9, 10, 13.

**(b) NEEDS HUMAN INPUT**
- **Résumé PDF** — provide the final file. No agent can author it.
- **Architecture diagrams** — supply 4, or approve an agent drafting them from `projects.ts` prose. That is a claims-accuracy call about real systems.
- **Git remote** — which URL, public or private? Do the four `*-screen/` screenshot dirs stay excluded (currently gitignored)?
- **`resume.ts` content** — real university/dates/certs, or confirm deletion?
- **GitHub REST (11)** — `GITHUB_TOKEN`, plus: should a live-repos panel exist at all, given its UI was never built?
- **Phone number** — keep `+91 74186 92770` in public HTML?
- **Deploy target** — Vercel project + domain for `NEXT_PUBLIC_SITE_URL`.

## 8. BLOCKERS FOR OVERNIGHT RUN

**Present and sufficient:** `node_modules/` installed; Node v22.23.1 matches pinned 22.x. `macbook-opt.glb` (1.2 MB) present, so 3D runs offline. All project screenshots present. **No env var is required to run or build** — `NEXT_PUBLIC_SITE_URL` falls back to localhost (`src/content/site.ts`), Clarity no-ops when blank, Vercel Analytics no-ops locally. No DB, no migrations, no seed data, no paid service, no model download.

**Absent — will block or degrade:**
- **`.git` and any remote.** Any push/branch/revert step dies instantly. **This alone can kill the run.**
- **Test framework + browsers.** Needs `npm i -D @playwright/test` + `npx playwright install` (~100–400 MB, network required).
- **`.env.local`.** Fine for build; means generated OG/sitemap URLs are localhost-scoped.
- **Real résumé PDF, architecture diagrams** — owner-supplied.
- **`GITHUB_TOKEN`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `NEXT_PUBLIC_CLARITY_ID`** — all absent, all unused by current code.
- **Vercel account/token** — absent. Deployment cannot be automated.

## 9. RISKS

- **No version control = no undo.** Largest risk by far. Fix before any other unattended work.
- **Build-over-dev cache collision.** `npm run build` while `npm run dev` is live on the same `.next` crashes dev (`__webpack_modules__`). An agent doing both will hit it.
- **Port collision** — 3000 belongs to another project; use `PORT=3100`.
- **`useGLTF` throwing with no boundary** (§4.4) — an agent touching GLB paths or `public/models/` filenames can break the whole home page while typecheck and lint both pass.
- **Hand-calibrated 3D constants** (`CLOSE_ANGLE` 106°, `BOOT_HTML_SCALE`, `LID_MESH_NAMES`) are visually tuned with zero test coverage. "Cleaning up" these silently breaks the cinematic.
- **Playwright browser download** — hard fail point at 2am on a flaky connection.
- **Secrets: none found.** Grep for `sk-*`/`ghp_`/`AIza*`/api-key patterns across `src`, `app`, configs and `.env.example` returned nothing. No `.env.local`.
- **Destructive DB ops: impossible** — no database.
- **PII** — real phone and email in committed content; they publish on deploy.
- **Doc drift is itself a risk.** `DEPLOYMENT.md` asserts passing suites that don't exist; an agent trusting it will skip writing the tests actually missing. `docs/PROJECT-EXTRACTION.md` is the one honest doc — prefer it.

## 10. STANDOUT POTENTIAL

What genuinely impresses is the discipline, not the laptop. Strict TS with `noUnusedLocals` and **zero** `any`/`@ts-ignore` across ~75 files. A real grasp of the React performance boundary — scroll progress deliberately kept out of zustand and pushed through a mutable object into `useFrame` — which is the correct call and the one most candidates get wrong. Three.js genuinely absent from first-load JS via `dynamic ssr:false` plus a scroll-intent gate, with the documented reason an IntersectionObserver would mis-fire at scroll 0. A capability-gated fallback (`useCanRender3D.ts`) checking WebGL2, `deviceMemory`, `hardwareConcurrency`, coarse pointer and Save-Data before shipping any WebGL. Accessibility as load-bearing: `inert` on the hidden 3D workspace so it can't trap focus, a focus-trapping lightbox with focus return, redirects so removed routes don't 404. And `docs/3d-model-analysis.md` — a measured, scripted GLB analysis with node-index→role mapping because the Sketchfab names are garbage. A senior reviewer will notice that.

What makes it look like a tutorial project: it is a static site with no backend, no data, no concurrency, no failure modes, so the hard parts of software are simply absent. The "portfolio OS" framing oversells a brochure. Four case studies narrate agentic AI systems in confident detail while the portfolio itself calls zero LLMs; the mock GitHub source and `AI_PROVIDER` env var are architecture theatre with no consumer, which reads worse than omitting them. No git history removes the strongest evidence of how someone works. Zero tests beside docs claiming "17/17" is the most damaging item: a reviewer who checks will conclude the docs are aspirational and distrust every other claim, Lighthouse included. And the résumé button downloads a file that says "placeholder."

**Highest-credibility single addition: a real test suite plus CI, under git.** Not for coverage — to convert every existing claim from assertion into evidence. Playwright specs pinning the boot cinematic at fixed scroll positions, the lightbox keyboard contract, the poster fallback under emulated no-WebGL/reduced-motion, and a Lighthouse budget assertion, all green in GitHub Actions. That turns "I built a 3D portfolio" into "I hold a 3D portfolio to a measured performance and accessibility contract on every commit" — a materially different signal, and it closes the credibility hole the current docs opened.
