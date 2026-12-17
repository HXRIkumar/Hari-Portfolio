# The tactile studio — 22 October 2026

Current implementation record. September v1/v2 measurements and the Arcade
specification are historical. This is a local candidate, not a public release.

## A room that leads to real work

The quiet studio now has three keyboard-accessible discoveries: the MacBook,
a field journal and selected work. Each has a readable DOM panel and finite
camera framing. Closing the guide restores the room and button focus. The guide
also works on phones and without WebGL. Its journal opens the actual Notes app;
ordinary project links reach canonical case studies without entering the desktop.

Arcade/2048 is removed from code, dock, menus, launchpad, Spotlight and Terminal.
Field notes replaces it with six short readings of engineering decisions already
documented in the projects. Search, mobile index/reader navigation, focus return,
minimize/restore and light/dark appearance are supported. Notes does not invent
client outcomes, metrics or integrations.

The owner's graphite wallpaper, compact dock, persistent Settings, real DOM
window manager and photo-free identity remain. Anime.js handles discrete window
entrances, not the camera. No chatbot, paid API or new tracking service was added.
Local/Preview builds no longer mount Vercel telemetry components.

The desktop/window manager is now deferred on the landing route. Server pages
pass only the project count to boot text; full case-study data stays with the
desktop chunk. Explicit entry intent warms it. `/os` still server-renders its
controls. A slow/failed chunk leaves accessible, full-page case-study/contact
links, with focus on the error heading. Tests verify both failure and SSR paths.

## Research translated into decisions

- [Henry's portfolio](https://henryheffernan.com/): spacious office framing and
  camera-to-screen entry; adapted furniture notices remain in STUDIO-SOURCES.md.
- [Bruno Simon](https://bruno-simon.com/): discover real work within the scene.
  This version uses quiet object labels, not a copied game/interaction system.
- [Apple materials](https://developer.apple.com/design/human-interface-guidelines/materials):
  restrained glass around navigation and clear reading surfaces. This website is
  macOS-inspired, not a claim of native OS parity.
- [Blender baking](https://docs.blender.org/manual/en/latest/render/cycles/baking.html):
  authored lighting in a texture atlas; the animated laptop and actual UI remain
  separate. No portfolio interface is drawn into a Three.js texture.
- [Poly Haven Potted Plant 02](https://polyhaven.com/a/potted_plant_02), by Rico
  Cilliers: detailed foliage and surface textures under CC0. See the
  [integrity/license record](licenses/polyhaven-potted-plant-02.md).
- [glTF Transform](https://gltf-transform.dev/cli): reduce precision/storage
  without removing room geometry or adding an external runtime decoder.
- [web.dev LCP](https://web.dev/articles/optimize-lcp): separate first paint from
  optional desktop/3D work. Lab results are not field CWV or universal frame rate.

## Blender source and assets

**`assets/studio/hari-studio-v4.blend`** is the current editable file. v1–v3 and
the pre-pass working-copy archive are preserved. The v4 scene retains original
furniture, editable journal props, original detailed plant, a physical-material
studio and its baked export copy. Image dependencies are packed. Stage scripts
refuse accidental duplicate execution over an already prepared scene.

The material pass adds directional oak grain, petrol wool variation, graphite
felt and increased furniture edge radii. A curved-page journal, system sketches,
ribbon, linen folio, pen and coffee surface replace plain stationery. A naturally
scaled, textured terracotta plant replaces the angular source foliage. Only its
disproportionately dense soil is simplified; leaf geometry is retained.

Two broad area lights feed the **4096² / 768-sample GPU diffuse bake**. A separate
**1536² / 512-sample denoised shadow render** matches the new geometry, then is
feathered into the browser floor. Lighting does not react to desktop appearance
settings. The result remains a composed studio illustration, not a photogrammetric
reconstruction or a claim of physically accurate real-time lighting.

| Runtime asset | Role |
|---|---|
| `public/models/studio/hari-office-v4.glb` | 2,897,764 bytes; 51,146 triangles; one primitive; 4096² WebP atlas |
| `public/models/studio/ground-shadow-v4.webp` | 140,982 bytes; 1536² transparent ground shadow |
| `public/posters/office-v4.webp`, `office-small-v4.webp` | 1600/800 px runtime-matched first-paint/fallback stills |
| `public/posters/studio-share-v4.png` | Input for the generated social card |
| `public/models/macbook-opt.glb` | Existing separate animated MacBook; unchanged asset |

### Reproduction

Start with the preserved v3 scene in the connected Blender application:

1. `node scripts/studio/acquire-polyhaven-plant.mjs` (or `--verify` offline).
2. Run `build-studio-v4.py`: import/retain source UVs, create a separate BakeUV,
   compose export copies and start baking. Wait for OBJECT_BAKE to finish.
3. Run `finish-studio-v4.py`: save/reload/pack the disk bake, export, then start
   the physical-material shadow render. Wait for RENDER to finish.
4. Run `finish-shadow-v4.py`: restore camera/visibility and pack the source.
5. Verify the GLB image **before lossy compression**, then optimize:

   ```bash
   node scripts/studio/check-bake-export.mjs assets/studio/office-source-v4.glb assets/studio/office-daylight-v4.png
   node scripts/studio/optimize-office.mjs assets/studio/office-source-v4.glb assets/studio/office-webp-v4.glb
   npx @gltf-transform/cli@4.4.0 quantize assets/studio/office-webp-v4.glb public/models/studio/hari-office-v4.glb --quantize-position 16 --quantize-normal 12 --quantize-texcoord 16
   node scripts/studio/prepare-shadow.mjs v4
   ```

6. Use `capture-poster.py` against the local website, then `prepare-poster.mjs v4`.
   Copy that capture to the versioned share-card input. Inspect the compressed
   scene in the actual browser, not just Blender's viewport.

Two pipeline defects were fixed: the left page's reversed winding and stale
packed image bytes after rebaking. The page builder now uses correct winding;
export reloads the saved bake into a fresh image datablock. The final source GLB
and saved PNG have measured mean pixel difference **0**. Keep that regression
check before WebP conversion in future bakes.

## Verification and deployment boundary

`npm run check:studio` follows current runtime-selected assets and checks binary
ranges, indices, embedded images, dimensions and budgets. It does not replace
browser testing. `npm run test:release` tests these gates and the starter-archive
inspector. See [DEPLOYMENT-READINESS.md](DEPLOYMENT-READINESS.md).

Final build **`hr09lnRB88kGIHBjqwxnh`** passes on Next.js 15.5.28 / Node 22.23.1:
23 prerendered pages, strict typecheck, lint, 24/24 release-gate unit tests,
runtime asset checks and built metadata preflight. Next reports 115 kB first-load
JS for the studio; this is its build estimate, not measured network transfer.
The exact build passed **138/138 Chromium** and **41/41 focused WebKit** tests,
with zero skips/flaky/unexpected failures. Native Chrome refinement passed
**15/15** checks; the independent hover-to-entry camera probe passed **4/4**.
The fitted DOM screen covers 98.399% / 97.198% of projected glass dimensions,
with about 0.016 / 0.015 px center error at 1440 × 1000. Clicking the hovered
laptop does not pull the measured camera back (peak/starting radius 1.000).

Evidence: `assets/studio/qa/v4-final-playwright-20261022/README.md`,
`assets/studio/qa/v4-final-refinement/report.json` and
`assets/studio/qa/v4-final-hover-entry/report.json`. Initial browser failures were
test-harness issues, retained with their diagnoses; no failed checks were skipped.
The WebKit fallback test uses verified macOS Option–Tab link navigation and still
checks focus plus Enter navigation to the real work page. The final suites needed
no corrections or retries. Development startup and HTTP 200 for `/` and `/os`
were also checked in a temporary source copy with the same installed dependency
tree, keeping this production build untouched. Isolated performance results
follow separately; September measurements are not fresh v4 evidence.

The first v4 desktop Lighthouse run on `LBBkfk-LO2aVdrrB4nJTa` scored 82 with
402 ms TBT; an unchanged repeat scored 100 with zero TBT. That isolated slow task was not reproduced or
conclusively attributed. A separate instrumented check did establish an eager,
detached graphics probe before interaction. The follow-up removes that unintended
GPU initialization, releases/caches the intent-time probe, and retains prompt
unsupported-device fallback. The visible Explore label is now included in its
accessible name. Three new regression tests verify probe deferral, cleanup and
fallback. The earlier result is retained in
`assets/studio/qa/v4-performance/20261021T221947Z/`, not discarded or presented
as a proven performance fix.

Final isolated Lighthouse, three runs per preset: **100/100/100/100 desktop**;
mobile performance **96–97 (median 96)** with the other three categories at
100 (accessibility/best practices/SEO). Median LCP is 0.540 / 2.704 s; mobile
still exceeds the stricter < 2 s target. No run was discarded.
Native Apple M4 Metal at actual DPR 1/2 completed three warm fitted entries each
with mean callback intervals about 16.666 ms, maximum 16.8 ms and none over
25 ms. Paused room and settled desktop emitted zero draws over about 1.5 s;
there were no page errors. These are lab and callback-cadence measurements, not
field CWV, GPU presentation timing or a universal frame-rate guarantee.
Exact report paths, methodology and remaining limits are in
`performance-strategy.md`.
Final light/dark Notes and 320 × 568 phone captures were visually inspected in
`assets/studio/qa/v4-final-visual/`; the loaded light view is
`field-notes-light-ready.png` (the earlier capture shows its loading state).
Blender was rechecked at handoff: v4 saved, no active bake/render and no missing
external image dependencies.

Next.js/Sharp/source-map-js were patched; the unused LHCI dependency was replaced
with direct Lighthouse 13.5.0. The measured production dependency audit reports
zero findings. Twelve high development-tool entries remain, propagating from
two advisories with upstream/range constraints. No unsafe major override or
framework downgrade was used. See [DEPENDENCY-AUDIT.md](DEPENDENCY-AUDIT.md).
The local CI configuration now includes release units, studio assets, production
dependency audit and built metadata checks; remote CI was not triggered.

The résumé app requests an approved résumé by email. The old placeholder PDF is
preserved at `assets/archive/hari-k-resume-placeholder.pdf`, outside `public/`.
Publishing still needs the owner's approved origin and deployment authorization.
Nothing has been pushed or publicly deployed by this pass.
