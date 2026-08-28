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
