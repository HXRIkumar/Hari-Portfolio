# Design System

**22 October 2026, v6:** current editable source is `hari-studio-v6.blend`.
The architectural corner, original desk tools, curved chair and spatial/material
decisions began in `STUDIO-V5.md`; `STUDIO-V6.md` records the current refinement.
Open oak shelving replaces the closed cabinet; a clipped-paper process board
replaces arbitrary diagram art. Start here shows real selected work on arrival.
Contact uses the room's cloud/ink palette and a tactile Mail-style sheet across
all three hosts. Native modal semantics and reduced-motion are required, not
optional visual details. The large terracotta floor planter is replaced
by a small chalk shelf vessel. Camera FOV is 31°; wall height, rug and shelving
establish the larger composition without moving the MacBook or its screen.
The field journal uses warm paper; Notes uses quiet amber accents and readable
light/dark surfaces. Glass remains around navigation, not over article text.
Arcade is removed. The v2 material table below records the earlier base palette.

Current Mac desktop / v2 office refinement, 26 September 2026. Local production
checks and their limits are recorded in `STUDIO-REFINEMENT.md`; earlier
screenshots/scores remain historical. Existing dark document routes remain a
secondary reading surface for case studies; contact now shares the studio palette.

## Point of view

A quiet personal studio in daylight. Visitors first see the room, then take a
seat at Hari's MacBook and explore a usable desktop. The office and interface
should feel cared for: warm furniture, restrained typography, soft glass, crisp
content and a small amount of playful detail. Hari's projects, experiments and
interests define the portfolio; it is broader than a freelance service page.

The public experience is photo-free. Use the `h.` wordmark, initials, personal
copy and project imagery for identity. The preserved portrait asset is not
rendered by portfolio components.

## Room materials

The editable Blender scene is `assets/studio/hari-studio-v2.blend`; the browser
loads the adapted furniture from `public/models/studio/hari-office-v2.glb`.
The original v1 scene is preserved. The office now occupies a smaller part of the
page (approximately 27–30% at the reference viewport), with more breathing room.
These finishes are assigned by `scripts/studio/restyle-blender.py`:

| Material | Color | Character |
|---|---|---|
| Ash veneer | `#cbb99b` | Warm, matte desk surface |
| Chalk aluminium | `#d8dedf` | Pale structural frame |
| Petrol upholstery | `#385363` | Quiet chair accent |
| Graphite steel | `#343e48` | Chair/lamp metal |
| Porcelain | `#e1e7e0` | Cup, planter and diffuser |
| Foliage | `#456b50` | Natural muted green |
| Stationery | `#f0ede5` | Warm paper |
| Navy notebook | `#3d5264` | Book and lamp shade |
| Mist felt | `#8b9da2` | MacBook desk mat |
| Cloud floor | `#e7ecee` | Continuous studio backdrop |

The chair is turned out from the desk; the plant is repositioned; the scene uses
a horizontal notebook stack and a curved desk lamp. The MacBook replaces the
reference's retro computer. The redesigned PBR finishes and daylight are baked
onto a duplicate room mesh in Blender. The browser renders that new atlas, not
the reference's original baked texture. This retains soft lighting while avoiding
a real-time furniture shadow pass. The MacBook remains separately lit and animated.
The refined bake uses a 4096 px atlas and improved plant separation. The floor
shadow comes from a separate 1536 px, 256-sample, denoised area-light
shadow-catcher render; it replaces the runtime ContactShadows approximation.

The first-paint poster is captured from the final runtime scene and compressed
to the versioned `office-v2.webp` / `office-small-v2.webp` sources. Matching the
live renderer avoids a color/lighting flash when the canvas replaces the still.
The mobile poster uses a 52% centered crop with width `min(235%, 150svh)`;
the image source hint accounts for its 235vw maximum width.

## Interface palette

Studio CSS is scoped under the studio/desktop classes. It does not replace the
existing document-route tokens in `app/globals.css`.

| Role | Direction |
|---|---|
| Studio canvas | Cloud `#edf1f5`, with the floor continuing into the scene |
| Primary type | Graphite `#1d2735` |
| Secondary type | Slate `#596576` |
| Glass/window surfaces | Near-white `#f7f9fc`, translucent chrome and fine borders |
| Focus/selected actions | Blue `#096ee8` |
| Warm accent | Paper `#f7e5cc`, warm neutral room finishes |
| Desktop wallpaper | Owner-supplied Graphite image by default; Aurora ribbons and Midnight blue remain choices |
| Dark appearance | A desktop option; preserve legibility and window hierarchy |

`public/wallpapers/graphite.jpg` is the supplied 736 × 478 JPEG copied unchanged,
not an independently generated substitute. Its dark material establishes the
desktop's character. The menubar/dock remain legible against it in either window
appearance. Default entry shows the wallpaper and file icons, with no open app.

These are design references, not a claim of measured contrast. Validate text,
focus rings, active controls and both appearances against WCAG AA before release.
The brightness control is a visual desktop setting, not a real device setting.

## Typography and hierarchy

| Role | Face and treatment |
|---|---|
| Studio wordmark / identity | Restrained display mark plus Hari's name and role; no oversized hero slogan |
| IST clock / camera help | Small native/system utility text |
| Window content / menus | Native `-apple-system`, BlinkMacSystemFont, Helvetica Neue, sans-serif stack; familiar OS density with readable body copy |
| Boot status / terminal / shortcuts | Geist Mono; short technical accents |

Fonts remain wired by `src/lib/fonts.ts`. Do not add a remote font request.
Satoshi's existing Fontshare license note remains applicable to broader commercial
deployment; Geist is installed through the package and self-hosted.

The studio has one screen-reader `h1`, using system UI so hidden text does not
fetch an additional display weight. The name/role/IST cluster carries the visible
identity instead of the old large invitation heading.
Window titles are headings; app content continues the hierarchy. The main entry
copy is intentionally short so the room remains the focal point.

## Desktop vocabulary

- **Menubar:** compact translucent strip, active app name, working File/View/Go/
  Help menus, search, clock and Control Center.
- **Windows:** pale content surfaces with soft depth, functional traffic lights,
  a draggable title button, optional sidebar and a slim status bar.
- **Dock:** tactile application icons, running indicators and restrained hover
  feedback. Six launchers, 40 px default icons, adjustable in Settings. Desktop
  file icons are also 40 px; both are much quieter than the first studio pass.
  Mobile dock hit targets stay at least 36 × 36 px even where icons shrink.
- **Spotlight:** centered search surface with clear query focus, arrow-key
  selection, Return to open and Escape to dismiss.
- **Terminal:** a small useful navigator with local commands. Boot text should
  convey progress without manufacturing build logs or pretending to run commands.
- **This Mac:** personal workspace identity. Keep implementation/provenance records
  in source documentation rather than adding them to the visitor's app flow.
- **Settings:** wallpaper, light/dark windows, dock size and reduced transparency.
  Preferences stay in the browser and failure to save does not disable controls.
- **Arcade:** a small 2048 game, not an external embed. A square board and touch
  controls stay together even in a 320 × 568 viewport. Use fixed, accessible blue
  for white-label action buttons rather than the light dark-mode accent token.

The familiar macOS layout is a web experience. Do not imply access to the visitor's
real files, Wi-Fi, battery or system settings.

## Spacing, imagery and responsive behavior

Use clear title/body/action grouping, generous room around the office, and denser
but legible spacing inside windows. The DOM desktop must respond to its fitted
MacBook size as well as the full viewport. On phones, the expanded desktop and
its content must remain operable without tiny desktop-only targets.

Project screenshots carry real product color. Reuse the shared gallery/lightbox,
keep source alt text, and retain visible placeholder badges where content declares
one. No stock headshot or personal portrait appears in the new route.

The existing global tokens still style public case-study pages: warm dark
surfaces, off-white text, subtle borders, Geist body and Satoshi display. Their
spacing and contrast should be checked when navigated to from the studio.

## Motion character

Room entry feels like taking a seat: one controlled camera move, weighted hinge,
screen power and a settled handoff. The awake room offers a slow automatic orbit
or bounded manual exploration; Pause stops ambient motion and coffee steam.
Hovering the MacBook gives a closer, screen-anchored preview. The interactive
desktop stays still inside its screen.

Window entrances use Anime.js WAAPI for a brief fade, small rise and scale.
Menus, dock feedback and expansion stay restrained. Reduced motion avoids the
scene and suppresses window entrance motion. See `animation-plan.md` for the
actual timing and ownership.

No decorative effect should compete with reading, move a target away from the
pointer, or leave keyboard focus on a hidden layer.
