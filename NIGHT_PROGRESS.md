# NIGHT_PROGRESS

Ledger for unattended run.


## Task 1 — Establish the baseline — DONE
Pass: 1  Time: 03:16
What changed: No source changes. Ran the verify command against the untouched tree
for the first time; all three stages pass, so nothing needed fixing.
Files: NIGHT_BUILD.md, NIGHT_PROGRESS.md (queue + ledger only)
Verify:
- `npm run typecheck` -> exit 0, no diagnostics (`tsc --noEmit`, TypeScript 6.0.3).
- `npm run lint` -> exit 0, "No ESLint warnings or errors". Emits the Next 15
  deprecation notice for `next lint` (removed in 16) — that is Task 9.
- `npm run build` -> exit 0. Next.js 15.5.19, compiled in 6.3s, 17/17 static pages
  generated. First Load JS shared 103 kB; `/` 141 kB; `/work/[slug]` 119 kB across
  4 SSG project routes. `three` absent from the landing first-load chunk.
- Environment: Node v22.23.1, npm 10.9.8.
Baseline notes carried forward:
- `.next/` and `tsconfig.tsbuildinfo` are NOT git-tracked, so Task 8's
  `git rm -r --cached` step is a no-op; only `.gitignore` additions are needed.
- Build output has no `/research`, `/experience` or `/resume` routes — Task 4's
  redirect assertions must be checked against `next.config.ts`, not against pages.
Commit: (this commit — the task-1 commit on main)

## Task 2 — Error boundaries — DONE
Pass: 1  Time: 03:34
What changed: Added the two missing App Router error files and a real React error
boundary next to the WebGL canvas, so a GLB failure degrades to the existing no-3D
path instead of replacing the page with Next's error screen.
Files:
- `app/error.tsx` (new) — route-level boundary; keeps header/footer/skip-links alive,
  shows `error.digest` as a support ref, wires `reset()` to a real `<button>`.
- `app/global-error.tsx` (new) — owns its own `<html>`/`<body>` (it replaces the root
  layout), imports `globals.css` + `fontVariables` so it still looks like the site.
  Recovery link is a plain `<a>`, not `next/link`: if the app shell threw, a
  client-side navigation is the one thing we must not attempt. Rule documented
  inline with a scoped `eslint-disable-next-line @next/next/no-html-link-for-pages`.
- `src/components/errors/ErrorBoundary.tsx` (new) — generic class boundary with
  `fallback` + `onError`; `onError` exists so a parent can swap layout wholesale
  rather than patch a hole in its own subtree.
- `src/components/workspace/HomeExperience.tsx` — wraps `<SceneRoot />`; on throw,
  `HomeExperience` re-renders `<FlatWorkspace />`.
- `src/components/three/CinematicSection.tsx` — wraps `<SceneRoot />`; on throw,
  collapses the 320vh track to `<ScenePoster />` and stops the ScrollTrigger +
  scroll listener (`sceneFailed` added to both effect guards and dep arrays).
- `src/components/ui/Cta.tsx` — exported `ctaClasses()` so the two error pages'
  real `<button>` elements match the Cta look without duplicating class strings.
Design notes:
- The live home path is `HomeExperience` -> `Workspace3D` -> `SceneRoot`;
  `CinematicSection` (the file the queue named) has **zero call sites** — only
  `app/dev/cinematic` and `HomeExperience` import `SceneRoot`. Both real consumers
  got a boundary; the dev-only harness was left alone.
- Degradation target differs per consumer by design. `CinematicSection` degrades to
  `ScenePoster` as the queue specified. `HomeExperience` degrades to
  `FlatWorkspace`, because its in-screen browser is absolutely positioned from
  `screenRect`, which never becomes ready without the canvas — `ScenePoster` there
  would drop all the About/Work content, violating "content is never locked behind
  the animation". `FlatWorkspace` is that component's existing no-3D path.
- No 3D constants touched: `CLOSE_ANGLE`, `BOOT_HTML_SCALE`, `LID_MESH_NAMES`,
  `progress.ts`, `stages.ts` and `macbookConfig.ts` are byte-identical.
Verify:
- `npm run typecheck` -> exit 0.
- `npm run lint` -> exit 0, no warnings.
- `npm run build` -> exit 0, 17/17 static pages. `/` First Load JS unchanged at
  141 kB and shared still 103 kB — the boundary did not pull `three` forward.
- Runtime smoke against `PORT=3100 next start`: `/`, `/work`, `/contact`,
  `/work/talentgraph-ai` all 200; `/` HTML still contains the "HARI K" hero.
- NOT yet proven at runtime: the actual throw->degrade transition. Forcing it needs
  the GLB request aborted, and Hard Rule 2 forbids moving anything in
  `public/models/`. Task 4 covers it properly via a Playwright `route.abort()` on
  `/models/macbook-opt.glb` asserting the flat workspace renders.
Commit: (this commit — the task-2 commit on main)

## Task 3 — Delete the unused 8.3 MB model — DONE
Pass: 1  Time: 03:47
What changed: Deleted `public/models/macbook.glb` (8,335,676 bytes), which was
deploying and publicly fetchable while nothing loaded it. Repointed the three dev
scripts and the one npm script that named it so nothing is left broken.
Files: `public/models/macbook.glb` (deleted), `scripts/glb/analyze.mjs`,
`scripts/glb/tex.mjs`, `scripts/glb/world.mjs`, `package.json`.
Grep result (`grep -rn "macbook\.glb"`, excluding node_modules/.next/.git) — 16 hits,
zero of them application code:
- **Shipped app code: 0 hits.** `useGLTF` is only ever pointed at `macbook-opt.glb`
  (`macbookConfig.ts:12`); `CinematicSection.tsx:15` inlines the same `-opt` path for
  its byte prefetch. Confirmed at runtime after deletion (see Verify).
- Dev-only GLB forensics scripts, hardcoded (3): `scripts/glb/analyze.mjs:3`,
  `scripts/glb/tex.mjs:2`, `scripts/glb/world.mjs:2`. **Fixed** — each now takes
  `process.argv[2]` and defaults to `macbook-opt.glb`, matching the pattern
  `scripts/glb/hinge.mjs:2` already used. Both `world.mjs` and `analyze.mjs` verified
  to run clean against the optimized GLB after the change.
- npm script (1): `package.json:16` `glb:inspect`. **Fixed** — now inspects
  `macbook-opt.glb`.
- Prose only, no fix needed here (6): `CLAUDE.md:85,144`,
  `docs/project-structure.md:84`, `docs/3d-model-analysis.md:1,25,249,393`.
  **Carried forward to Task 6** (the docs audit) rather than edited here, to keep
  this commit scoped to the deletion.
- Audit records, deliberately left alone (4): `PROJECT_AUDIT.md:46,75` and
  `docs/PROJECT-EXTRACTION.md:192,385` both record "the original is still in
  public/" as a *finding at audit time*. This deletion is the finding being
  resolved, so the record stays accurate as history — and PROJECT-EXTRACTION.md is
  protected by the queue anyway.
- Self-referential (1): `NIGHT_BUILD.md:61`.
Honest caveat: the file was git-tracked, so `git rm` removes it from the working
tree, from every future deploy and from HEAD — but the 8.3 MB blob remains in git
history, so the `.git` directory does not shrink. Purging history would need a
force-push to a remote, which Hard Rule 6 forbids.
Verify:
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0. `npm run build` -> exit 0,
  17/17 static pages, `/` First Load JS unchanged at 141 kB.
- Runtime against `PORT=3100 next start`: `/models/macbook-opt.glb` -> 200,
  1,237,004 bytes (the scene's model still serves); `/models/macbook.glb` -> 404
  (the dead 8.3 MB is gone from the deploy surface).
Commit: (this commit — the task-3 commit on main)

## Task 4 — Playwright smoke suite — DONE
Pass: 2  Time: 04:38
What changed: Finished and made honest the e2e suite that pass 1 had left uncommitted
to the ledger. Added the missing boot-cinematic + in-MacBook flow spec, deleted the
reconnaissance probe, fixed four tests that were passing/failing for the wrong reason,
and wired `test:e2e` scripts.
Files: `e2e/cinematic.spec.ts` (new), `e2e/fallback.spec.ts`, `e2e/lightbox.spec.ts`,
`e2e/routes.spec.ts`, `e2e/helpers.ts`, `playwright.config.ts`, `package.json`,
`.gitignore`; `e2e/_probe.spec.ts` (deleted).
Install: `@playwright/test` 1.62.1 was already present and chromium already in
`~/Library/Caches/ms-playwright` — no network install was needed, so the BLOCKED
branch of this task never applied.
Coverage now (34 tests, all chromium against `next start` on :3100):
- routes (11): all 7 real routes 200 + exactly one h1 + zero console/page/request
  errors; unknown route -> real 404 page with a working way back; robots.txt +
  sitemap.xml; the static assets the pages depend on; JSON-LD parses and carries
  Person + WebSite.
- redirects (6): `/research`, `/experience`, `/resume` asserted twice — raw 308 +
  `Location` header (what crawlers read) and a real navigation that lands and renders.
- fallback (5): reduced-motion, no-WebGL2, phone viewport, Save-Data all reach
  `FlatWorkspace` with **zero** canvas, zero GLB fetch and no three chunk; plus the
  GLB-abort case that proves the task-2 error boundary degrades instead of dying.
- lightbox (7): open reports "image N of 5", arrows navigate and wrap both ways, Esc
  closes and returns focus to the exact trigger, the X button and the backdrop both
  do the same, Tab stays trapped for 8 stops, body scroll locks and unlocks.
- cinematic (5): at scroll 0 the hero owns the screen and the browser is `inert`; at
  a FIXED scroll (track progress 0.55 = 1337px) the canvas is mounted, the GLB was
  fetched, the hero has faded to 0 and stopped taking clicks, and the in-screen
  browser is opacity 1 / not inert / pointer-events auto / projected to a real box;
  at 0.95 the laptop has receded and the browser is inert again; the section tabs
  announce via aria-live; a project opens in-screen, moves focus to the case-study
  heading, and Back returns.
Four tests were wrong, not four bugs found — recorded because the difference matters:
1. `test.use({ reducedMotion: 'reduce' })` never reached `window.matchMedia` in this
   Chromium (probed: `matches === false`), so the "reduced motion" test was silently
   exercising the **3D** path and its no-canvas assertion only passed by luck. Now set
   with `page.emulateMedia()` and the emulation itself is asserted before the test body.
2. The suite claimed to test `ScenePoster` via `/dev/poster`. `/dev/poster` is a
   different thing — a WebGL harness that renders the real 3D MacBook for capturing
   the hero still. And `ScenePoster` is **unreachable from any route**: it is the
   fallback for `CinematicSection`, which still has zero call sites. Test removed and
   replaced with the phone + Save-Data paths, which are real users. Carried to Task 6.
3. `robots.txt` "must not contain localhost" cannot hold for a local build — the
   resolver's documented last resort *is* localhost:3000. Replaced with the resolver's
   actual contract: robots + every sitemap `<loc>` must equal the origin
   `NEXT_PUBLIC_SITE_URL` resolves to, and the not-localhost check now runs only when
   that var is set. Catches a hardcoded origin; no longer red by design.
4. The GLB-abort test asserted zero `pageerror`. drei's GLTF cache rejects its promise
   outside React's tree, so `Could not load /models/macbook-opt.glb` reaches
   `window.onerror` no matter what the boundary does. Narrowed to "nothing except
   that message" — the degradation itself (hero survives, `#flat-about` renders) is
   still asserted hard.
Also: local `workers` capped to 2 and `cinematic.spec.ts` pinned to serial mode. Five
concurrent WebGL scenes on one GPU starved the rAF loop the assertions read, timing
out `evaluate`/`click` on pages that were fine. Untracked `test-results/` (the autosave
commit had added it) and gitignored the Playwright artifact dirs — the rest of Task 8
is still Task 8.
No 3D constants touched: `CLOSE_ANGLE`, `BOOT_HTML_SCALE`, `LID_MESH_NAMES`,
`progress.ts`, `stages.ts`, `macbookConfig.ts` all byte-identical. Zero `src/` or
`app/` source changes in this task — the whole diff is tests, config and ignores.
Verify:
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0, no warnings.
- `npm run build` -> exit 0, 17/17 static pages, `/` First Load JS unchanged at 141 kB.
- `npx playwright test` -> **34 passed**, 0 failed, 1.4m (2 workers).
Known gap: `next lint` only lints the Next source dirs, so `e2e/` is currently
unlinted. Task 9's move to the ESLint CLI is where that gets fixed.
Commit: (this commit — the task-4 commit on main)

## Task 5 — CI workflow — DONE
Pass: 2  Time: 05:02
What changed: Added `.github/workflows/ci.yml` — one `verify` job that runs the same
four gates a human runs (typecheck, lint, build, e2e) on every push and PR to main,
with the Playwright browser download cached.
Files: `.github/workflows/ci.yml` (new), `playwright.config.ts`.
Workflow shape and why:
- Triggers: push + PR on `main`, plus `workflow_dispatch`. `concurrency` cancels a
  superseded run on the same ref. `permissions: contents: read` — nothing here needs
  write, so nothing gets it.
- Node comes from `node-version-file: .nvmrc` rather than a literal, so `.nvmrc` (22),
  `engines.node` (22.x) and CI cannot drift apart. `cache: npm` + `npm ci`.
- Order is typecheck -> lint -> version probe -> browser cache -> build -> e2e: the
  cheap gates fail first, and the browser download is warmed while the build runs.
- Playwright cache key is `playwright-<os>-<version>`, with the version read at run
  time from `@playwright/test/package.json`. Browser builds are pinned per release, so
  the version is the only thing that can invalidate them.
- Both cache branches exist on purpose: a cache HIT restores the browser binaries but
  not the apt libraries they link against, so `playwright install-deps chromium` still
  runs. A MISS does `install --with-deps chromium`.
- `test:e2e:run` (not `test:e2e`) in CI — the build is its own step, so the suite runs
  tests only and does not build twice.
- Report + traces uploaded on any non-cancelled outcome, 7-day retention,
  `if-no-files-found: ignore` so a green run does not fail on a missing artifact.
- `playwright.config.ts`: added CI-only Chromium launch args
  (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`). GitHub
  runners have no GPU, and if `getContext('webgl2')` returns null there the five
  cinematic specs would silently take the FALLBACK path and fail for the wrong
  reason. Local runs are untouched and still use the real GPU.
Verify:
- YAML parses (js-yaml): 1 job, 12 steps, triggers `push`/`pull_request`/
  `workflow_dispatch`, `node-version-file: .nvmrc`.
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0. `npm run build` -> exit 0,
  17/17 static pages. `npx playwright test` -> **34 passed** (the config edit is
  CI-gated, so the local run is unchanged).
Honest limits — this workflow has NOT executed:
- No git remote is configured (Hard Rule 6 forbids adding one and pushing), so GitHub
  has never run this file. It is verified as syntax + the commands it invokes, all of
  which pass locally. First push will be its first real run.
- The specific unknown is WebGL under SwiftShader on a GPU-less runner: the software
  path is much slower than the M4, and the cinematic specs assert against a 45s
  per-test timeout. If they time out on the first real CI run, the fix is to raise
  `timeout` for that file or gate the five WebGL specs behind a
  `test.skip(!!process.env.CI_NO_GPU)` — not to weaken the assertions.
Commit: (this commit — the task-5 commit on main)

## Task 6 — Purge the false claims — DONE
Pass: 2  Time: 05:41
What changed: Measured what the docs asserted, then rewrote every claim that did not
survive measurement. Docs only — zero source changes.
Files: `docs/DEPLOYMENT.md`, `CLAUDE.md`, `docs/STATUS.md`,
`docs/performance-strategy.md`, `docs/accessibility-strategy.md`,
`docs/3d-model-analysis.md`, `docs/project-structure.md`.
`docs/PROJECT-EXTRACTION.md` untouched, as the queue requires.

**Measured first (this is the whole basis of the task).** Lighthouse **13.4.1** against
`next start` on :3100, Apple M4, headless Chrome, medians of repeated runs:
| Route | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` desktop | 97–98 | 100 | 96 | 100 | 0.2s | 1.1–1.2s | 0ms | 0 |
| `/work` desktop | 100 | 100 | 96 | 100 | — | 0.8s | 0ms | 0 |
| `/contact` desktop | 100 | 100 | 96 | 100 | — | 0.8s | 0ms | 0 |
| `/work/talentgraph-ai` desktop | 100 | 100 | 96 | 100 | — | 0.7s | 0ms | 0 |
| `/` mobile (LH default throttling) | 84 | 100 | 96 | 100 | 0.8s | 4.5s | 0ms | 0 |
Three findings that changed the docs:
1. **Best-practices is 96, not 100, on every route.** Single cause, confirmed from the
   `errors-in-console` audit: the two `/_vercel/*` beacon 404s. Expected to be 100 on
   Vercel — but that is now written as *expected*, not as measured, because nothing is
   deployed.
2. **Mobile `/` is 84 with LCP 4.5s**, not "99 / LCP 1.6s". Lighthouse's
   `lcp-discovery-insight` names the LCP element: the hero photo via `/_next/image`,
   with `priorityHinted: false` (no `fetchpriority=high` on the preload). This also
   falsifies `performance-strategy.md`'s "LCP element is hero **DOM text**" — measurably
   it is the image. Recorded, not fixed: performance work is not in this task's scope.
3. **Discard the cold first run.** The first Lighthouse run of the session reported
   Performance 60 / TBT 1,870ms; two immediate re-runs gave 97 and 98 with TBT 0ms. The
   60 was contention from the concurrent `npx lighthouse` download on the same machine.
   That caveat is now written into DEPLOYMENT.md so the next reader does not panic.
Claims removed or corrected:
- `docs/DEPLOYMENT.md` §3 rewritten end-to-end. "Playwright E2E **17/17**", "In-MacBook
  flow **7/7**" and "Site-URL resolver 5/5" — all three were fiction (the repo had no
  test files, runner or script when they were written). Replaced with the real gate table
  (**34 passed**), a breakdown of what the 34 cover, the exact commands to re-run them,
  a measured-performance section with a reproduce snippet, and a new **§3.3 "Not
  verified"** listing what nobody has checked: nothing deployed, CI never executed, 60fps
  unmeasured, the resolver's Vercel branches code-reviewed only, no real screen-reader pass.
- `CLAUDE.md`: the 17/17 + 7/7 line replaced with the real suite result and a standing
  instruction not to restate a test count without running it. The "Verified Home stays
  100/LCP 0.7s" line replaced with what the tests actually prove. The Lighthouse
  "100/100/100/100 desktop, mobile 99" line replaced with the measured table.
- `CLAUDE.md`: "**60 fps** on GPU — Verified" downgraded to an explicitly unmeasured
  by-eye claim; there is no frame-rate harness in the repo.
- `CLAUDE.md`: corrected a factual error the e2e work surfaced — the fallback docs said
  the gate leads to `ScenePoster`. The live home page falls back to `FlatWorkspace`;
  `ScenePoster` belongs to `CinematicSection`, which has zero call sites, so **no route
  can reach it**. (Carried in from Task 4.)
- `docs/STATUS.md`: measured numbers; the boot track corrected 640vh -> **370vh**
  (`TRACK_VH`, measured at 3330px on a 900px viewport); the "Real vs placeholder" table
  fixed — screenshots are **real** now (no `placeholder: true` survives on any project
  cover), case-study metrics reframed as owner-supplied prose this repo has not verified,
  and architecture diagrams listed as the remaining placeholder.
- `docs/performance-strategy.md`: LCP row annotated with the measured reality; the
  Lighthouse ≥90 row marked met on desktop / **missed on mobile**; §9 prefixed as a plan,
  with what CI actually runs today spelled out.
- `docs/accessibility-strategy.md`: "Verified with automated contrast checks in CI" —
  there is no such check; rewritten to separate what runs (jsx-a11y, Lighthouse a11y 100,
  the e2e keyboard/focus/live-region specs) from what does not (`axe-core` not wired,
  no VoiceOver/NVDA pass on record).
- `docs/3d-model-analysis.md` + `docs/project-structure.md`: the Task-3 carry-over. The
  analysis doc now opens by stating the file it measures **no longer exists**, that the
  measurements still hold for the shipped `-opt` model, and gives the exact recovery
  command — verified: `git show 6ba828d^:public/models/macbook.glb | wc -c` -> 8,335,676.
  `CLAUDE.md`'s inspect command and the folder tree repointed to `macbook-opt.glb`.
Verify:
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0. `npm run build` -> exit 0,
  17/17 static pages. (E2E not re-run: the diff is 7 markdown files, no source.)
- Post-edit grep for `17/17|7/7|5/5|100/100` across `docs/` + `CLAUDE.md` returns only
  the four lines that explicitly quote the old claims in order to retract them.
Commit: (this commit — the task-6 commit on main)

## Task 7 — Delete the dead code — DONE
Pass: 2  Time: 06:14
What changed: Deleted the three unconsumed modules the queue named, the types that only
they used, and every env var no code reads. Then fixed the docs that described them, so
the deletion does not just move the dishonesty into `/docs`.
Files deleted: `src/content/resume.ts` (103 lines), `src/content/github.mock.ts` (98),
`src/lib/github/source.ts` (35) — `src/lib/github/` is now gone entirely.
Files modified: `src/content/index.ts`, `src/types/content.ts`, `.env.example`,
`docs/architecture.md`, `docs/project-structure.md`, `docs/DEPLOYMENT.md`.
Zero-call-site evidence (grep over `src app e2e scripts`, before deleting):
- `resume`: only `src/content/index.ts:4` re-exported it and `src/content/resume.ts`
  itself imported its type. No component, route or test read it. The 33 hits for the word
  "resume" elsewhere are all `profile.social.resumeUrl` / `hari-k-resume.pdf` — the PDF
  CTA, which is untouched (Hard Rule 4).
- `getGitHubSource`: 1 definition, **0 callers**. `mockRepos`/`mockActivity`/
  `mockCurrentWork`: imported only by the source file that nothing called.
Types pruned as orphans created by this deletion (each verified to have no remaining
reference): `ResumeData`, and `TimelineEntry`/`Certification`/`SkillGroup` which existed
only to type it; `Repo`, `ActivityEvent`, `WorkItem` and their section comment.
`JourneyStage` kept (used by `journey.ts`).
Noted, NOT deleted — pre-existing dead code outside this task's scope: `ResearchItem` and
`ResearchKind` in `src/types/content.ts` have zero references (the planned `research.ts`
was never written). Flagging rather than removing; say the word and it goes.
`.env.example` pruned to only what `grep -rn "process.env." src app` actually finds:
`NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_CLARITY_ID`. Dropped `AI_PROVIDER`,
`GITHUB_SOURCE`, `NEXT_PUBLIC_ENABLE_3D` (all three read by nothing), plus the commented
`OPENAI_API_KEY` / `GEMINI_API_KEY` / `AI_MODEL` / `GITHUB_TOKEN` / `GITHUB_USERNAME`
block. The file now states the rule: a var here that no code reads is a promise the repo
does not keep. `VERCEL_*` are documented in place as platform-set, and `ANALYZE` / `CI` as
build-only.
Docs corrected, because deleting code silently would have left the docs lying again:
- `docs/architecture.md` §6 (AI Assistant) now opens with **NOT BUILT** — there is no
  `src/lib/ai/`, no `app/api/assistant/`, no chat UI. Its provider table listed the `mock`
  provider as "**Implemented**"; it never was, and now says so.
- `docs/architecture.md` §7 (GitHub) retitled and marked NOT IN THE REPO, with why the
  mock was deleted (interface + fixtures + zero consumers = theatre) and what rebuilding
  would need first: a token, a designed UI, a caching decision. Design kept as the shape.
- `docs/architecture.md` §"Env-driven config"/"Feature flags" corrected to the vars that
  exist; `NEXT_PUBLIC_ENABLE_3D` never gated anything — `useCanRender3D` is the real gate.
- `docs/project-structure.md`: content tree corrected (also marks `research.ts` and
  `experience.ts` as planned-not-present), `.env.example` description corrected, and the
  "swap points are commented in these three files" line corrected — none of the three
  files exists.
- `docs/DEPLOYMENT.md` §4: the "Résumé data" bullet no longer points at a deleted file; it
  now says rebuild from the owner's real data rather than reviving placeholders.
Verify:
- `npm run typecheck` -> exit 0 (this is the real check for orphaned types under
  `noUnusedLocals`). `npm run lint` -> exit 0. `npm run build` -> exit 0, 17/17 static
  pages, shared First Load JS unchanged at 103 kB.
- `npx playwright test` -> **34 passed** — the deletion is invisible to every route, so
  nothing consumed it, exactly as the greps predicted.
- Net: **-339 / +66** lines across 9 files; 3 source files and 7 type definitions gone.
Commit: (this commit — the task-7 commit on main)

## Task 8 — Repo hygiene — DONE (near no-op; verified rather than changed)
Pass: 2  Time: 06:22
What changed: Almost nothing, because the ignores the queue asked for were already
correct. Only edit: replaced the `# Playwright artifacts (task 4)` comment — an internal
reference that means nothing to a future reader — with what the entries are for.
Files: `.gitignore`.
Every item the queue listed, checked against the current file:
| Asked for | State |
|---|---|
| `.next/` | already ignored (`/.next/`, plus `.next/analyze`) |
| `tsconfig.tsbuildinfo` | already ignored (`*.tsbuildinfo`) |
| `node_modules/` | already ignored (`/node_modules`) |
| `test-results/` | ignored — added in Task 4, when Playwright first produced them |
| `playwright-report/` | ignored — same, alongside `/blob-report/` + `/playwright/.cache/` |
`git rm -r --cached` was a **no-op, as Task 1 predicted**:
`git ls-files | grep -E "^\.next/|tsbuildinfo|^node_modules/|^test-results/|^playwright-report/"`
returns nothing. Nothing stale was ever tracked. The queue's "stale 95 MB `.next/`" and
"414 KB tsbuildinfo" exist on disk (285 MB and 432 KB right now) but only in the working
tree — they were never committed, so there is nothing to remove from the index.
Wider hygiene audit while here (all clean, nothing to fix):
- **151 tracked files.** Largest is `public/models/macbook-opt.glb` at 1.2 MB; then
  `package-lock.json` 256 KB; then real project screenshots at 48–80 KB each. No stray
  binaries, no build output, no secrets.
- `git status --porcelain` is **empty** — no untracked strays. The ignored top-level
  entries are exactly the expected set: `.next/`, `node_modules/`, `tsconfig.tsbuildinfo`,
  `next-env.d.ts` (Next regenerates it), `test-results/`, `hero.png` and the four
  `*-screen/` raw-capture folders.
Honest note: `git count-objects -vH` reports `size-pack: 0 bytes` — the repo has never
been packed, so every object including the deleted 8.3 MB GLB blob sits loose in `.git`.
`git gc` would pack them, but that rewrites nothing and was not asked for; the blob stays
reachable from history either way (see Task 3's caveat). Left alone deliberately.
Verify:
- `git ls-files` cross-check above; `git status` clean.
- `npm run typecheck` -> exit 0, `npm run lint` -> exit 0, `npm run build` -> exit 0
  (17/17). A `.gitignore` comment cannot affect these; run for the record, not for doubt.
Commit: (this commit — the task-8 commit on main)

## Task 9 — Migrate off `next lint` — DONE
Pass: 2  Time: 06:35
What changed: `lint` now runs the ESLint CLI directly. `next lint` is deprecated in
Next 15 (it printed a migration notice on every run) and is removed in Next 16.
Files: `package.json`, `eslint.config.mjs`, `CLAUDE.md` (command table).
- Script: `next lint` -> **`eslint . --max-warnings=0`**. The `--max-warnings=0` is new
  strictness on purpose: `@typescript-eslint/consistent-type-imports` is configured as a
  *warning*, and a gate that tolerates warnings is a gate that accumulates them. It passes
  at zero today, so this is the cheapest moment to make it binding.
- The flat config already existed (`eslint.config.mjs` via `FlatCompat`, extending
  `next/core-web-vitals` + `next/typescript` + `plugin:jsx-a11y/recommended`) and is kept
  as-is — `eslint-config-next` 15.x still ships eslintrc-style configs, so FlatCompat is
  the documented bridge, not a workaround to remove.
- Only real problem the switch surfaced: `next-env.d.ts` failed
  `@typescript-eslint/triple-slash-reference`. `next lint` skipped that file implicitly;
  `eslint .` walks everything. It is generated by every `next build`/`next dev` (and
  gitignored), so editing it is pointless — added to `ignores` with the reason inline,
  along with the per-run Playwright output dirs.
**The migration widened coverage, which was the real win:** `eslint .` now lints **85
files** (app 15, src 60, e2e 6, root 4). `next lint` never looked at `e2e/` or the root
config files — Task 4 recorded that gap as a known issue, and this closes it.
Verify:
- `npm run lint` -> exit 0, no output (clean).
- **Coverage proven, not assumed**: appended `export const bad: any = 1` to
  `e2e/helpers.ts`, re-ran `npm run lint` -> failed with
  `e2e/helpers.ts:116:19 error Unexpected any @typescript-eslint/no-explicit-any`, then
  restored the file and re-ran -> exit 0. e2e code is genuinely under the linter now.
- `npm run typecheck` -> exit 0. `npm run build` -> exit 0, 17/17 static pages.
- CI needed no edit — its step already calls `npm run lint`; it now gets the CLI, and the
  deprecation notice is gone from every run. Grep for `next lint` across `docs/`,
  `CLAUDE.md`, `package.json` and `.github/` returns zero hits.
Commit: (this commit — the task-9 commit on main)

## Task 10 — Loading state — DONE
Pass: 2  Time: 07:05
What changed: Added `app/loading.tsx` plus the CSS it needs, so a slow route transition
shows the site's own "system voice" instead of an empty column — and two e2e tests that
prove it actually renders, because on a fully static site this state is otherwise
invisible and easy to ship broken.
Files: `app/loading.tsx` (new), `e2e/loading.spec.ts` (new), `app/globals.css`,
`docs/DEPLOYMENT.md`, `CLAUDE.md`.
Design decisions:
- Matches `not-found.tsx` and `error.tsx` exactly: `grid min-h-dvh place-items-center`,
  a `label-mono` kicker, mono body copy. All three states occupy the same box, so moving
  between them never jumps the layout.
- Copy is the terminal voice already used in `ScenePoster`/`BootSequence`:
  `Loading` / `Opening workspace_`.
- The bar is **indeterminate** — a 40%-wide accent sweep. There is no real progress
  figure available, so it must not draw something that implies one.
- Motion lives in `.loading-track` in `globals.css`, not in Tailwind arbitrary values,
  so the reduced-motion rule is a plain `@media (prefers-reduced-motion: reduce)` block
  that **freezes** the sweep into a static dimmed rail rather than removing the bar —
  the "still working" signal has to survive.
- A11y: `aria-busy` on the section, `aria-hidden` on the decorative bar, and a
  `role="status"` `sr-only` "Loading page" — the visible copy is styling, the status node
  is what actually gets announced.
Verify:
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0 (`--max-warnings=0`; the first
  draft tripped `consistent-type-imports` with an inline `import()` type — fixed, not
  suppressed). `npm run build` -> exit 0, 17/17 static pages, shared First Load JS
  unchanged at 103 kB.
- `npx playwright test` -> **36 passed** (34 + the 2 new), and re-run a second time to
  confirm: 36 passed again.
Proving a loading state that "never happens" — worth recording, since it is the whole
difficulty of this task:
- A full-document `goto` can never show `loading.tsx`; it just serves prerendered HTML.
  The test has to do a real client-side navigation.
- `next/link` **prefetches** the destination RSC payload the moment the link is in the
  viewport, so the click then resolves from the router cache with no suspense at all.
  Prefetches are identified by the `Next-Router-Prefetch` header and aborted; the real
  navigation request is delayed. Both routes must be installed *before* `goto` or the
  prefetch has already landed.
- First version used a 1500ms delay: passed alone, **flaked in the full suite**. Under
  worker contention Playwright's first poll can land after the payload has arrived, so the
  state is already gone. Fixed by widening to 5000ms and pinning the file to serial mode —
  the window must be wider than a scheduling hiccup, not merely wider than the render.
  Not fixed by loosening the assertion.
- The reduced-motion test reads `getComputedStyle(el, '::after').animationName` and
  requires `'none'` — the freeze is asserted on the pseudo-element that actually animates.
Docs kept in step: the test count in `docs/DEPLOYMENT.md` §3.1 and `CLAUDE.md` moved
34 -> **36** with the new area described. (Task 6's rule: never edit the digit without
running the suite. It was run.)
Commit: (this commit — the task-10 commit on main)

## Task 10 — CORRECTION to the entry above (loading-state tests) — DONE
Pass: 2  Time: 07:41
The two tests committed with Task 10 did not prove what that entry claimed. Replaced.
Files: `e2e/loading.spec.ts` (rewritten). No source change — `app/loading.tsx` and the
CSS are untouched and correct.
What was wrong:
1. **A false pass.** The "…then it hands over to the real page" assertion used
   `getByRole('heading', { level: 1 })`. During a pending transition React keeps the
   ORIGIN page on screen, so that matched `/contact`'s own h1 while the browser had
   never left `/contact`. Instrumented: `url: /contact`, `h1: "Let's build something
   that ships"` at the moment the test declared success.
2. **A race dressed as a pass.** `loading.tsx` paints ~5ms after the click and is
   replaced by the previous page ~300ms later, so `expect(...).toBeVisible()` was
   polling a ~300ms window — which is why it flaked in the full suite.
What the instrumentation actually established (6 identical runs each):
- Delay every RSC request, prefetch included: the click coalesces with the in-flight
  prefetch and Next shows the loading boundary in only **2 of 6** runs. It is
  scheduling-dependent, not deterministic.
- Abort the prefetch instead: the click stops being a client-side navigation at all —
  it becomes a **full document load** (injected probe object wiped, URL changes
  instantly, the delay never applied), which serves prerendered HTML and never shows a
  loading state. So the earlier "abort" variant never exercised the feature either.
- Conclusion: on this site — every route statically generated, every link prefetched —
  `app/loading.tsx` cannot be deterministically driven through the router, and a real
  visitor may rarely see it. The file is still correct and worth having; its practical
  impact is smaller than the original entry implied.
What is now tested (2 tests, deterministic — 3 consecutive clean runs):
- The **motion contract**, which is the part that can actually regress: the loading
  markup is injected into a real page so the real stylesheet applies, then
  `getComputedStyle(track, '::after')` is read. Motion allowed ->
  `animation-name: loading-sweep`, a 2px rail with a partial-width sweep (indeterminate
  by construction). Reduced motion -> `animation-name: none` **and the bar still
  present**, because the bar is the status signal and must not be removed.
- The spec header states plainly what is NOT covered and why, with the measured
  numbers, so nobody re-derives this from scratch.
Verify: `npm run typecheck` -> exit 0. `npm run lint` -> exit 0. `npx playwright test`
-> **40 passed** (36 previous + the 4 added by Task 11 in the next commit; the loading
count is unchanged at 2). The loading spec alone: 3 runs, 2 passed each time.
Commit: (this commit — the task-10 correction commit on main)

## Task 11 — Architecture diagrams (drafts only) — BLOCKED
Pass: 2  Time: 07:58
What changed: Four draft architecture diagrams generated from case-study prose, wired
behind a flag that is **off by default**, with an e2e test that fails if a draft ever
reaches a visitor. Every case study still shows the honest placeholder.
Files: `scripts/diagrams/build.mjs` (new),
`public/images/projects/<slug>/architecture-draft.svg` (4 new, ~10 KB each),
`src/content/architecture.ts` (new), `src/components/sections/ProjectCaseStudy.tsx`,
`e2e/architecture.spec.ts` (new), `docs/DEPLOYMENT.md`, `CLAUDE.md`.
How the content was constrained (this is the part that matters):
- Every box and every line of box text traces to a **quoted sentence** from
  `src/content/projects.ts`. Each column in the build script carries a `source` field
  holding the phrase it came from, so any reader can audit a box against the prose
  without re-reading the file.
- Nothing was invented. No service, datastore, model name or deployment topology appears
  unless the prose named it. Where the prose is silent — process boundaries, what runs
  where, what is synchronous — the diagram is silent too.
- Generator, not four hand-typed SVGs: the *content* is hand-authored, only the
  coordinate arithmetic is automated. Two layout invariants are enforced by throwing
  rather than eyeballed, because a generated diagram will otherwise silently
  reintroduce them: an edge label wider than the column gap (it overlaps the boxes),
  and a node title long enough to run under its right-aligned kind tag. Both fired
  during authoring and both were fixed at the source — the second by moving detail out
  of a title into the body lines.
- Visual language is the site's: the `@theme` tokens, mono type, and a coloured stripe
  per node kind (LLM / GATE / HUMAN / DATA). Each SVG carries `role="img"` + `<title>` +
  `<desc>`, an unmissable `DRAFT · UNVERIFIED` stamp top-right, and a footer stating it
  was derived from prose and not verified.
The four:
1. **Loop** — live DB -> sequential-tool-call agent + Zod read/propose toolset ->
   PROPOSED campaign + human approval -> queue/worker + state machine (idempotent
   receipts, max-rank over an immutable log, retries, dead-letter) -> last-touch
   attribution + confidence-aware model, with a feedback edge back to the proposal.
2. **TalentGraph AI** — résumé -> content-sufficiency gate (insufficient_content) ->
   evidence-grounded extraction + ambiguity guard (C/R/Go) -> embedding skill graph +
   trajectory -> explicit weighted sums, LLM phrasing only, fairness check.
3. **AURA** — raw dataset -> sanitizer (types, missing counts, distributions, PII flags)
   -> privacy firewall -> LangGraph controller + hard 15-action limit -> inspect /
   execute / validate -> ML-ready dataset, with the observe→reason→act loop drawn back.
4. **RetailIQ** — transactions -> RFM quintiles -> hardened server-only path (rate limit,
   Zod, delimited user text, key never in context) -> Groq llama-3.3-70b grounded in live
   segment stats + "what the model sees" -> output screening, 25 vetted templates,
   provenance line.
The flag, and why it is shaped this way:
- `ARCHITECTURE_DIAGRAMS_ENABLED: boolean = false` in `src/content/architecture.ts`;
  `getArchitectureDiagram(slug)` returns `undefined` for every slug while it is off, so
  `ProjectCaseStudy` keeps the existing placeholder and its `Placeholder` badge.
- Typed `: boolean` deliberately, not left to infer `false` — otherwise TypeScript
  narrows the flag to a literal and the enabled branch stops being typechecked.
- When enabled, a diagram with `draft: true` renders with a `Draft · unverified` badge
  **and** a figcaption saying it has not been verified against the running system. The
  drafts cannot be shown silently even by accident.
- **Both branches were actually exercised, not just the default one.** Flipped the flag
  to `true`, rebuilt, served, and screenshotted `/work/talentgraph-ai`: the SVG renders
  inline at full width, the alt text (378 chars) is attached, the draft badge and caption
  appear. Then flipped back to `false`, rebuilt, and confirmed the placeholder returns.
- `e2e/architecture.spec.ts` pins the invariant across all four case studies: **no
  `img[src*="architecture-draft"]` may ever render**, and the placeholder + badge must be
  present. Written to survive the owner enabling *verified* diagrams later — it forbids
  the `-draft` filename, not diagrams in general.
Verify:
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0. `npm run build` -> exit 0,
  17/17 static pages, shared First Load JS unchanged at 103 kB (SVGs are static assets,
  nothing enters the JS bundle).
- `npx playwright test` -> **40 passed** (36 + the 4 new invariant tests).
- Each SVG was rendered in a real browser at 1600x700 and inspected as an image, not
  assumed to be correct from its markup.
Blocked because: 4 draft diagrams generated from projects.ts prose; owner must verify
each against the real system before enabling. Specifically: (a) is each box a real
component, (b) is the left-to-right order the real data flow, (c) is anything
load-bearing missing that the write-up never mentioned? Correct the specs in
`scripts/diagrams/build.mjs`, re-run it, drop `draft: true` in
`src/content/architecture.ts`, then set `ARCHITECTURE_DIAGRAMS_ENABLED = true` and
update `e2e/architecture.spec.ts` if the filenames change. A wrong diagram about a real
system is worse than a placeholder.

## Task 12 — Accessibility and metadata pass — DONE
Pass: 2  Time: 08:52
What changed: Wired a real axe-core scan into the suite, added the a11y checks axe
cannot make, and fixed the two genuine defects the pass surfaced — one a11y, one
metadata. Suite went 40 -> **64 tests**.
Files: `e2e/a11y.spec.ts` (new), `e2e/metadata.spec.ts` (new),
`src/components/sections/ImageLightbox.tsx`, `src/lib/seo/metadata.ts`,
`app/work/[slug]/page.tsx`, `e2e/lightbox.spec.ts`, `e2e/cinematic.spec.ts`,
`package.json` + lock, `docs/accessibility-strategy.md`, `docs/DEPLOYMENT.md`, `CLAUDE.md`.
Install: `@axe-core/playwright` + `axe-core` 4.13.0 (network available; no BLOCKED path
needed). `npm audit` reports 7 pre-existing advisories, all transitive through `sharp` and
`@tailwindcss/postcss` — untouched, out of scope, flagged here so it is on the record.
**axe result: 0 WCAG A/AA violations** across all 7 routes, the 404 page and the open
lightbox dialog. Scoped to `wcag2a/2aa/21a/21aa/22aa` — best-practice rules are excluded
deliberately, because a gate that fails on opinions gets switched off.
Two things had to be understood before the scan could be trusted, and both are false
positives that a less careful pass would have "fixed" by weakening the assertion:
1. `/contact` reported 5 `color-contrast` violations. Cause: `TerminalContact` reveals its
   rows with a staggered opacity transition, so a scan landing ~400ms in reads the last
   rows at partial opacity. They *are* low-contrast — for 360ms, by design, and WCAG does
   not govern in-transition states. Every scan now runs with reduced motion emulated,
   which is both deterministic and a real user configuration. (`/` is therefore scanned as
   `FlatWorkspace`; the 3D path's DOM is `inert` and covered by the cinematic specs.)
2. The open lightbox reported 19 `color-contrast` violations — all on text **behind** the
   modal. True and intended: the backdrop dims the page. That is what a full-screen modal
   is. The lightbox scan is scoped to the `[role="dialog"]` subtree, with the reason
   written next to it; the page behind is covered by the per-route scans.
Root cause found for an earlier symptom: `test.use({ reducedMotion: 'reduce' })` silently
does nothing because in **Playwright 1.62 `reducedMotion` is not a top-level test option**
— it exists only under `contextOptions`, so `test.use` accepts it and drops it. Task 4
recorded the symptom ("did not reach window.matchMedia"); this is the actual cause. Every
reduced-motion test uses `page.emulateMedia`, and the reason is now documented in the spec.
Real defect #1 — accessibility (found in Task 4, fixed here): the lightbox's full-bleed
backdrop `<button>` carried the same `aria-label` as the visible X button, so a screen
reader announced "Close image viewer" twice for one visible control, and a mouse-only
affordance was exposed to AT. The backdrop is now `aria-hidden` with a `data-` hook for
the test — safe precisely because `tabIndex={-1}` already kept it out of the tab order.
The lightbox test now asserts `toHaveCount(1)` for that accessible name, so a
reintroduction fails.
Real defect #2 — metadata: **`/work`, `/contact` and all four case studies were shipping
with no `og:image` at all.** Next only injects the `app/opengraph-image.tsx` file
convention for routes that declare no `openGraph` object of their own, and
`buildMetadata()` declares one for every route while only passing `images` when an
explicit `ogImage` was given — which nothing did. Every shared link except the home page
unfurled as a bare text card. `buildMetadata` now always emits an absolute `og:image`
(defaulting to the generated site card), and each case study passes **its own real cover
screenshot** with the cover's own alt text, guarded by `cover.placeholder` so a
"Placeholder" gradient tile can never become someone's share card. No content invented —
the covers are the real screenshots already on the page.
Checks axe cannot make, now asserted:
- **Alt text quality**, not mere presence: a missing `alt` fails; `alt=""` passes as an
  explicit decorative opt-out; alt that equals the filename, starts with "image/picture/
  photo/graphic of", or is under 3 characters fails. Run across all 7 routes.
- **Heading order**: never skips a level, exactly one `h1` per route, with headings inside
  `[inert]` excluded — they are not in the document's reading order. The `inert` handling
  itself was NOT touched, per the queue.
- **JSON-LD**: parses, every block has `@context: https://schema.org` and a string
  `@type`, and Person/WebSite carry a name and an absolute URL.
- **Metadata, from the SERVER response** (crawlers and unfurlers do not run JS): title
  present and ≤65 chars, description >50 chars, canonical and `og:url` equal to the
  absolute build-time origin **for that exact route** (a canonical silently pointing home
  de-indexes a page), `robots` contains `index` and not `noindex`, `og:image` absolute and
  actually serving 200, `og:image:alt` present, `twitter:card` = summary_large_image,
  every title unique, every description unique, and `/dev/*` still noindex.
Also: `e2e/cinematic.spec.ts` timeout raised to 120s (still serial). Those tests take
12–35s each — GLB parse, canvas mount, damped motion settling — and at the 45s default they
passed alone but intermittently failed inside the now-larger suite from contention with the
axe scans. Slow is not broken; the timeout matches reality rather than hiding it.
Verify:
- `npm run typecheck` -> exit 0. `npm run lint` -> exit 0. `npm run build` -> exit 0,
  17/17 static pages, shared First Load JS unchanged at 103 kB.
- `npx playwright test` -> **64 passed**. Ran the full suite six times while stabilising:
  five clean, one failure on the in-Mac case-study test (never fails in isolation; the
  error context was overwritten before capture). Recorded honestly in `DEPLOYMENT.md`
  §3.3 as a known intermittent, with the mitigation (serial, 120s, CI `retries: 1`).
- CI needs no change: it runs `npm run test:e2e:run`, which picks up the new specs.
Commit: (this commit — the task-12 commit on main)
