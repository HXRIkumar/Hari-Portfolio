# Hari K — Studio / Hari OS status

## Current candidate — 22 October 2026

The current editable source is **`assets/studio/hari-studio-v6.blend`**. See
[STUDIO-V6.md](STUDIO-V6.md) for the new open oak console, purposeful process
board, source/export measurements and current verification. Older sources are
preserved. Normal laptop entry now opens **Start here** with actual project
evidence; Finder has working views, ordering and Quick Look. The studio contact
link opens a matching conversation sheet in place, sharing its composer with
the desktop and standalone contact route. Enter and the intent-time Explore
layout shift are fixed. No game or portrait has been added.

Production build **`rH4vcZ5AmRcGIBCbc2f3q`** generates 23 pages. Strict typecheck,
lint, build, all 24 release tests and built preflight pass. The final browser
suites pass **158/158 Chromium** and **61/61 WebKit**, with no skips or failures.
Native refinement passes **15/15**, hover-entry **4/4**, final scene checks
**7/7**, desktop/320 px checks **14/14**, Enter **3/3**, lazy CSS **6/6** and
settled orbit **2/2**. Lighthouse medians across three runs per preset are
performance **100 desktop / 96 mobile**, all other categories 100. Mobile
median LCP **2.705 s** remains above the < 2 s target. Native M4 DPR 1/2 warm
entry and zero paused/desktop draws are scoped in STUDIO-V6 and
performance-strategy, not universal 60 fps claims. Historical v5 results below
are not new v6 evidence.

Preview: **http://localhost:3001/**; direct desktop: **http://localhost:3001/os**.
No public deployment or push occurred. Production dependency audit reports zero
findings; the documented development-tool audit limitations remain. Publication
still requires the owner-approved origin and release/source/privacy review in
[DEPLOYMENT-READINESS.md](DEPLOYMENT-READINESS.md).

## Historical v5 candidate — earlier 22 October 2026

The current source is **`assets/studio/hari-studio-v5.blend`**. See
[STUDIO-V5.md](STUDIO-V5.md) for the completed architecture, chair, storage,
audio/desk props, four discoveries, exact export sizes and fresh verification.
The room is now an open-front systems studio; the large floor planter is gone.
Arcade stays removed. All earlier Blender sources remain preserved.

The production candidate is **`rXQGU9v8d9arH7J3p19C0`**, with 23 generated pages.
Strict typecheck/lint/build, all 24 release tests and built preflight pass.
Chromium passes 140/140, WebKit 43/43, native refinement 15/15 and hover-entry
4/4 after the bounded manual-camera fix. The controlled slow-frame Home-reset
regression passes without continued draws. Lighthouse medians over three runs
per preset are performance 100 desktop / 96 mobile; mobile LCP remains 2.705 s,
above the < 2 s target. Native M4 DPR 1/2 warm-entry and idle-draw evidence is
scoped in STUDIO-V5 and performance-strategy, not a universal frame-rate claim.

Preview: **http://localhost:3001/**; direct desktop: **http://localhost:3001/os**.
No public deployment or push has occurred. `DEPLOYMENT-READINESS.md` covers the
public-origin decision, privacy/source review and large editable-source storage.
The current production dependency audit reports zero findings; the full audit
still reports 12 high development-tool entries, documented in DEPENDENCY-AUDIT.

## Historical v4 candidate — earlier 22 October 2026

See [STUDIO-V4.md](STUDIO-V4.md). The current source is `hari-studio-v4.blend`:
textured foliage, tactile furniture, open field journal, new bake/shadows and
runtime-matched posters. Accessible desk discoveries lead to real work and the
new Field notes app. Arcade has been removed. The desktop starts empty on the
owner's wallpaper unless a desk discovery explicitly opens an app.

Build `hr09lnRB88kGIHBjqwxnh` passes strict typecheck, lint, build, release gates,
138/138 Chromium, 41/41 WebKit, 15/15 native refinement and 4/4 hover-entry checks.
Local Lighthouse medians across three runs each: desktop 100/100/100/100;
mobile 96/100/100/100 (performance range 96–97). Mobile median LCP is
2.704 s, still above the < 2 s target. Native M4 DPR 1/2 warm-entry timing is
steady in the recorded samples; paused room and desktop draw counts are zero.
See `performance-strategy.md` for exact report paths and measurement limits.
The local production preview is running at `http://localhost:3001/`.

Deployment preparation is in `DEPLOYMENT-READINESS.md`. Production dependencies
have zero audit findings; two upstream development-tool advisories remain (12
reported entries), documented in `DEPENDENCY-AUDIT.md`. The owner still needs to
approve the public origin and release. No public deployment or push occurred.

## Historical v2 snapshot — 26 September 2026

Updated 26 September 2026 for the premium Mac desktop / v2 office refinement.
Desktop features, v2 assets and local production verification are complete.
Build `HF8-QQlgfJ7dQNoeI34G5` (23 pages), typecheck, lint and diff checks pass;
125 Chromium tests, 27 focused WebKit tests and 14 native refinement checks pass.
The current performance score is 100 desktop / 96 mobile, with the remaining
LCP limit below. Earlier studio results remain dated history. The production
preview runs at `http://localhost:3001`; nothing has been publicly deployed.

## Current refinement

See `STUDIO-REFINEMENT.md` for the requested outcomes, exact assets and checked
behavior. The desktop now starts empty with the supplied graphite wallpaper, a
six-app 40 px dock and smaller file icons. Settings persists wallpaper,
appearance, dock size and reduced transparency. Arcade adds a dependency-free
2048 game with keyboard/touch controls, reset and locally stored best score.

The room has a smaller reference-matched composition, name/role/IST identity,
automatic or manual camera controls, a motion pause, steam, MacBook hover framing
and a tighter screen inset. Pointer movement or entry intent wakes 3D; an
untouched page retains the poster. The v2 room and editable scene exist, and the
denoised ground-shadow catcher and runtime-matched v2 posters are integrated.
The final native check confirms the tighter screen fit against actual glass,
not only configured constants.

## Current refinement verification

- Chromium: **125/125**, 2.5 minutes. Focused WebKit: **27/27**, 47.1 seconds.
  No skips/failures; the final repaired keyboard-focus behavior is included.
- Native Chrome: **14/14**, zero page errors. Display/glass coverage is
  98.399% / 97.198%; center error is 0.016 / 0.015 px at 1440 × 1000.
  Report: `assets/studio/qa/refinement-final/20260926T040653392787Z/report.json`.
- Lighthouse: desktop **100/100/96/100**, mobile **96/100/96/100**
  (performance/accessibility/best-practices/SEO). LCP is 0.566 / 2.705 s;
  mobile remains above the strict < 2 s target. Local analytics 404s account
  for the best-practices deduction.
- Real-scene audits on Apple M4 Metal: actual buffers 1440 × 1000 (DPR 1)
  and 2880 × 2000 (DPR 2), three fitted entries each around 2.63–2.65 s.
  Each run has 473 rAF intervals, mean 16.666 ms/max 16.8 ms, none above 25 ms.
  Active office draws as intended; paused room and desktop each show zero
  draws over about 1.5 s. Both runs have zero page errors.

Reports: `assets/studio/qa/performance/20260926T040747Z/performance.json`
(DPR 1 + Lighthouse) and `20260926T040854Z/performance.json` (DPR 2).
Uninteracted pages request no GLBs. These are local warm callback-cadence and
single-run lab measurements, not GPU presentation timing, universal 60 fps,
manual screen-reader certification, field CWV or public deployment evidence.
See `performance-strategy.md` for the exact method and mobile LCP breakdown.

## Current direction

The main portfolio is a photo-free personal 3D office leading into Hari's MacBook
and a real, macOS-inspired desktop. It covers Hari as a builder, with projects,
experience, skills and contact, rather than only presenting freelance services.

This supersedes both earlier public-homepage designs: the original scroll-only
MacBook cinematic and the later portrait-led client homepage with an optional
`/workspace` link.

## Routes and visitor flow

| Route | Current role |
|---|---|
| `/` | Studio entrance: poster, room, Enter action, camera/lid transition, desktop |
| `/workspace` | Same studio experience; noindex |
| `/os` | Immediate expanded DOM desktop; no scene; noindex |
| `/work` | Canonical project index |
| `/work/[slug]` | Canonical case studies with project evidence and limits |
| `/contact` | Ordinary contact route |
| `/demo/contentops` | Existing ContentOps workflow demonstration |
| `/dev/*` | Retained scene inspection/calibration harnesses; noindex |

The document header/footer are hidden only for the three studio routes. The skip
link and focusable main remain in the root layout. Ordinary work/contact links
allow visitors to bypass the studio.

On capable desktops, the first studio pointer movement or hovering/focusing an
entry target warms the room; activation requests it too. An uninteracted page
retains the poster without an automatic scene-start timer. Entry moves the camera
toward the MacBook while its lid opens and screen powers on. A terminal-style
status appears during travel. The real DOM desktop then occupies the projected
screen rectangle, with an option to expand it. Back to room reverses travel.
The old scroll track does not drive these routes.

Phone, reduced-motion, Save-Data, low-resource and unsupported-WebGL decisions
avoid loading the scene and open the same desktop directly after entry. A canvas
error or long entry timeout also takes the direct path.
The direct `/os` route skips both the poster and the WebGL capability probe.

## Implemented source

- `src/components/studio/StudioExperience.tsx`: entry lifecycle, poster, capability
  gate, boot status, screen overlay, expansion and return.
- `OfficeScene.tsx`: the remodeled room, lighting and demand-rendered camera/lid
  transition; screen-corner projection for the DOM overlay.
- `MacDesktop.tsx`: menubar, working menus, dock, window instances, minimize/
  restore/close/maximize, bounded drag and keyboard movement, Spotlight, clock,
  validated/persisted desktop preferences, appearance and brightness.
- `DesktopApps.tsx`: About Hari, Projects, per-project detail, Experience, public
  profile/Résumé request, Contact, Terminal and This Mac.
- `desktop-model.ts`: typed app/window IDs and reducer-based stacking/lifecycle.
- `SettingsApp.tsx` / `desktop-preferences.ts`: dynamic preferences app and
  versioned, storage-failure-safe schema.
- `ArcadeApp.tsx` / `arcade-model.ts`: dynamic 2048 game and pure merge/move rules.
- `AppIcon.tsx`: workspace app icon set.
- `RouteChrome.tsx`: route-aware document chrome; public header/footer remain on
  canonical reading routes.

Anime.js WAAPI provides brief desktop window entrances. R3F owns camera motion;
global providers do not start Lenis or GSAP. The desktop is real DOM, not a texture
or a site iframe.

## Assets and visual identity

The current editable Blender source is `assets/studio/hari-studio-v2.blend` and
the room is `public/models/studio/hari-office-v2.glb`; the v1 files remain
preserved. The animated MacBook stays in `public/models/macbook-opt.glb`.
Versioned `office-v2.webp` / `office-small-v2.webp` posters are captured from the
final runtime scene after the denoised shadow pass; the retained v1 posters do
not represent the new scene's final composition. The supplied 736 × 478 wallpaper
is copied unchanged to `public/wallpapers/graphite.jpg`.

The room adapts source furniture topology with new PBR finishes and composition:
ash tabletop, chalk frame, petrol chair turned outward, moved plant, notebooks,
mist felt desk mat and a curved lamp. The reference's retro computer is replaced
by the MacBook. The remodeled daylight is baked onto a duplicate furniture mesh;
its embedded atlas is compressed to WebP for the public GLB. Original furniture
stays editable in the `.blend`, and imported reference assets are kept outside
`public/`. Source provenance is retained in `STUDIO-SOURCES.md` and
`docs/licenses/`; the public app label is This Mac.

The portfolio no longer renders Hari's portrait. The original image file remains
preserved. Identity is carried through the wordmark, personal copy and real
project screenshots.

## Content and existing constraints

The typed `profile.ts` and `projects.ts` remain the public-safe source of truth.
Existing project evidence, links, status labels and limitations are preserved.
Employer/client details stay anonymized unless the exact public wording is
approved. A live link is evidence of availability when checked, not proof of
scale, security, paying clients or guaranteed uptime.

The Résumé app presents the typed public profile and an email request for a
current résumé; it does not promote the existing placeholder PDF as an approved
final document. Draft architecture diagrams remain subject to the existing
verification/feature-flag policy.

The terminal is a bounded portfolio navigator, with no server command execution.
No AI assistant, RAG endpoint or live GitHub activity feed has been implemented.

## Pre-refinement verification — earlier 26 September 2026 build

The following results apply to build `s1bbd_o8HOhDDa_AptQvc`, before the camera,
v2 assets, Settings/Arcade and wallpaper refinement. The current results above
supersede them for the latest source without erasing this history.

The final production build has passed 109/109 Chromium end-to-end tests in
1.1 minutes and 18/18 focused WebKit desktop tests in 26.4 seconds, with no
skips or failures. The suite includes the intent-loading boundary
and direct-desktop bypass resource checks. Fresh mobile captures at 390 × 844
and 320 × 568 show no intro overflow or overlapping controls. These results
replace historical test totals for this revision, not every future change.

The Next.js dependency line has been updated to 15.5.26 during this rebuild;
the final production build generated 23 pages, with 147 kB first-load JS for the
home route. Strict typecheck, lint, diff checks and the development smoke test
passed. `npm audit --omit=dev` reports zero known production dependency
vulnerabilities at the time checked; it is not a full security audit.
An initial build attempt conflicted
with a concurrently running development process sharing `.next`. The development
process was stopped so the final build/start checks can run sequentially; that
interrupted attempt is not a successful build result.

The isolated intent-gated production audit is recorded at
`assets/studio/qa/performance/20260925T202547Z/performance.json`. One Lighthouse
run per preset reports desktop **100/100/96/100** and mobile **95/100/96/100**
(performance/accessibility/best-practices/SEO). Desktop LCP is 0.613 s; mobile
simulated LCP is 2.863 s and still exceeds the < 2 s project target.
Local analytics script 404s account for the
best-practices deduction. Three warm camera transitions on the measured Apple M4
Metal renderer have 473 rAF intervals, mean 16.666 ms, maximum 16.8 ms, and no
intervals above 25 ms; this measures local callback cadence, not a universal
60 fps or GPU-presentation guarantee. See `performance-strategy.md` for full
scope, initial baseline and resource evidence.

There is no new production deployment claim. Run locally with
`PORT=3001 npm run dev` after confirming that port is available. Production
verification uses the build and start commands documented in `DEPLOYMENT.md`.

## Retained history

The legacy `HomeExperience`, scroll cinematic and older landing components remain
in source for continuity and isolated development inspection; public routes now
use StudioExperience. Their portrait blocks have been removed. Historical
deployment measurements and implementation discussions remain in their existing
documents but describe their dated versions.

See `architecture.md`, `component-tree.md`, `design-system.md`,
`animation-plan.md` and `performance-strategy.md` for current implementation
boundaries and targets.
