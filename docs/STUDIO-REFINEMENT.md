# Studio refinement — 26 September 2026

## Scope and verification boundary

This pass follows the owner's request for a more convincing, restrained Mac-like
desktop and a more carefully framed office. It builds on the completed first
studio pass, not on the earlier portrait-led homepage. The owner supplied the
graphite wallpaper and requested functional preferences and a small playable game.

**Current status: implementation, v2 assets and local production verification
are complete.** Build `HF8-QQlgfJ7dQNoeI34G5` generates 23 pages; typecheck,
lint and diff checks pass. The final source passes 125/125 Chromium, 27/27
focused WebKit and 14/14 native-Chrome refinement checks. Current Lighthouse
performance is 100 desktop / 96 mobile; remaining limits are recorded below.
The earlier 109 Chromium / 18 WebKit passes and Lighthouse 100 desktop / 95 mobile
scores describe the pre-refinement build. They must not be reused as measurements
of the new animated office, model, wallpaper, app chunks or camera handoff.

## Desktop outcomes

- The desktop opens with no application window. The supplied graphite wallpaper,
  menubar, files and a compact dock are the first view; About is opened by choice.
- The dock has six launchers: About, Projects, Contact, Terminal, Arcade and
  Settings. Its default icon size is 40 px. Desktop file icons are also 40 px;
  responsive clamps keep the small-phone dock usable. Mobile dock hit targets
  remain at least 36 × 36 px independently of the rendered icon size.
- All nine apps remain available through appropriate sidebar/menu/search paths.
  This Mac stays in the workspace menu; Experience and Résumé are not lost when
  their icons are removed from the default dock.
- Window chrome and sidebars are translucent; readable content surfaces stay
  nearly opaque. Light/dark appearance does not replace the chosen wallpaper.
- Settings and Arcade load through separate dynamic imports only when opened.
  No dependency was added for either feature.
- Spotlight arrow selection belongs to its search input; tabbing to a result
  synchronizes the selected/Enter target and announces selection. Escape or
  Command/Ctrl K restores the original opener, with Search as a fallback.
  Non-navigation menu actions restore their trigger; app-opening actions keep
  focus at the destination instead of stealing it back to the menu.

### Settings and persistence

`desktop-preferences.ts` owns the small schema under
`hari-studio-preferences:v1`. It validates stored JSON and limits, restores the
older appearance/brightness values when available, and catches denied storage.
Preferences still work for the current visit when saving is unavailable.

| Preference | Choices / default |
|---|---|
| Wallpaper | Graphite (default), Aurora ribbons, Midnight blue |
| Appearance | Light (default), Dark |
| Dock size | 36–56 px in 4 px steps; default 40 |
| Reduce transparency | Off by default; solid chrome/menu surfaces when enabled |
| Brightness | Existing 65–100% desktop-only visual control; default 100 |

Root contracts: `data-wallpaper`, `data-reduced-transparency`, `.mac-night`,
`--dock-size` and `--desktop-brightness`. These change the simulated portfolio
desktop, not the visitor's operating system. No uploaded file or private system
setting is collected.

### Arcade

The 2048 game has a pure move/merge model, score, reset, a best score stored at
`hari-studio-2048-best:v1`, a win/continue state and a no-moves-left state. Focus
the board for arrow keys, or use the four labelled directional buttons. There
are no global game key listeners, external game services or extra dependencies.

The board sizes itself against its app-height container. In the checked
320 × 568 development view, the complete board is 197 px square with equal
39.5 px cells and all four 36 px touch controls visible; content scroll height
equals its 382 px viewport. The 390 × 844 and 1440 × 1000 checks also have no
internal overflow. These are targeted layout checks, not final production
performance or accessibility certification. Final mobile screenshots are
`assets/studio/qa/style-final-arcade-320.png` and `style-final-arcade-390.png`;
the desktop capture is `refine-arcade-1440-fixed.png` in the same directory.

## Office and camera outcomes

The composition has more breathing room, targeting the owner's reference framing
with the office occupying roughly 27–30% of the viewport rather than dominating
the hero. The surrounding identity is Hari's name, role and a clock explicitly
formatted for `Asia/Kolkata` (IST), not a large marketing headline.

On capable devices, the first pointer movement in the studio or an explicit entry
intent prepares the scene. There is no timer that downloads the GLBs for a page
left untouched. Reduced-motion/phone/Save-Data/no-WebGL paths and `/os` keep their
direct DOM route; the canonical work/contact pages remain independent of WebGL.

- **Automatic:** a slow sine-based orbit and subtle coffee steam share the R3F
  clock after the scene is awake. This intentionally requires active frames.
- **Manual / Explore:** pointer position, drag and arrow keys adjust the view;
  Home resets the manual offsets. Dragging suppresses an accidental laptop click.
- **Pause motion:** stops ambient orbit and steam. Explicit input and entry stay
  available; pausing is not a disable-all-interaction setting.
- **MacBook hover:** smoothly reduces the orbital radius by up to 40% and draws
  the look target toward the measured screen anchor. Leaving reverses the preview.
  The tween uses finite 1.25-second elapsed time with cubic-out easing, so paused
  hover does not keep rendering for many seconds on a slow/software renderer.
- **Entry:** the same nominal 2.6-second elapsed-time camera/lid transition leads
  to the fitted DOM desktop; the final screen stays still during interaction.

The refined display uses `insetX = 0.008` and `insetY = 0.014`, leaving 98.4% of
the measured glass width and 97.2% of its height for the screen. The earlier
0.045 / 0.05 settings left 91% / 90%. Runtime glass-corner projection is recorded
separately from the display rectangle so QA can catch a second inset or alignment
error against the actual loaded model, not only the constants.

## Versioned assets

| Asset | State / purpose |
|---|---|
| `public/wallpapers/graphite.jpg` | Exact supplied 736 × 478 JPEG; 19,621 bytes; unchanged copy of `/Users/hari/Downloads/_.jpeg` |
| `assets/studio/hari-studio-v2.blend` | Current editable refinement; the first `hari-studio.blend` remains preserved |
| `public/models/studio/hari-office-v2.glb` | Current room export: 1,975,684 bytes (1929.4 KiB / about 1.88 MiB) |
| `public/models/macbook-opt.glb` | Existing separate articulated laptop; not folded into the room bake |
| `public/models/studio/ground-shadow-v2.webp` | 134,398-byte denoised area-light shadow catcher, mapped onto an 18 × 18 ground plane |
| `public/posters/office-v2.webp`, `office-small-v2.webp` | Final runtime capture compressed to 22,632 / 8,088 bytes; 1600 / 800 px sources |

The v2 room uses a new 4096 px daylight atlas baked with 512 CPU samples and
improved plant spacing. The separate 1536 × 1536, denoised 256-sample GPU
shadow-catcher render replaces the one-frame ContactShadows pass. Its outer
18% alpha feather and 0.72 opacity blend into the infinite floor without a square
edge in the checked view. The v2 scene is restored/saved with its images packed,
and final runtime-matched posters are captured. Mobile uses a centered 52% crop
with width `min(235%, 150svh)` and a corresponding 235vw image source hint.
The original v1 scene/runtime assets remain available;
source topology and notices retain the provenance in `STUDIO-SOURCES.md`.

Wallpaper SHA-256:
`2722a2d9b631156f06a02f32ac714837ff5029727a6fdf58335d3ddced6c4633`.

## Final local validation

- Strict typecheck, lint, 23-page production build and diff check pass.
- Chromium: 125/125 in 2.5 minutes; focused WebKit: 27/27 in 47.1 seconds;
  no skips or failures. Coverage includes the new preferences/game, tiny-phone
  bounds, keyboard focus restoration and camera/fallback resource behavior.
- Native production refinement: 14/14, zero page errors, report at
  `assets/studio/qa/refinement-final/20260926T040653392787Z/report.json`.
  Independently measured display/glass coverage is 98.399% width and 97.198%
  height, with only 0.016 / 0.015 px center offset at 1440 × 1000.
- Isolated production Lighthouse: desktop 100/100/96/100, mobile 96/100/96/100
  (performance/accessibility/best-practices/SEO). LCP is 0.566 / 2.705 s.
- Native Apple M4 Metal audits use actual 1440 × 1000 and 2880 × 2000 drawing
  buffers for DPR 1/2. Each has three fitted entries around 2.63–2.65 s,
  473 rAF intervals averaging 16.666 ms, max 16.8 ms and none above 25 ms.
  Active office draws as intended; paused office and settled desktop show zero
  draws over approximately 1.5 s each. Both runs have zero page errors.

The performance harness now separates active-office draw activity, paused-room
idle, transition rAF cadence and settled-desktop idle. Automatic orbit is not an
idle failure. `--device-scale-factor` controls only its Playwright scene sample;
Lighthouse retains each preset's own emulation. Reports are
`assets/studio/qa/performance/20260926T040747Z/performance.json` (DPR 1 +
Lighthouse) and `20260926T040854Z/performance.json` (DPR 2).

The mobile simulated LCP still misses the < 2 s target; the actual local trace
observes the poster at 50 ms, so this is not evidence of a 2.7-second hydration
stall. Best-practices remains 96 due to local analytics 404s. These local,
automated checks do not establish universal 60 fps, manual screen-reader
certification, deployed field metrics, a public deployment or a CI result.
