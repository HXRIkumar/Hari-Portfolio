# Hari's studio — local handoff

**Current handoff: [STUDIO-V6.md](STUDIO-V6.md), 22 October 2026.** The source is
`assets/studio/hari-studio-v6.blend`. The studio now has an architectural corner,
open archive shelving, a process board, rug, redesigned chair and detailed tools.
The large floor pot is replaced by a small shelf planter. Four DOM discoveries
include Process board and lead to real work/Notes; no game is present.
The desktop opens Start here, Finder has real views/Quick Look, and the contact
sheet stays within the room. Read STUDIO-V6 and performance-strategy for fresh
local verification and limits.
Follow `DEPLOYMENT-READINESS.md` for release checks. Previous sources survive;
no public deployment or push occurred. Every September section below is
historical, including its asset selection, feature list and test counts.

Current pass: premium Mac desktop / v2 office refinement, 26 September 2026.
Desktop features, v2 assets and local production checks are complete. Build
`HF8-QQlgfJ7dQNoeI34G5` generates 23 pages; typecheck, lint and diff checks pass.
Final results: 125/125 Chromium, 27/27 focused WebKit and 14/14 native refinement
checks; Lighthouse performance 100 desktop / 96 mobile. See
`STUDIO-REFINEMENT.md`. The earlier 109/18 and 100/95 figures are historical.

## Open it

- Main experience: `http://localhost:3001/`
- Direct desktop: `http://localhost:3001/os`
- Reading routes: `/work`, `/work/<project-slug>`, `/contact`

The local preview uses `npm run start -- --port 3001` after `npm run build`.
It is running at the links above at handoff; no public deployment was performed.
For source editing, stop the production server first and use
`npm run dev -- --port 3001`. Do not build while a development server is writing
to the same `.next` directory.

## What changed

The homepage is a photo-free, Blender-authored office. Its immediate poster is
captured from the real WebGL renderer, so the still-to-3D handoff keeps the same
composition and lighting; the v2 runtime capture is complete. First
pointer movement or entry intent prepares the room. Automatic/manual camera
controls, an ambient pause and a closer MacBook hover preview precede entry.
Entry opens the laptop and moves the camera into its screen. The animation uses
elapsed time, not a frame count. The screen then becomes normal interactive DOM.

The macOS-inspired desktop includes About, Projects and case studies, Experience,
a public profile/Résumé app, Contact, Terminal, This Mac, Settings and Arcade.
It begins with the owner's graphite wallpaper and no open window. A six-app dock
and smaller file icons replace the oversized first-pass desktop. Windows support
stacking, dragging, keyboard movement, close/minimize/restore/maximize, and
state-preserving minimization. Spotlight supports Command/Ctrl K, arrow keys and
focus trapping. Settings persists three wallpaper choices, appearance, dock size,
reduced transparency and the existing brightness setting in a validated,
storage-error-safe schema. Arcade is a keyboard/touch 2048 game with reset and
saved best score; its board stays fully visible on the checked 320 × 568 layout.
Both new apps are dynamically loaded on opening. Terminal has bounded
portfolio commands, completion and history; it never executes system commands.

The direct desktop bypasses WebGL. Phones, reduced-motion, Save-Data, low-resource
devices and graphics failures retain the full DOM content path. The canonical
project routes and full-screen screenshot lightbox remain available.

## Editable assets

- `assets/studio/hari-studio-v2.blend`: current editable scene; the original
  `hari-studio.blend` is preserved. Furniture and animated laptop stay editable.
- `public/models/studio/hari-office-v2.glb`: 1,975,684-byte room with new 4096 px
  daylight bake, improved plant spacing and preserved source topology.
- `public/models/studio/ground-shadow-v2.webp`: separate denoised area-light
  shadow catcher, rendered at 1536 px / 256 samples, feathered and integrated in
  place of ContactShadows; 134,398 bytes.
- `public/posters/office-v2.webp` / `office-small-v2.webp`: final runtime captures
  compressed to 22,632 / 8,088 bytes; the retained v1 posters are not used here.
- `public/wallpapers/graphite.jpg`: exact unchanged 736 × 478 owner-supplied JPEG.
- `public/models/macbook-opt.glb`: existing optimized, articulated laptop.
- `scripts/studio/`: source preparation, Blender reconstruction/finishing/baking,
  geometry-preserving atlas compression, poster capture and browser audits.
- `docs/STUDIO-SOURCES.md` and `docs/licenses/`: source records and notices.

The furniture was adapted, not claimed as entirely original topology. Public UI
and personal content belong to Hari's portfolio. Private permission screenshots
were not copied into the project. A pre-change working-copy archive is retained
outside the repo in `/Users/hari/.local/share/portfolio-references/`.

## Before any public release

No push or deployment was performed. Preserve unrelated modified/untracked work
when preparing a commit. Run the verification commands in `DEPLOYMENT.md`, review
the current reports in `STATUS.md` and `performance-strategy.md`, and use the
correct production origin. Update/version stable asset URLs if retaining the
one-year immutable cache headers. The Résumé app requests the current résumé by
email; the old placeholder PDF is not presented as a finished download. Employer
and client details remain anonymized.

Browser checks are automated checks, not a claim of universal device performance,
manual screen-reader certification or on-platform deployment verification.
The current mobile simulated LCP is 2.705 s, above the strict < 2 s target;
best-practices is 96 due to local analytics 404s. Native Apple M4 Metal scene
audits at actual DPR 1/2 have steady warm callback cadence (mean 16.666 ms,
maximum 16.8 ms), zero paused-room/desktop draws and zero page errors. Their
scope and full report paths are in `performance-strategy.md`.
