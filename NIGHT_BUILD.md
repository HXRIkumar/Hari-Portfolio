# NIGHT_BUILD.md — hari-portfolio

Unattended overnight run. Nobody is awake. Work the queue in order.

## MISSION

This site's job is to get its owner hired, and right now its documentation
claims tests that do not exist. Tonight: make every claim true, add the safety
net the 3D scene lacks, and put it under CI. The cinematic is already good —
protect it.

## HARD RULES

1. **Do not touch the hand-calibrated 3D constants.** `CLOSE_ANGLE` (106°),
   `BOOT_HTML_SCALE`, `LID_MESH_NAMES`, and the progress mapping in
   `three/cinematic/progress.ts` were tuned by eye with zero test coverage.
   "Cleaning up" any of them silently breaks the scene and typecheck will pass.
   No refactor of `src/components/three/` beyond adding error boundaries.
2. **Do not rename or move anything in `public/models/`.** `useGLTF` throws with
   no boundary; a path change breaks the entire home page.
3. **Never run `npm run build` while a dev server is live on the same `.next`.**
   Kill dev first. If you need a dev server use `PORT=3100` — port 3000 belongs
   to another project.
4. **Do not write the résumé PDF.** It is a 719-byte placeholder and only the
   owner can supply the real one. Do not generate a substitute, do not remove
   the CTAs.
5. **Do not remove the phone number or email.** That is the owner's call.
6. **Do not push to any remote.** No remote is configured and choosing one is a
   human decision. Commit locally only.
7. **Do not invent content.** No fake testimonials, metrics, company names or
   project outcomes. Every factual claim on this site must already exist in
   `src/content/`.

## VERIFY COMMAND

```
npm run typecheck && npm run lint && npm run build
```
All three must pass. After tasks that add tests, also `npx playwright test`.

## QUEUE

### 1. Establish the baseline
Run typecheck, lint and build. Record the exact output in the ledger. If any
fail on the untouched tree, fix only what is broken and commit that alone. This
is the first time these have been run — everything downstream depends on
knowing the true starting state.

### 2. Error boundaries
There is no `app/error.tsx` and no `app/global-error.tsx`. `SceneRoot.tsx:22`
uses `<Suspense fallback={null}>`, which catches pending, not throw — if the GLB
404s or fails to parse, the whole home page becomes Next's default error page.
This is the highest-probability runtime failure on the site.
- Add `app/error.tsx` and `app/global-error.tsx`, styled to match the site.
- Add a React error boundary around the 3D scene that degrades to the existing
  `ScenePoster` instead of taking down the page. `useCanRender3D.ts` already
  proves the poster path works — reuse it.
Files: `app/`, `src/components/three/CinematicSection.tsx`, `SceneRoot.tsx`.

### 3. Delete the unused 8.3 MB model
`public/models/macbook.glb` (8,335,676 bytes) has zero references — only
`macbook-opt.glb` is used, per `macbookConfig.ts:12`. It currently deploys and
is publicly fetchable. Grep to confirm zero references, then delete. Record the
grep result in the ledger.

### 4. Playwright smoke suite
`npm i -D @playwright/test && npx playwright install chromium`. **This needs
network and may fail — if it does, mark BLOCKED and move on, do not retry more
than twice.** Then write `e2e/`:
- every route returns 200 with no console errors
- the lightbox keyboard contract: Esc closes, arrows navigate, focus returns
- the poster fallback renders under emulated reduced-motion and no-WebGL
- the boot cinematic reaches its end state at a fixed scroll position
- `/research`, `/experience`, `/resume` redirect correctly
Add a `test:e2e` script to `package.json`.

### 5. CI workflow
`.github/workflows/ci.yml`: Node 22, `npm ci`, typecheck, lint, build, and the
Playwright suite with browser caching. This is what converts the site's claims
into evidence.

### 6. Purge the false claims
`docs/DEPLOYMENT.md` §3 asserts "Playwright E2E: 17/17" and "In-MacBook flow:
7/7" for tests that did not exist. After task 4 those numbers become real —
replace them with whatever the suite actually reports, and add the command a
reader can run to check. Audit `CLAUDE.md` and every file in `docs/` for other
unverifiable claims (the Lighthouse 100s especially) and either verify them or
mark them as targets rather than results. `docs/PROJECT-EXTRACTION.md` is the
one honest doc — do not touch it.

### 7. Delete the dead code
`src/content/resume.ts` (exported, imported by nothing), `src/lib/github/` and
`src/content/github.mock.ts` (`getGitHubSource()` has zero call sites). Architecture
theatre with no consumer reads worse than omission. Delete all three, then prune
`.env.example` to only the variables the code actually reads — drop
`AI_PROVIDER`, `GITHUB_SOURCE`, `NEXT_PUBLIC_ENABLE_3D`.

### 8. Repo hygiene
Add `.next/`, `tsconfig.tsbuildinfo`, `node_modules/`, `test-results/`,
`playwright-report/` to `.gitignore`. `git rm -r --cached` the stale 95 MB
`.next/` and the 414 KB tsbuildinfo if they are tracked.

### 9. Migrate off `next lint`
Deprecated in Next 15, removed in 16. Move to the ESLint CLI with a flat config
that passes on the current code. Update the `lint` script and the CI step.

### 10. Loading state
Add `app/loading.tsx` matching the site's visual language, so route transitions
do not flash empty.

### 11. Architecture diagrams — DRAFTS ONLY
All four case studies show a placeholder badge where a diagram belongs
(`ProjectCaseStudy.tsx:60-67`). Generate hand-authored SVG diagrams from the
prose already in `src/content/projects.ts` — do not invent architecture that is
not described there. Write them to `public/images/projects/` with a `-draft`
suffix, wire them behind a flag that is **off by default**, and mark the task
BLOCKED in the ledger with: "4 draft diagrams generated from projects.ts prose;
owner must verify each against the real system before enabling." A wrong diagram
about a real system is worse than a placeholder.

### 12. Accessibility and metadata pass
Run an axe scan in the Playwright suite and fix real violations. Verify every
image has meaningful alt text, heading order is sane, and the JSON-LD validates.
Do not change the `inert` handling on the hidden 3D workspace — it is correct.

### 13. Performance budget in CI
Add a Lighthouse CI step with an explicit budget that fails the build on
regression. Set the thresholds from the *measured* current scores, not
aspirational ones. If Lighthouse CI cannot install without network, mark BLOCKED.

### 14. Vercel config
Add `vercel.json` with security headers (CSP, X-Frame-Options,
Referrer-Policy), and document the deploy in `docs/DEPLOYMENT.md`:
`NEXT_PUBLIC_SITE_URL`, the Node version, and the build command. **Do not
attempt to deploy** — no account or token is configured.

### 15. Onwards
Keep extending the e2e suite and tightening types. Never touch the 3D constants.
Never invent content. Prefer stopping over inventing work.

## LEDGER FORMAT

Append to `NIGHT_PROGRESS.md`:

```
## Task N — <title> — DONE | BLOCKED
Pass: <n>  Time: <HH:MM>
What changed: <one or two sentences>
Files: <paths>
Verify: <typecheck/lint/build result, and test counts if applicable>
Commit: <sha>
Blocked because: <exact question for the human, only if BLOCKED>
```

## KNOWN BLOCKED — do not attempt

- The real résumé PDF — owner asset.
- Git remote URL and public/private choice — owner decision.
- Whether the phone number stays in public HTML — owner decision.
- `resume.ts` real content — owner data (task 7 deletes the dead file; if the
  owner wants a résumé page later it gets rebuilt from real data).
- A live GitHub repos panel — needs a token and a UI that was never designed.
- Vercel deploy — needs an account and domain.
