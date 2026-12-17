# The purposeful studio — v6 implementation record

**Current local candidate — 22 October 2026.**
The v6 Blender source, bake, runtime integration and browser-captured posters
are complete. Production build, both browser suites and native rendering checks
pass. Fresh repeated performance results and their limits are recorded below;
this document does **not** carry v5 test counts or Lighthouse scores forward.
No public deployment or remote push is implied by this record.

The previous source and its measured release remain documented in
[STUDIO-V5.md](STUDIO-V5.md). V1–v5 files and editable source history are retained.

## What changes, and why

The owner liked the tidier table and room but rejected the sealed cabinet and
arbitrary wall diagram. The entry experience also fell short: an empty desktop
gave no direction, Finder controls felt decorative, and the contact link left
the studio for an unrelated-looking page.

V6 focuses on making those details useful and coherent. The MacBook is still the
main invitation. Supporting furniture has believable construction and negative
space; the wall board has a clear process rather than a pseudo-technical graph.
Entering the desktop now introduces actual work, and contact uses one shared
correspondence surface across the studio, desktop and standalone route.

This is a design decision guided by the owner's feedback, not a claim that visual
effects prove engineering ability, guarantee hiring, or establish a user-study
result. The content continues to distinguish project evidence from limitations.

## Blender refinement

### An open console, not a sealed box

The solid cabinet, two white doors and recessed pulls are omitted only from the
new v6 copy. A lighter oak console has four slender structural legs, felt feet,
a thin top, two exposed shelves and a low rear stability rail. Three bound folios
and a genuinely open paper tray occupy only part of it. The tray has a separate
floor, side/back rails, exposed sheets and a kraft folder; the right bays remain
empty. No door-shaped object implies an opening interaction that does not exist.

The console is scenery. Its purpose is to make the room feel composed and used,
not to create another route visitors must discover to reach the portfolio.

### A process board with a readable idea

The former node-network abstraction is replaced by an original framed linen
pin-up titled **Make it useful**, organized into **Discover / Build / Refine**.
Clipped paper artifacts distinguish a brief, a wireframe study and a review
checklist. Real edge thickness, brass clips and shallow relief add material detail.

The board is an illustrative process study, **not verified project architecture**
or evidence that a specific system was implemented in this way. Its readable
explanation and links are in the DOM desk guide. The printed paper sketch is
scenery, not the website interface rendered into a Three.js texture.

The board retains its prior footprint, centered at Blender
`(-0.4, 3.005, 1.62)`. The existing Y-up discovery target
`[-0.4, 1.62, -2.92]` still frames it.

### Preserved details and small corrections

The table, separately animated laptop, chair, rug, floating shelves, plant,
speakers, journal and daylight composition remain. Headphones and their stand
move together 0.065 Blender units left, clearing the inherited folio-edge overlap.
No additional game, portrait, branded equipment claim or invented project metric
is introduced. Field notes remains; Arcade stays removed.

## Source, provenance and export boundary

Editable source: **`assets/studio/hari-studio-v6.blend`**, **154,115,537 bytes** at
final source save. Collection **`v6 — editable purposeful studio`** contains
**168 independently editable objects**. The prior v5 collection retains its
133 objects and the old `.blend` files remain intact. The joined physical bake
mesh and the single-material export are separate duplicates, not replacements
for the editable source.

The open console and process board are original authored geometry. Previously
inherited furniture and foliage retain their provenance in
[STUDIO-SOURCES.md](STUDIO-SOURCES.md),
[Henry's MIT notice](licenses/henry-portfolio-MIT.txt), and the
[Poly Haven foliage record](licenses/polyhaven-potted-plant-02.md). The optimized
MacBook asset is unchanged. No extra model vendor or paid service was used.

The source passes **12/12 checks** in
[`assets/studio/v6-source-inspection.json`](../assets/studio/v6-source-inspection.json):
saved v6 file; no active bake/render; editable additions and v5 history retained;
closed cabinet/arbitrary diagram absent only from v6; actual process labels;
four grounded console legs; single atlas material; only `BakeUV` and no unused
export colors; fresh packed 4096² image; no missing image dependencies; and no
return of the old floor planter. These are source checks, not browser results.

### Prepared versioned assets

| Asset | Local measurement |
|---|---|
| `public/models/studio/hari-office-v6.glb` | 4,031,424 bytes; 70,960 triangles; one primitive/material |
| Embedded room atlas | One 4096 × 4096 RGB WebP; 16,777,216 decoded pixels |
| `public/models/studio/ground-shadow-v6.webp` | 91,424 bytes; 1536 × 1536 |
| `public/posters/office-v6.webp` | 53,908 bytes; 1600 × 1000 |
| `public/posters/office-small-v6.webp` | 16,358 bytes; 800 × 500 |
| `public/posters/studio-share-v6.png` | 473,211 bytes; 1600 × 1000 |

The room hash is
`4381ed7b09bd7b3ad83edf379b0d82d353fbf786a2a90880b688423f298ae473`
(SHA-256). The primitive contains only `POSITION`, `NORMAL` and `TEXCOORD_0`.
The prior **5 MiB room / 200,000 triangles / 16 primitives / 32M decoded texture
pixels** budgets remain unchanged; these measured asset values fit them.

WebP quality remains 92 and position/normal/UV quantization remains 16/12/16 bits.
The source PNG embedded in `office-source-v6.glb` has a mean decoded pixel
difference of **0** from the fresh disk bake. That is a pre-compression integrity
check, not a claim that lossy WebP is pixel-identical to PNG.

The runtime poster/share inputs were captured from the browser renderer after
selecting v6, not taken from the physical Blender preview. Conversely,
`assets/studio/v6-composition-study.png` is an authoring preview and must not be
presented as a browser screenshot or performance result.

### Lighting caveats

The 4096² diffuse atlas completed at **768 GPU samples**, including color,
direct and indirect passes. The separate MacBook remained a bake occluder but
was not joined into the static room. The matching **1536², 512-sample denoised**
shadow-catcher render is complete, using the unchanged 18-unit orthographic
footprint and runtime ground plane alignment.

The raw shadow has black RGB and meaningful alpha. A large dark contact region
lies beneath the opaque rug; visible console feet and wall contacts remain.
`assets/studio/v6-shadow-preview.png` composites the shadow over a neutral
background solely for inspection. This remains a composed, statically lit studio
illustration, not physically accurate real-time GI. Appearance settings do not
relight the baked room.

## Runtime and content experience

### Useful first entry

`MacDesktop` opens **Start here** for normal entry instead of a blank wallpaper.
It introduces Hari's role and actual selected projects from the shared content
layer, with PulsePoll and RetailIQ screenshots, links into their case studies,
all work, contact, public profile and engineering notes. It adds no fabricated
results. Explicit app entry from a discovery still opens that requested app.
Closing the introduction leaves the supplied graphite wallpaper and desktop
available; Start here can be reopened through the desktop controls.

### Finder controls that do work

Project Finder now has gallery/list views, project/tool search, category filters,
selected/name/year ordering, and **Quick Look** previews. Quick Look uses the
same project content, including role, stack, proof and scope limitations; it
offers an actual case-study opening action. It is explicitly a portfolio preview,
not a local filesystem. The menu-bar view controls and Finder share state rather
than displaying unrelated decorative choices. Keyboard paths and native-dialog
behavior are covered by the production verification below.

### Contact stays part of the workspace

The studio's **Have something in mind? Let's talk** link opens a conversation
sheet over the existing room. The room pauses behind the native modal. Escape,
close and focus restoration are provided, with a reduced-motion close path.
The link retains a real `/contact` destination for modified clicks and fallback.

One `ContactExperience` powers that sheet, the desktop contact window and the
crawlable `/contact` page. Its three intents—**A role**, **A project**, **Just
hello**—prepare editable subject/message drafts. Copy email has success/failure
feedback; GitHub and LinkedIn remain real links. **Write an email** opens the
visitor's mail app with their draft. The visitor reviews and sends there: this
website does not send, persist or post the message, and does not pretend it did.
The standalone route carries the same visual language and a return-to-room path.

### Entry and discoveries

The Enter shortcut now recognizes the unfocused document, the skip-link-focused
main region and the studio's manual exploration surface. It ignores modified,
repeated/composing or already-handled events, editable fields, interactive
controls and dialogs, and does not enter behind the contact modal. An unsupported
3D decision arriving during entry transitions directly to the DOM desktop rather
than waiting for the network timeout.

Two browser-specific failures were reproduced and fixed rather than hidden by
longer test timeouts:

- **Modal Tab navigation:** native dialogs made the page inert, but Chrome could
  move focus into browser chrome and WebKit's default keyboard configuration
  skipped non-input controls. The shared modal keyboard helper cycles every
  visible, enabled control in both directions for Contact and Quick Look.
  Escape retains native dialog semantics and focus returns to the opener.
- **Explore missed click:** a failed intent-time WebGL probe removed camera
  controls between pointer-down and pointer-up, moving Explore **49 px**. The
  control slot now retains a lightweight-mode message after that decision,
  keeping the button under the pointer. The regression asserts less than 1 px
  movement, successful guide opening, and no canvas on this fallback path.

The four accessible discoveries are **The MacBook**, **Field journal**,
**Selected work** and **Process board**. Process board copy now explains
Discover/Build/Refine and points to real field notes and case studies. Discoveries
remain optional; `/work`, `/contact` and `/os` retain direct content paths.

The v5 elapsed-time orbit settling fix, hover-to-entry contract, deferred desktop
stylesheet and intent-gated 3D boundary must remain intact. No per-frame React
state or global scroll-animation clock is added by these refinements.

## Clean source replay

Start with the preserved final v5 file. These scripts are **one-shot stages**,
not idempotent repair commands. The authoring stage saves to the v6 filename;
preserve an existing v6 result before replay. Do not run stages against an
already-authored scene merely to refresh its viewport.

1. Run `scripts/studio/build-studio-v6.py` inside Blender. It saves a v6 copy,
   duplicates retained v5 objects, authors the open console/process board and
   applies the headphone clearance correction. Inspect the composition.
2. Run `scripts/studio/bake-studio-v6.py`. It copies and evaluates the editable
   objects, joins a physical duplicate, preserves foliage `SourceUV`, creates
   `BakeUV`, and starts the 4096² diffuse bake. Wait for confirmed completion and
   inspect the atlas; an inactive job alone does not prove a canceled bake passed.
3. Run `scripts/studio/finish-studio-v6.py`. It saves the atlas, loads and packs a
   **fresh disk image datablock**, removes unused colors/non-BakeUV layers only
   from the export duplicate, exports the source GLB and starts the shadow render.
4. Wait for shadow completion and inspect it. Run
   `scripts/studio/finish-shadow-v6.py` to restore normal camera/visibility and save.
5. Run `scripts/studio/check-v6-source.py` inside Blender, then:

   ```sh
   node scripts/studio/check-bake-export.mjs assets/studio/office-source-v6.glb assets/studio/office-daylight-v6.png
   node scripts/studio/optimize-office.mjs assets/studio/office-source-v6.glb assets/studio/office-webp-v6.glb
   npx @gltf-transform/cli@4.4.0 quantize assets/studio/office-webp-v6.glb public/models/studio/hari-office-v6.glb --quantize-position 16 --quantize-normal 12 --quantize-texcoord 16
   node scripts/studio/prepare-shadow.mjs v6
   ```

6. With runtime v6 URLs selected, use `capture-poster.py` with the explicit
   `assets/studio/office-poster-v6.png` output path, then
   `node scripts/studio/prepare-poster.mjs v6`. Do not accept the capture helper's
   older default filename. Inspect both the actual browser capture and generated
   social-card crop. `app/opengraph-image.tsx` selects `studio-share-v6.png`.

The source scripts pass Python compilation and diff checks. The large editable
`.blend` is not a public runtime asset; deployment exclusion/source-backup review
remains in [DEPLOYMENT-READINESS.md](DEPLOYMENT-READINESS.md).

## Production verification

The final candidate is **`rH4vcZ5AmRcGIBCbc2f3q`**, Next.js 15.5.28 on Node
22.23.1, served by `next start` at localhost:3001. The browser suites run against
the same built output on their isolated port. V5 results remain historical.

| Gate | Current record |
|---|---|
| Strict TypeScript, lint, production build, diff check | Pass; 23 generated pages |
| Release unit tests and built preflight | 24/24; 40 public references, 110 source files, 69 public files, 87 archive entries, 14 HTML routes / 56 metadata URLs |
| Runtime studio budget checker | Pass; exact v6 assets within existing budgets |
| Chromium and WebKit suites | 158/158 Chromium; 61/61 WebKit; no skips or failures |
| Enter, skip-link/manual focus, contact-modal keyboard regression | Pass in both suites, including stable Explore placement after a failed WebGL probe |
| Start here, Finder views/sort/Quick Look, integrated contact | Pass in both suites, including narrow-screen and keyboard paths |
| Native scene / desktop visual checks | 7/7 scene checks and 14/14 desktop/320 px checks; no page errors or horizontal overflow |
| Native screen fit, hover-to-entry and slow-frame orbit | 15/15 refinement, 4/4 hover-entry, 2/2 settled-orbit checks |
| Native Enter and lazy-CSS checks | 3/3 focus origins; 6/6 CSS-boundary checks |
| Reduced-motion, no-WebGL, phone, failed-asset and direct routes | Pass in browser suites; content stays available without 3D |
| Current local Lighthouse/performance evidence | Three-run medians: performance 100 desktop / 96 mobile; other categories 100. Mobile LCP 2.705 s remains above the < 2 s target |
| Editable Blender source / pre-compression atlas integrity | Complete: 12/12 source checks; mean pixel difference 0 |

Final browser artifacts: `assets/studio/qa/v6-chromium-release/` and
`assets/studio/qa/v6-webkit-final/`. The Chromium suite completed in 4.3 minutes.
Earlier `v6-chromium/` and `v6-webkit/` outputs retain the failures that drove
the regression fixes; they do not describe the final candidate. Production-only
`npm audit --omit=dev --audit-level=high` reports **zero vulnerabilities**; the
full development-tool audit limitations remain in DEPENDENCY-AUDIT.md.

Native Chrome reports against the final build are kept separately:

- `assets/studio/qa/v6-release-visual/report.json`, with actual room, process-board,
  desk-detail, fitted Start here and phone screenshots.
- `assets/studio/qa/v6-release-desktop/report.json`, with gallery/list/Quick Look
  and contact screenshots at 1440 × 1000 and 320 × 568.
- `assets/studio/qa/v6-release-refinement/report.json`: fitted display aspect
  **1.538276**, covering **98.399% × 97.199%** of measured glass; center error
  **0.015 / 0.007 px**; supplied graphite wallpaper; 40 px icons; no Arcade.
- `assets/studio/qa/v6-release-hover/report.json`: hover distance ratio
  **0.600615** and maximum entry pullback ratio **0.9999999**. The hovered
  camera enters from its current pose and reaches the fitted display.
- `assets/studio/qa/v6-release-orbit.json`: baseline and controlled 500 ms-frame
  Home reset both settle to **zero draws**.
- `assets/studio/qa/v6-release-entry.json`: body, skip-link main and room-surface
  Enter all open the desktop without page errors.
- `assets/studio/qa/v6-release-css.json`: the **54,507 decoded-byte** desktop
  stylesheet is absent initially and fetched on entry. Initial landing sheets
  are 55,867 and 19,978 decoded bytes; direct desktop bypass requests no GLBs.

Screenshots establish composition/layout; the separate performance audit below
is needed for cadence and idle-rendering claims. These checks do not constitute
manual screen-reader certification, field telemetry or a deployment.

### Fresh performance scope

The final build was measured after all functional browser jobs finished, with
preview tabs left on untouched posters and no Blender bake/render active.
Three Lighthouse 13.5.0 runs per preset give desktop **100/100/100/100** and
mobile **96/100/100/100** each time. Median LCP is **0.565 s / 2.705 s**,
respectively; mobile still misses the strict **< 2 s** target. There are no
Lighthouse runtime errors/warnings and no initial GLB requests. This is a local
lab result, not field telemetry or proof of universal device performance.

Native Chrome 155.0.8059.85 on Apple M4/ANGLE Metal samples three warm entries
each at DPR 1 and 2, with actual 1440 × 1000 and 2880 × 2000 drawing buffers.
Across 473 and 472 sampled rAF intervals, mean cadence is **16.666 ms**, maximum
**16.8 ms**, and none exceeds 25 ms. Paused-room and settled-desktop observations
each record **zero WebGL draws**; all six entries reach a fitted, ready desktop.
Actual downloaded model hashes match the v6 room and unchanged MacBook.
rAF cadence does not measure GPU execution or display presentation.

Evidence: `assets/studio/qa/v6-release-performance/20261022T072156Z/` (DPR 1 and
all six Lighthouse reports) and `20261022T072247Z/` (DPR 2). Exact measures,
methods and remaining optimization opportunities are in
[performance-strategy.md](performance-strategy.md#current-v6-production-audit--22-october-2026).

Remaining release decisions include final owner approval, domain/origin choice
and source/font/privacy review. No public deployment is authorized or performed
by this document. See [DEPLOYMENT-READINESS.md](DEPLOYMENT-READINESS.md) for the
release gates and [performance-strategy.md](performance-strategy.md) for methods
and appropriately scoped measurements once the fresh run completes.
