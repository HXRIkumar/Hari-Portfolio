# Performance Strategy

**22 October 2026 update:** v6 uses a 4,031,424-byte quantized room with one
primitive, a 91,424-byte ground shadow and versioned runtime posters (53,908 /
16,358 bytes). See `STUDIO-V6.md`. Dated v1–v5 audits below remain historical;
do not carry their measurements forward as v6 results.

The landing dynamically splits `MacDesktop` and its app/project content.
Explicit entry intent warms it; `/os` keeps SSR enabled. Boot text receives a
server-computed count instead of importing the full project catalog. Network
regressions cover initial deferral, slow/rejected chunks and usable escape links.

V5 also moves desktop-only rules into `desktop.css`, imported by the deferred
desktop. The initial production HTML contains the room stylesheet but not the
desktop stylesheet. Actual network behavior and loading remain browser checks.

Current implementation and targets for the systems studio. Dated audits below
identify their exact build and are not interchangeable. No cross-device or
all-targets-met guarantee is claimed.

## Targets, not current measurements

| Metric | Target |
|---|---|
| LCP | < 2.0 s |
| INP | < 200 ms |
| CLS | < 0.05 |
| Lighthouse categories | ≥ 90 |
| Room/camera interaction | Stable, smooth frame delivery on supported desktops |
| Poster | ≤ 120 KB per selected source where image quality allows |
| Optimized MacBook | ≤ 1.8 MB |
| Non-3D paths | No scene chunk or GLB requests |

The older 130 KB first-load-JS and 350 KB initial-transfer budgets remain useful
review thresholds, not verified values for this richer desktop. Record actual
bundle sizes and resource requests before choosing optimizations. A good
Lighthouse score does not establish camera smoothness, fitted-screen accuracy or
usable window interactions.

## Loading boundaries

- `StudioExperience` renders a responsive poster and real text before its scene.
  The initial view never waits for GLB parsing or GPU initialization.
- `OfficeScene` is a client-only dynamic import. It mounts only after
  `useCanRender3D` allows the device and intent: first pointer movement in the
  studio, hovering/focusing an entry target or activating entry. No timer initializes WebGL on an
  uninteracted page.
- The scene fetches `/models/studio/hari-office-v6.glb`, the separate baked
  `ground-shadow-v6.webp`, and the existing `/models/macbook-opt.glb`. The source furniture/decor exports and Blender
  source are not runtime dependencies of OfficeScene.
- `/os` uses the same DOM desktop directly, does not mount OfficeScene, and
  avoids both the poster request and WebGL capability probe.
- Canonical work/contact/demo routes remain independent of the WebGL subtree.
- The root provider does not start Lenis or GSAP.

Intent gating separates cold page paint from scene initialization. Confirm the
uninteracted page's canvas/model requests in the browser audit; also measure
actual scene entry, because a good no-interaction Lighthouse result does not
establish interaction smoothness or remove the cost of loading WebGL after entry.

## Device gate

The current `useCanRender3D` runs inexpensive device gates on mount, but the
studio defers its WebGL2 probe until pointer/entry/camera intent. An eligible,
unprobed page stays pending and does not import the scene. A successful temporary
context is released where supported and the result is cached for this mounted
hook. Unsupported entry goes directly to the DOM desktop without the network
timeout. `/os` never probes. Legacy cinematic callers retain the hook's default
eager decision. The following conditions select a poster/direct desktop path:

| Condition | Check |
|---|---|
| Reduced motion | `prefers-reduced-motion: reduce` |
| Phone | Coarse pointer and viewport narrower than 768 px |
| Few CPU cores | Reported hardware concurrency < 4 |
| Low memory | Reported device memory < 4 GB |
| Save-Data | Navigator connection saveData is true |
| Unsupported graphics | WebGL2 context creation fails |

Unknown optional device properties are not treated as a positive capability
claim; browser testing still determines the practical quality envelope. Current
code does not use connection speed or a server Save-Data header. The fallback
retains the intro poster and opens the real desktop with the entry button.
Canvas failure opens the direct desktop, and a long entering timeout prevents
the loading sequence from indefinitely blocking content.

## Render discipline

| Lever | Current setting |
|---|---|
| Render loop | R3F demand loop; invalidate for transition/pointer/resize work |
| DPR | Capped at 2; record the actual drawing buffer in the audit |
| Camera motion | Ref progress and reused vector/quaternion scratch values |
| React state | Discrete phase/window events and isolated clock ticks; no per-frame updates |
| Environment | Lightformers, 128 resolution, rendered for one frame |
| Shadows | Baked room lighting and separate denoised ground-shadow image; no ContactShadows or real-time directional shadow map |
| Floor | Unlit 18 × 18 shadow plane over the matching infinite background |
| Tone mapping | ACES filmic, exposure 0.9 |
| Post-processing | No bloom/SSAO stack |
| Desktop window entrance | Anime.js WAAPI, cancelled on unmount, reduced-motion aware |

After intent wakes the scene, automatic orbit and coffee steam intentionally
invalidate active office frames. Pause stops that ambient work; manual input,
hover and entry can still request frames. Measure active-office activity
separately from settled paused-room and desktop idle. The old zero-idle-room
measurements below predate this ambient animation and do not describe its cost.

There is currently no PerformanceMonitor-based adaptive-quality system in
OfficeScene. The existence of legacy scene quality code does not provide that
feature to the new room. Profile the actual new scene before adding more lights,
shadows, effects or room detail.

## Blender and model delivery

Editable source: `assets/studio/hari-studio-v6.blend`. Runtime room:
`public/models/studio/hari-office-v6.glb` (4,031,424 bytes; 70,960 triangles;
one primitive). Previous versions remain preserved. Physical oak/wool/felt,
plaster and rug materials and the textured foliage are baked onto a duplicate mesh using a 4096
pixel atlas at 768 GPU samples. The separate 1536 px ground shadow uses 512
samples and denoising. The web room uses the baked atlas; the MacBook stays a
separate, dynamically lit, optimized animated asset. Source furniture, source
plant textures and physical materials remain editable and packed in the `.blend`.
See `STUDIO-V6.md` for the reproduction commands and export pixel-match check.
Unused inherited vertex-color attributes are removed only from the baked export,
not its editable sources. The 1600/800 px runtime posters are 53,908/16,358 bytes.

Historical pipeline progression (not the current asset sizes):

`scripts/studio/prepare-assets.mjs` prepares reference sources under
`assets/studio/reference/` and retains the notice in `docs/licenses/`. Blender
finishing/restyling scripts prepare the room. The first pass used `bake-office.py`
and `finish-bake.py`; v2 uses `refine-bake.py` and `finish-refinement.py` to preserve
v1, improve plant spacing and export `assets/studio/office-source-v2.glb`.
`optimize-office.mjs` takes explicit v2 input/output paths and compresses the
embedded lighting PNG to WebP quality 92 without modifying mesh geometry.
The separate 1536 px, 256-sample denoised area-light shadow catcher is restored
and saved by `finish-shadow.py`; `prepare-shadow.mjs` feathers alpha across its
outer 18%, applies 0.72 opacity and writes the 134,398-byte WebP. This replaces
runtime ContactShadows. `capture-poster.py` captures the final runtime canvas;
`prepare-poster.mjs` writes versioned 1600 and 800 px sources at quality 92/90.
The resulting v2 posters are 22,632 and 8,088 bytes respectively.

The earlier MacBook compression decisions remain documented in
`3d-model-analysis.md`. Do not claim the new room has the same triangle count,
compression extensions, transfer size or GPU cost as that laptop. Inspect the
export separately and preserve material quality and the hinge separation when
optimizing.

## DOM, images and fonts

The desktop is a large interactive client subtree, not a Server Component-only
home. Shared typed content feeds both windows and canonical pages. Avoid loading
all large gallery images eagerly or retaining duplicate project windows.

Desktop project previews use native lazy, async-decoding images from optimized
local proof assets; canonical cards/case studies retain their existing image
handling. The poster uses explicit dimensions, `srcSet`, `sizes` and high
fetch priority. Fonts are self-hosted through `next/font`. Only Geist Sans is
globally preloaded; the four Satoshi weights and Geist Mono retain their font
faces but disable preload so unused fonts do not compete with the initial
poster. Actual font requests still depend on rendered text and font use.
The studio's utility labels use native UI monospace, and its screen-reader
heading uses system UI. The refined identity removes the earlier oversized
headline. Boot/Terminal can load Geist Mono later. Settings and Field notes have
separate dynamic imports, so their interactive code waits until each app opens.

Window entrance animation operates on an inner frame while the drag transform
belongs to its parent. The isolated IST identity clock updates once per second,
not every frame; the desktop clock is separate. Search/filter work is local over
the small typed project/app list. Preferences use small, validated/guarded
localStorage records, not network calls. Arcade and its score state are removed.

## Caching and release checks

`next.config.ts` gives model and poster paths a one-year immutable cache policy.
These names are currently stable rather than content-hashed: changing bytes under
the same public URL needs a cache/version strategy before production release.
Do not infer updated deployed assets merely from a successful local export.

Required evidence for the final version:

1. Typecheck, lint, production build and appropriate browser tests.
2. Actual desktop and mobile entry/direct-desktop requests; confirm excluded
   devices fetch no Three.js scene or GLBs.
3. Cold-load poster LCP, layout shift, interaction responsiveness and bundle report.
4. Camera and window behavior in a real browser, including repeated transitions,
   resizing, reduced motion, asset failure and context loss.
5. Source/export sizes and an identified graphics test environment.

The local CI configuration includes code/browser checks, release gates and the
production dependency audit; this pass has not triggered remote CI. Lighthouse
or frame-time collection must be explicitly run and recorded. Vercel telemetry
components now mount only in platform Production, not local/Preview builds. This document
does not assert new public deployment, production uptime or field CWV results.

`scripts/studio/performance-check.py --help` describes the local browser audit.
It first records an uninteracted page, then hovers the entry button to warm the
scene. It separately samples active office and settled paused-room draw activity,
then resumes motion before recording warmed entry-phase requestAnimationFrame
intervals, renderer identity, model response bytes/hashes and settled desktop draws,
then runs installed Lighthouse desktop/mobile. It samples browser callback
cadence, not GPU execution or presentation timestamps. Run it against a fresh
production server with other tests/render jobs idle and keep its report scope.
`--device-scale-factor 2` requests DPR 2 for this Playwright scene sample; the
recorded drawing buffer exposes R3F's effective cap. Lighthouse keeps its own
preset emulation. Versioned audit results follow.

## Current v6 production audit — 22 October 2026

Build **`rH4vcZ5AmRcGIBCbc2f3q`**, Next.js 15.5.28, Node 22.23.1, served by
`next start` on localhost:3001. The exact candidate passed 158/158 Chromium,
61/61 WebKit, 15/15 native refinement and 4/4 hover-entry checks. The two visible
preview tabs were refreshed and left on their untouched posters; all test
browsers were finished and Blender reported no active render or bake during
the sequential performance runs.

- DPR 1 and initial Lighthouse pair:
  `assets/studio/qa/v6-release-performance/20261022T072156Z/performance.json`.
- DPR 2:
  `assets/studio/qa/v6-release-performance/20261022T072247Z/performance.json`.

Lighthouse **13.5.0**, simulated desktop/mobile presets, **medians of three
sequential runs per preset**:

| Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 100 | 100 | 0.245 s | 0.565 s | 0 ms | 0.000007 |
| Mobile | 96 | 100 | 100 | 100 | 0.905 s | 2.705 s | 5 ms | 0.004199 |

All three runs per preset have the scores shown above. Desktop LCP spans
0.564–0.565 s; mobile 2.7045–2.7048 s, with TBT of 5, 4 and 5 ms. Reports are
`lighthouse-{desktop,mobile}.report.json` and
`lighthouse-{desktop,mobile}-repeat-{2,3}.report.json` in the DPR 1 directory,
with matching HTML reports. No run has a runtime error or warning, and none
requests a GLB on initial load.

Mobile LCP remains above the **< 2 s target**. These local lab results do not
establish field CWV or a speed improvement over v5. Root font preload and critical
CSS/JS remain measurable optimization opportunities; poster dimensions must
continue to match actual rendered size rather than be understated for a score.

Actual native scene sampling uses installed Chrome **155.0.8059.85**, ANGLE Metal
/ Apple M4, 1440 × 1000 CSS viewport, no CPU/network throttling, three warm
room-to-fitted-desktop entries per DPR:

| Measurement | DPR 1 | DPR 2 |
|---|---|---|
| Actual drawing buffer | 1440 × 1000 | 2880 × 2000 |
| Entry phase durations | 2632.0–2650.3 ms | 2631.5–2654.1 ms |
| Transition rAF intervals | 473 | 472 |
| Mean / maximum interval | 16.666 / 16.8 ms | 16.666 / 16.8 ms |
| Intervals above 25 / 50 ms | 0 / 0 | 0 / 0 |
| Active office draws, about 1.5 s | 4500 | 4500 |
| Paused-room / desktop draws, about 1.5 s each | 0 / 0 | 0 / 0 |
| Uncaught page errors | 0 | 0 |

All six entries end fitted, ready and within the viewport. Both native samples
record zero canvases/model requests before intent. Actual HTTP body hashes match
the **4,031,424-byte v6 room** and **1,237,004-byte MacBook**, totaling
**5,268,428 decoded model bytes** after intent. The one-primitive budget describes
the room, not the animated laptop or the whole scene's draw-call count.

The separate CSS-boundary check passes 6/6: a **54,507 decoded-byte** desktop
stylesheet remains absent from the initial landing path, and is fetched on
entry. Initial landing CSS is 55,867 + 19,978 decoded bytes. These are decoded
sizes, not compressed savings. See `assets/studio/qa/v6-release-css.json`.

Draw counters establish that the paused room and settled desktop stop rendering.
rAF cadence is not GPU execution or compositor presentation timing. These warm
samples support this path on this Mac, not universal 60 fps, cold-network,
thermal, battery or every-refresh-rate guarantees. The controlled 500 ms-frame
Home-reset regression also settles to zero draws; see
`assets/studio/qa/v6-release-orbit.json`.

## Historical v5 production audit — 22 October 2026

Build **`rXQGU9v8d9arH7J3p19C0`**, Next.js 15.5.28, Node 22.23.1, served by
`next start` on localhost:3001. The exact build passed 140/140 Chromium,
43/43 WebKit, 15/15 native refinement and 4/4 hover-entry checks. All suites had
finished, the two visible preview tabs were paused and no Blender render was
active during these sequential performance audits.

- DPR 1 and initial Lighthouse pair: `assets/studio/qa/v5-final-performance/20261022T051642Z/performance.json`.
- DPR 2: `assets/studio/qa/v5-final-performance/20261022T051804Z/performance.json`.
- The first directory also contains `lighthouse-{desktop,mobile}.report.json`
  and `lighthouse-{desktop,mobile}-repeat-{2,3}.report.json` plus HTML reports.

Lighthouse 13.5.0, installed Chrome 155.0.8059.85, preset simulated throttling.
**Medians of three runs per preset**, not the best run:

| Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 100 | 100 | 0.245 s | 0.565 s | 0 ms | 0.000007 |
| Mobile | 96 | 100 | 100 | 100 | 0.905 s | 2.705 s | 5 ms | 0.005751 |

Every run has the scores above. Desktop LCP spans 0.564–0.568 s, mobile
2.705–2.706 s; mobile TBT is 5, 5 and 6 ms. No Lighthouse run reports a runtime
error or warning. Initial-load audits request no GLBs. The separately verified
CSS split keeps a 42,987-byte decoded desktop stylesheet off the initial landing
request path and fetches it on desktop entry. This is not a compressed saving
claim and has **not** established an LCP improvement over v4.

Mobile LCP still exceeds the stricter **< 2 s target**. Scores are local simulated
lab results, not field CWV. Remaining opportunities include auditing the root
font preload and critical-route CSS/JS; changes must be measured rather than
inferred from a score. Do not shrink the poster `sizes` declaration below its
actual mobile rendered width just to manipulate the audit.

Actual scene sampling: ANGLE Metal / Apple M4, 1440 × 1000 CSS viewport,
no CPU/network throttling, three warm room-to-fitted-desktop entries per DPR:

| Measurement | DPR 1 | DPR 2 |
|---|---|---|
| Actual drawing buffer | 1440 × 1000 | 2880 × 2000 |
| Entry phase durations | 2644.9–2650.3 ms | 2645.9–2647.7 ms |
| Transition rAF intervals | 474 | 474 |
| Mean / maximum interval | 16.666 / 16.8 ms | 16.666 / 16.8 ms |
| Intervals above 25 / 50 ms | 0 / 0 | 0 / 0 |
| Active office draws, about 1.5 s | 4500 | 4500 |
| Paused-room / desktop draws, about 1.5 s each | 0 / 0 | 0 / 0 |
| Uncaught page errors | 0 | 0 |

All six entries end fitted, ready and within the viewport. Both native samples
record zero canvases/model requests before intent. Actual HTTP body hashes match
the 3,939,812-byte room and 1,237,004-byte MacBook, totaling 5,176,816 decoded
model bytes after intent. The one-primitive budget describes the **room**, not
the separate animated laptop or the entire scene's draw-call count.

Draw counters establish that the paused room and settled desktop stop rendering.
rAF cadence is not GPU execution or compositor presentation timing. These samples
support this warm path on this Mac, not universal 60 fps, cold network, thermal,
battery or all-refresh-rate claims. The slow-frame Home-reset regression and
its deterministic before/after evidence are separately documented in STUDIO-V5.

## Historical v4 production audit — 22 October 2026

Build **`hr09lnRB88kGIHBjqwxnh`**, Next.js 15.5.28, Node 22.23.1, served by
`next start` on localhost:3001. The exact build passed 138/138 Chromium,
41/41 focused WebKit, 15/15 native refinement and 4/4 hover-entry checks.
No other owned test browser or Blender render ran during these sequential audits.

- DPR 1 and Lighthouse: `assets/studio/qa/v4-final-performance/20261021T223108Z/performance.json`.
- DPR 2: `assets/studio/qa/v4-final-performance/20261021T223208Z/performance.json`.

Lighthouse 13.5.0, installed Chrome 155.0.8059.85, preset simulated throttling:

| Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 100 | 100 | 0.244 s | 0.540 s | 0 ms | 0.000007 |
| Mobile | 97 | 100 | 100 | 100 | 0.904 s | 2.554 s | 1.5 ms | 0.005751 |

Three sequential desktop runs scored **100 in every category**, with zero TBT
and LCP 0.540–0.541 s (median 0.540 s). Additional reports are
`lighthouse-desktop-repeat-2.json` and `lighthouse-desktop-repeat-3.json` in the
DPR 1 report directory. The table shows the first complete paired audit.

Three sequential mobile results were **97, 96, 96** (median **96**), with all
other categories at 100 throughout. LCP was 2.554, 2.705 and 2.704 s (median
**2.704 s**); TBT was 1.5, 2 and 6 ms. Mobile repeat JSON files use the same
`lighthouse-mobile-repeat-2/3.json` naming in that directory. Report the median
or range, not only the best run. No run had a Lighthouse runtime error/warning.

Both Lighthouse presets request zero GLBs. The real native checks likewise
record zero scene canvases and model requests before intent. New browser
regressions additionally verify zero WebGL capability probes before intent and
on `/os`; the one successful intent-time temporary context is released. The
Explore label/name mismatch no longer appears in the final audit. Local platform
telemetry 404s are also absent. Diagnostic opportunities for unused CSS and
legacy JS remain; a score of 100 does not mean every audit is perfect.

Mobile LCP still exceeds the stricter **< 2 s target**. These are local simulated
lab results, not field CWV or a promise of real visitor network performance.
The mobile score alone does not establish that every performance goal is met.

Actual scene sampling: ANGLE Metal / Apple M4, 1440 × 1000 CSS viewport,
no CPU/network throttling, three warm room-to-fitted-desktop entries per DPR:

| Measurement | DPR 1 | DPR 2 |
|---|---|---|
| Actual drawing buffer | 1440 × 1000 | 2880 × 2000 |
| Entry phase durations | 2633–2651 ms | 2629–2635 ms |
| Transition rAF intervals | 473 | 471 |
| Mean / maximum interval | 16.666 / 16.8 ms | 16.666 / 16.8 ms |
| Intervals above 25 / 50 ms | 0 / 0 | 0 / 0 |
| Active office draws, about 1.5 s | 4500 | 4500 |
| Paused-room / desktop draws, about 1.5 s each | 0 / 0 | 0 / 0 |
| Uncaught page errors | 0 | 0 |

All six entries end fitted, ready and within the viewport. HTTP response hashes
match the current 2,897,764-byte room and 1,237,004-byte laptop. Draw counters
establish that a paused room and settled desktop stop rendering. rAF cadence is
not GPU execution or compositor presentation timing; these measurements support
the inspected warm path, not universal 60 fps, cold-start or battery claims.

The preceding build `LBBkfk-LO2aVdrrB4nJTa` produced one desktop score of 82 / TBT
402 ms and an unchanged repeat of 100 / TBT 0. The isolated long task was not
reproduced or conclusively attributed. Removing the separately verified eager
GPU probe enforces the intent-only contract; do not claim that it proved the
cause of the earlier outlier. Both reports remain in
`assets/studio/qa/v4-performance/20261021T221947Z/`.

## Historical v2 production audit — 26 September 2026

Build: `HF8-QQlgfJ7dQNoeI34G5`, served by `next start` on localhost:3001.
The final source passed 125/125 Chromium tests, 27/27 focused WebKit tests and
14/14 native-Chrome refinement checks before measurement. No other test
browser or Blender render ran during these sequential audits:

- DPR 1 and Lighthouse: `assets/studio/qa/performance/20260926T040747Z/performance.json`.
- DPR 2, scene only: `assets/studio/qa/performance/20260926T040854Z/performance.json`.

One Lighthouse 12.6.1 run per preset, Chrome 153 on this Apple M4 Mac, with
Lighthouse's simulated throttling and its own preset emulation:

| Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 96 | 100 | 0.246 s | 0.566 s | 44.4 ms | 0.000007 |
| Mobile | 96 | 100 | 96 | 100 | 0.905 s | 2.705 s | 6 ms | 0.002903 |

Both presets request zero GLBs. The separate uninteracted Playwright capture
also has zero scene canvases and zero GLB requests. The only initial font is
69,652 resource bytes. Local Vercel analytics script 404s retain the
best-practices deduction; platform deployment behavior is not measured here.

The mobile LCP element is the 22,632-byte v2 poster, discoverable in initial
HTML, eager and `fetchpriority="high"`; its discovery audits pass. The simulated
2.705 s breakdown is 453 ms TTFB, no load delay, 166 ms load and 2086 ms render
delay. This is **not** an observed 2.7-second hydration wait: the raw local trace
records FCP/LCP at 50 ms, with the poster fetched by 11.1 ms, the sole font by
11.3 ms and both stylesheets by 14.4 ms. The phase insight measures 38.4 ms of
actual render delay. No specific additional font/image fix is established by
these data. Mobile LCP remains above the < 2 s target; neither localhost's raw
trace nor the lab simulation is field telemetry.

Actual scene sampling used ANGLE Metal / Apple M4, a 1440 × 1000 CSS viewport,
no CPU/network throttling, real WebGL draw instrumentation, three warmed
entry-button room-to-fitted-desktop transitions per requested DPR:

| Measurement | DPR 1 | DPR 2 |
|---|---|---|
| Actual drawing buffer | 1440 × 1000 | 2880 × 2000 |
| Entry phase durations | 2631–2649 ms | 2630–2649 ms |
| Transition rAF samples | 473 | 473 |
| Mean / maximum interval | 16.666 / 16.8 ms | 16.666 / 16.8 ms |
| Intervals above 25 / 50 ms | 0 / 0 | 0 / 0 |
| Active office draws, about 1.5 s | 4500 | 4500 |
| Paused-room / desktop draws, about 1.5 s each | 0 / 0 | 0 / 0 |
| Uncaught page errors | 0 | 0 |

Active-office samples each have 89 callback intervals averaging 16.666 ms,
maximum 16.8 ms, with draw activity throughout. Automatic orbit/steam are
intentionally active; the paused and settled-desktop scene truly stops drawing.
Observer rAF callbacks alone do not establish rendering activity. All six
entries finish fitted, ready and inside the viewport. HTTP bodies match the
local 1,975,684-byte v2 room and 1,237,004-byte laptop hashes.

These results support smooth **warm callback cadence on this inspected machine**
at both actual buffer sizes. They do not measure GPU execution/presentation,
cold scene initialization on slow networks, battery consumption, software-GPU
smoothness or every device. No universal 60 fps claim is made.

## Initial production baseline — 26 September 2026

Report: `assets/studio/qa/performance/20260925T200525Z/performance.json`.
Local build ID: `FbfJVx4EjEFKZn6o79HM-`. The audit ran after the other test
browsers stopped, using installed headless Chrome 153 on this Apple M4 Mac.
The measured WebGL renderer was **ANGLE Metal Renderer: Apple M4**. The warm
transition viewport was 1440 × 1000 at DPR 1 with no artificial throttling.

| Warm scene measurement | Observed result |
|---|---|
| Actual room → fitted desktop transitions | 3; all ended fitted, ready, with WebGL draw activity |
| Phase duration | 2649–2653 ms |
| rAF callback intervals | 474 samples; mean 16.63 ms; p95/max 16.8 ms |
| Intervals above 25 / 50 ms | 0 / 0 |
| Idle room / settled desktop draw calls | 0 over about 1.5 s each |
| Uncaught page errors | 0 |
| Room GLB response | 1,324,740 bytes, SHA-256 matched current local file |
| MacBook GLB response | 1,237,004 bytes, SHA-256 matched current local file |

These callback samples support smooth warm camera travel on this inspected
machine/browser. They do not measure GPU duration, display presentation or cold
initialization. Draw-method instrumentation also has overhead.

One Lighthouse run per preset, same local production server:

| Preset | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Desktop | 70 | 100 | 96 | 100 | 0.746 s | 1895.5 ms | 0 |
| Mobile | 89 | 96 | 93 | 100 | 3.817 s | 1 ms | 0.00029 |

The next optimization/verification pass must address these specific findings:

- Desktop blocking time is dominated by initial script/WebGL initialization;
  warm transition cadence does not negate that cold-load cost.
- Mobile's poster is the LCP element despite its small 11,086-byte source; the
  report attributes most delay to rendering. Inspect startup/font scheduling
  rather than assuming image compression alone will resolve it.
- The mobile eyebrow has 4.36:1 contrast against the cloud background. Small
  8–10 px labels also fail the report's legible-font-size check.
- The wordmark's explicit accessible label does not include all its visible
  text, flagged by the experimental label/name audit.
- Both presets record the existing local `/_vercel/*` script 404s. They account
  for a best-practices deduction but do not explain the desktop blocking time.

Reports are version-specific. Re-run after relevant runtime/style changes and
retain the original baseline rather than silently replacing its numbers.

## Intent-gated production audit — 26 September 2026

Report: `assets/studio/qa/performance/20260925T201551Z/performance.json`.
Local build ID: `C0BZjFvBYHKxOMZlVDr1b`. This repeats the same isolated warm-scene
method after intent-only mounting, font-preload and mobile readability changes.
The saved uninteracted page has **zero scene canvases and zero GLB requests**.
Hovering the real entry button then warms the scene for the movement measurement.
Both uninteracted Lighthouse presets also record zero GLB requests.

The measured renderer remains ANGLE Metal / Apple M4, Chrome 153,
1440 × 1000, DPR 1. Three actual room-to-fitted-desktop entries complete in
2650–2654 ms with 474 rAF intervals: mean 16.666 ms, p95/max 16.8 ms, none above
25 ms or 50 ms. All three emit WebGL draws and end in the fitted, scene-ready
desktop, not the timeout/direct fallback. Warm room and settled desktop each
show zero draw calls over a 1.5-second idle sample. There are no uncaught page
errors. Both model response hashes and byte sizes match the baseline above.

One Lighthouse 12.6.1 run per preset, simulated throttling, against the same local
production server:

| Preset | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 96 | 100 | 0.727 s | 0 ms | 0.00105 |
| Mobile | 89 | 100 | 96 | 100 | 3.607 s | 1 ms | 0.00104 |

The desktop startup blocking issue and reported mobile contrast/font-legibility
failures no longer appear in this audit. Mobile performance remains below the
90 target. Its actual unthrottled trace observes FCP and poster LCP at 141 ms;
the 3.607-second result is Lighthouse's slow-mobile simulation, not an observed
3.6-second hydration wait on this Mac. The report still records five downloaded
font files (215,616 resource bytes) despite only one preload, because the rendered
studio uses additional display/mono faces. Font/style request sequencing remains
an optimization lead, not a proven fix. Existing local Vercel analytics script
404s remain the best-practices deduction.

These are single-run lab reports and warm callback-cadence samples, not field
Core Web Vitals, GPU-presentation timings or a guarantee for every device.

## Pre-refinement final local audit — earlier 26 September 2026 build

Report: `assets/studio/qa/performance/20260925T202547Z/performance.json`.
Local build ID: `s1bbd_o8HOhDDa_AptQvc`. This is the unmodified, unblocked
production audit after the final font changes. A prior diagnostic blocking only
Geist Mono had improved the mobile score to 94; that diagnostic is **not** the
production result. The actual fix uses native mono for the initial eyebrow and
system UI for the hidden heading, while retaining the visible display face.

One Lighthouse 12.6.1 run per preset, on the same isolated machine/browser and
with Lighthouse's preset simulated throttling:

| Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 96 | 100 | 0.326 s | 0.613 s | 0 ms | 0.00017 |
| Mobile | 95 | 100 | 96 | 100 | 1.358 s | 2.863 s | 1 ms | 0.00049 |

Both presets make zero GLB requests before interaction. Font resources fall from
five files / 215,616 bytes to three files / 118,732 bytes. The production result
confirms that removing the unnecessary initial font work materially improves the
mobile lab result. **Mobile LCP still misses the stricter < 2 s project target**;
a score above 90 does not mean every performance target is met. The local Vercel
analytics 404s still account for the best-practices deduction.

The separate real-scene measurement remains on the actual Apple M4 Metal renderer,
Chrome 153, 1440 × 1000 at DPR 1, with no artificial throttling:

- Three warm entries reach the fitted, scene-ready desktop in 2636–2659 ms.
- 473 rAF intervals: mean 16.666 ms, p95 16.7 ms, maximum 16.8 ms; none over
  25 ms or 50 ms. Each transition contains actual WebGL draw activity.
- Warm room and settled desktop each issue zero draw calls over about 1.5 s.
- Zero uncaught page errors. The uninteracted page has no scene canvas or GLB
  requests. The room and laptop responses still match the exact local asset hashes.

This evidence measures warm browser callback cadence on one machine, not GPU
presentation times or cold-entry performance across devices. The report contains
raw intervals, exact resource responses, renderer identity and screenshots so
future work can reproduce the method instead of relying on a by-eye claim.
