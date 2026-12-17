# The systems studio — v5 implementation record

**Locally verified production candidate — 22 October 2026.** Build
`rXQGU9v8d9arH7J3p19C0` contains the authored v5 scene, completed bake/export and
tested runtime below. It is running on localhost:3001, not publicly deployed.
The v4 source and its historical measurements remain in [STUDIO-V4.md](STUDIO-V4.md).

## What changes, and why

The owner asked for a visibly richer Blender scene, not another small material
adjustment. V5 changes the spatial composition: the desk now belongs to an open
architectural corner, with background depth, working objects and a newly shaped
chair. The MacBook remains the way into the real DOM portfolio; scenery must not
make the actual work harder to reach.

The intended hierarchy is the MacBook and usable entry first, the journal and
projects second, and supporting studio details third. Color, relative scale and
grouping can establish a reading order; applying that principle to this room is
a design decision, not a usability result. The smaller shelf foliage replaces
the dominant floor plant, and low-saturation materials let the desk remain the
focus. This follows the visual-hierarchy guidance in [Nielsen Norman Group,
“Visual Hierarchy in UX: Definition”](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/).
The completed composition was inspected in native Chrome at 1440 × 1000 and
390 × 844, at both manual-camera extremes and the study/journal detail views.
The social-card crop was adjusted to retain the rug and separate the room from
the identity text. Evidence lives in `assets/studio/qa/v5-visual/` and
`assets/studio/qa/v5-og-final.png`; this is visual review, not a user study.

### Authored geometry

- A warm plaster rear plane, short right return, oak skirting and narrow acoustic
  battens establish an open room without closing the visitor's view.
- A bound woven rug, low two-door cabinet, recessed pulls, metal feet and floating
  shelves add foreground/background depth and contact details.
- An original framed systems study uses geometric cells and connecting strokes.
  It is decorative abstraction, **not** a verified architecture diagram for any
  project. Bound books and horizontal journals add a smaller scale of detail.
- The chair gains a curved oak shell, tailored charcoal cushions, arm supports,
  soft arm caps, gas-lift extension and tilt mechanism. The inherited support
  structure is retained; new upper parts turn together around the chair pivot.
  The completed source check confirms that the lift bridges the base and seat.
- Generic two-way speakers have separate baffles, recessed drivers, isolation
  pads, controls and connector recesses. Boolean apertures cut through the
  enclosure fronts and baffles so the recessed drivers are not covered by solid
  faces. Headphones have a continuous band,
  sliders, hinges, padded ear rings and a stand.
- A USB hub, visible ports, relaxed cable and loose connector, plus a felt-lined
  pen tray, pen and pencil reward a closer look without occupying the laptop.
- A small chalk planter reuses the existing detailed CC0 foliage at a subordinate
  shelf scale. No new third-party model was acquired for these additions.

The inherited desk, journal, lamp, coffee and other retained furniture remain
part of the composition. New audio/connectivity props are generic authored
objects, not branded-product replicas or claims about equipment Hari owns.
No game is reintroduced. Arcade/2048 stays removed.

## Editable source and provenance

The v5 source is **`assets/studio/hari-studio-v5.blend`**, built from the preserved
v4 file. The collection **`v5 — editable systems studio`** retains **133 separately
editable objects**: original additions and copies of inherited furniture. All
earlier v1–v4 sources remain preserved. The bake stage
creates a separate evaluated, joined physical copy; export creates another copy
with its baked material. Do not collapse the editable collection into the export.

The inherited furniture notices remain in [STUDIO-SOURCES.md](STUDIO-SOURCES.md)
and [Henry's retained MIT notice](licenses/henry-portfolio-MIT.txt). The shelf
leaves are a transformed copy of the already acquired Poly Haven Potted Plant 02
leaves, not newly authored foliage; preserve the [CC0 provenance and integrity
record](licenses/polyhaven-potted-plant-02.md). Architecture, chair additions,
generic desk tools, cabinet, shelves, planter and framed study are authored by
the v5 scripts. The separate optimized MacBook asset is unchanged by this pass.

The saved source passes all **8/8 checks** in
[`assets/studio/v5-source-inspection.json`](../assets/studio/v5-source-inspection.json):
the v5 file is saved, no bake/render job remains active, editable additions are
retained, the chair lift bridges the support and seat, the export has one atlas
material and only `BakeUV`, no external images are missing, and the old terracotta
planter is absent from the v5 source. These are source checks, not browser or
performance results. The speaker-aperture and chair-support corrections are
included in the authoring/replay scripts, not left as undocumented scene edits.

### Completed export assets

| Asset | Final local measurement |
|---|---|
| `public/models/studio/hari-office-v5.glb` | 3,939,812 bytes; 72,280 triangles; one primitive; one 4096 × 4096 atlas |
| `public/models/studio/ground-shadow-v5.webp` | 90,326 bytes; 1536 × 1536 |
| `public/posters/office-v5.webp` | 51,062 bytes; 1600 × 1000 |
| `public/posters/office-small-v5.webp` | 15,542 bytes; 800 × 500 |

The room atlas is encoded as WebP at quality 92, with position/normal/UV
quantization at **16/12/16 bits**. Before export, unused inherited vertex-color
layers are removed **only from the export duplicate**: its emission material
already takes final surface color from the atlas. Editable source layers remain
intact. The final primitive contains `POSITION`, `NORMAL` and `TEXCOORD_0`, with no
unused color attributes.

After the final source export, `check-bake-export.mjs` reports a mean decoded
pixel difference of **0** between its embedded PNG and the fresh disk bake. This
verifies the source atlas before lossy WebP compression; it is not a claim that
the optimized WebP pixels are identical to the PNG. Fresh browser/visual and
performance verification remains separate below.

## Light, materials and runtime boundary

Warm plaster, oak joinery, charcoal wool, woven limestone, chalk ceramic and
muted metal surfaces form the palette. Broad window/fill lights illuminate the
physical room. The **4096² diffuse atlas completed at 768 GPU samples**, including
color, direct and indirect passes, with adaptive sampling. The separate MacBook
remained visible as an occluder during baking, contributing contact and cast
shadows to the desk/mat at its bake pose; it was not joined into the room export.

The separate **1536², 512-sample denoised shadow-catcher render is complete**.
Its orthographic width is 18 Blender units. Keep its position and scale
aligned with the runtime ground-shadow plane. The alpha preparation feathers
distant edges; it must not erase nearby cabinet, wall, chair or rug contacts.

Static lighting is carried by the atlas. The MacBook remains separately animated,
and the application remains real DOM. Neither the wall study nor small prop
details are website interfaces baked into a texture. The wider scene is still a
composed studio illustration, not a claim of physically accurate real-time GI.
Desktop appearance settings do not relight the baked room.

## Discoveries and interaction

The shared `desk-guide.ts` contract now has four stops: **The MacBook**, **Field
journal**, **Selected work**, and **System studies**. The guide uses a two-column
button layout and readable DOM panels. The new study stop projects to the framed
wall art, frames it through the existing finite camera motion, and offers Notes
and canonical case-study links. Its copy identifies the art as an abstract study.

Keyboard close/focus-return, reduced-motion and no-WebGL paths remain available.
Discoveries are optional: direct `/work`, `/contact` and `/os` continue to provide
useful content without a tour. `e2e/studio-v5.spec.ts` specifically covers the
fourth stop's keyboard, touch, focus, axe, real destinations and no-WebGL paths.

### Slow-frame camera regression

The first production candidate `syHy2NqDjYKWFy7yiEJtS` exposed an intermittent
manual-camera settling failure: a paused drag/Home reset continued drawing on
the slower test renderer. The full Chromium attempt had 134 passes, one failure
and five serial skips; it is not a successful release result. The unchanged
isolated trials were mixed. The retained failure account is
`assets/studio/qa/v5-initial-failure.md`.

`scripts/studio/check-orbit-settle.py` then reproduced the actual Home-reset
path deterministically by delaying animation callbacks 500 ms after a normally
settled baseline. Both old-build runs recorded zero baseline draws but 150
further draws during the final 1.1 s observation. Camera damping used a clamped
frame delta, stretching its wall time on slow frames.

The corrected orbit uses a 650 ms elapsed-time segment. It advances the previous
segment before retargeting, so continuous pointer/automatic motion stays smooth
and discrete manual/reset motion finishes independently of frame cadence.
No React state, tolerance relaxation or capability-gate bypass was introduced.
The same controlled test now records zero draws in both observations; reports
are `assets/studio/qa/v5-orbit-before.json`, `v5-orbit-before-repeat.json`, and
`v5-orbit-after.json`. This stress test is not an FPS measurement.

### Desktop stylesheet boundary

Desktop-only styles now live in `desktop.css`, imported by the deferred
`MacDesktop` leaf. The production network check verifies that its 42,987-byte
decoded stylesheet is absent initially and fetched on direct desktop entry;
the room remains styled, `/os` remains styled, and the homepage bypass downloads
no GLBs. All six checks pass in `assets/studio/qa/v5-css-boundary-final.json`.
The separate `studio.spec.ts` tests cover `/os` server-rendered controls and its
absence of scene requests/probing; the CSS harness does not establish SSR.
This is a decoded-file/network-boundary result, not a 43 KB compressed-transfer
saving claim. The first CSS harness attempt had a Python Request URL property
error; the corrected run is the evidence cited here.

## Clean replay from v4

These Blender stages run inside Blender with the saved v4 scene open. They are
one-shot, stateful stages, **not idempotent repair commands**. Preserve an existing
v5 result before replay: opening v4 and running the authoring stage saves to the
same v5 filename. The scripts use this checkout's absolute path.

1. Run `scripts/studio/build-studio-v5.py`. It saves a v5 copy, creates the editable
   collection, reuses the existing materials/foliage and invokes
   `v5-detail-props.py` through `build_details(collection)`. Importing the detail
   module alone creates nothing. The authoring stages include the chair's lift
   and tilt mechanism and the speaker Boolean apertures. Inspect the scene
   before continuing.
2. Run `scripts/studio/bake-studio-v5.py`. It copies the editable collection,
   evaluates modifiers/curves, joins a physical bake mesh, preserves `SourceUV`
   for textured foliage, unwraps a separate `BakeUV`, and starts the diffuse bake.
   The separate MacBook stays visible as an occluder, not as part of the bake mesh.
   Wait for `OBJECT_BAKE` to finish and inspect that the atlas is complete; an
   inactive job alone does not prove that a canceled bake succeeded.
3. Run `scripts/studio/finish-studio-v5.py`. It saves the atlas to disk, loads a
   **fresh image datablock**, packs that image and exports
   `assets/studio/office-source-v5.glb`. The fresh load preserves the v4 fix for
   stale packed-image bytes. On the export duplicate only, it removes unused
   vertex-color layers and all UV layers except `BakeUV`, then assigns the single
   baked emission material. It then starts the physical-material shadow render.
4. Wait for `RENDER` to complete, inspect the saved shadow, and run
   `scripts/studio/finish-shadow-v5.py`. This restores camera/render visibility,
   clears shadow-catcher mode, packs image dependencies and saves v5.
5. Verify source pixels before lossy compression, then optimize:

   ```bash
   node scripts/studio/check-bake-export.mjs assets/studio/office-source-v5.glb assets/studio/office-daylight-v5.png
   node scripts/studio/optimize-office.mjs assets/studio/office-source-v5.glb assets/studio/office-webp-v5.glb
   npx @gltf-transform/cli@4.4.0 quantize assets/studio/office-webp-v5.glb public/models/studio/hari-office-v5.glb --quantize-position 16 --quantize-normal 12 --quantize-texcoord 16
   node scripts/studio/prepare-shadow.mjs v5
   ```

6. After switching runtime asset URLs, capture the **actual browser renderer**
   with `capture-poster.py`, explicitly targeting
   `assets/studio/office-poster-v5.png`. Then run
   `node scripts/studio/prepare-poster.mjs v5`. The capture script's default is an
   older version; never omit the target. Use the resulting capture as the v5
   share-card input and inspect the generated card crop separately.

`scripts/studio/refine-v5-support.py` is only a migration branch for the first,
already-authored v5 scene that lacked the chair gas-lift extension and tilt
mechanism. It archives that early physical copy/bake and prepares a replacement
bake. **Do not run it on a clean replay:** `build-studio-v5.py` already includes
those supports, and the migration's duplicate guard will reject that state.

## Runtime integration and release verification

The verified versioned runtime set is:

- `public/models/studio/hari-office-v5.glb`
- `public/models/studio/ground-shadow-v5.webp`
- `public/posters/office-v5.webp` and `office-small-v5.webp`
- `public/posters/studio-share-v5.png`, used by `app/opengraph-image.tsx`

Changing the filenames is not proof that these assets are present, current or
visually correct. `npm run check:studio` discovers the runtime selections and
checks container integrity, embedded images and budgets. Keep the current
5 MiB room / 200,000-triangle / 16-primitive / 32M-decoded-texture-pixel limits
unless a measured need justifies a documented change. Follow with the ordinary
release gates in [DEPLOYMENT-READINESS.md](DEPLOYMENT-READINESS.md).

The final build uses Next.js 15.5.28 and Node 22.23.1, generating 23 pages.
The following results were run against this candidate, not copied from v4:

| Gate | Result | Evidence |
|---|---|---|
| Strict TypeScript, lint, production build | Pass | Local release commands |
| Release unit tests | 24/24 | `npm run test:release` |
| Built release preflight / studio budgets | Pass | `npm run check:release -- --built`, `npm run check:studio` |
| Chromium | 140/140, no retries/skips | `assets/studio/qa/v5-final-playwright/chromium.log` |
| WebKit | 43/43, no retries/skips | `assets/studio/qa/v5-final-playwright/webkit.log` |
| Native refinement | 15/15 | `assets/studio/qa/v5-final-refinement/report.json` |
| Native hover-to-entry | 4/4 | `assets/studio/qa/v5-final-hover-entry/report.json` |
| Slow-frame orbit settling | 2/2 observations at zero draws | `assets/studio/qa/v5-orbit-after.json` |
| Deferred desktop CSS boundary | 6/6 | `assets/studio/qa/v5-css-boundary-final.json` |
| Editable Blender source | 8/8 | `assets/studio/v5-source-inspection.json` |

The native screen-fit check measures 98.40% of glass width and 97.20% of glass
height covered by the desktop, with less than 0.02 px center error at 1440 × 1000.
The independent hover point remains valid after the 31° field-of-view change;
entry has no measured camera pullback. Native checks also cover the supplied
graphite wallpaper, compact icons, settings, Notes, camera modes and no Arcade.
The browser suites include keyboard, reduced-motion, no-WebGL, asset/context
failure, accessible discoveries and direct-route paths. They do not establish
compatibility with every real device or substitute for a user study.

Three sequential Lighthouse runs per preset yield median performance **100
desktop / 96 mobile**, with accessibility, best practices and SEO all 100 in
every run. Median LCP is **0.565 s desktop / 2.705 s mobile**. The mobile result
still misses the stricter < 2 s target; the stylesheet split has not established
a mobile LCP improvement. Native Apple M4 / Metal warm-entry samples at DPR 1
and 2 have no observed callback intervals above 25 ms, and the paused room and
settled desktop each record zero WebGL draws. These are scoped local lab results,
not universal 60 fps or production-network claims. Full methods, raw report
paths and remaining opportunities are in [performance-strategy.md](performance-strategy.md).

Production dependencies have zero reported audit findings; the full dependency
tree retains 12 high development-tool entries from two upstream advisories.
See [DEPENDENCY-AUDIT.md](DEPENDENCY-AUDIT.md). No forced dependency downgrade,
source deletion, remote CI run or production deployment was performed.

No public deployment is authorized or performed by this record. Domain selection,
final owner approval and the existing source/font/privacy review remain separate
release decisions.
