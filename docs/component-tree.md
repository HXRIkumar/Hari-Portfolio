# Component Tree

**22 October 2026 v6 context:** `DeskGuide` / projected DOM markers sit beside the
room and feed one of four finite focus targets into OfficeScene: The MacBook,
Field journal, Selected work and Process board. The latter links an illustrative
Discover/Build/Refine study to real notes and case studies, not project architecture.
The room camera uses a 31° field of view. `FieldNotesApp` replaces
Arcade in the dock/app registry; its typed content is `src/content/field-notes.ts`.
Current candidate asset/implementation/verification record: `STUDIO-V6.md`.
Prior verification remains scoped to its identified build.
Server route wrappers pass `projectCount`. `MacDesktop` is dynamically loaded
on entry intent (SSR retained for `/os`) inside a dedicated error boundary with
usable loading/error links to canonical content.

Current source map for Hari's studio, updated 22 October 2026.
`S` means Server Component and `C` means Client Component. Earlier imagined
assistant, GitHub and section-routing trees have been superseded by this map.

## Application shell

```text
RootLayout (S)                              app/layout.tsx
├─ JsonLd (S)                               profile + website structured data
├─ Providers (C)                            reduced-motion preference bridge
│  ├─ SkipLinks (S)                         focusable main target
│  ├─ RouteChrome (C) → SiteHeader (S)       document routes only
│  ├─ main#main → route page
│  └─ RouteChrome (C) → SiteFooter (S)       document routes only
└─ existing analytics                       after-interactive integrations
```

`RouteChrome` takes server-rendered children and hides them on exactly `/`,
`/workspace`, `/os` and `/contact`. Contact supplies its own matching studio
navigation; other routes retain public navigation and social links.
Providers does not initialize Lenis or GSAP.

## Studio routes

```text
HomePage / WorkspacePage / DesktopPage (S)
└─ StudioExperience (C)                     phase, scene readiness, display expansion
   ├─ single screen-reader h1
   ├─ office poster                        responsive runtime-matched WebP, first paint
   ├─ ErrorBoundary
   │  └─ OfficeScene (C, dynamic ssr:false)  after capability gate
   ├─ studio identity + StudioClock         name/role/IST, entry, work/contact links
   ├─ camera controls                      automatic/manual, pause, keyboard help
   ├─ DeskGuide + projected DOM markers     four optional discoveries; keyboard/touch paths
   ├─ StudioContactDialog                  native modal; lazy shared ContactExperience
   ├─ terminal-style boot status           only during entering; skip control
   └─ screen display overlay
      └─ MacDesktop (C)                    mounted in desktop phase
```

`MacDesktop` begins with `StartHereApp` unless a discovery supplies `initialApp`.
`ProjectFinder` owns query/filter/Quick Look; view/sort state is shared with the
menu bar through typed `FinderPreferences`. `ContactExperience` is reused inside
Contact's desktop window and the server-rendered `/contact` route. Native Contact
and Quick Look dialogs share the small `modal-keyboard.ts` Tab-wrap helper.

`/` and `/workspace` use the same room entrance. `/os` passes
`initialDesktop` for immediate expanded DOM. The latter two routes are noindex.
The poster/direct-desktop branch serves devices excluded by `useCanRender3D`.
Canvas failure also opens that branch. Hidden intro/display layers are inert.

## Office and MacBook

```text
OfficeScene
└─ Canvas                                  demand rendering, bounded DPR
   └─ Suspense
      └─ Scene                             camera, transition refs, projected screen rect
         ├─ AdaptedOffice                  /models/studio/hari-office-v5.glb
         ├─ ambient + directional lights
         ├─ Environment + Lightformers     generated once
         ├─ ground-shadow plane            ground-shadow-v5.webp, no live shadow pass
         ├─ CoffeeSteam                    shared-frame ambient motion; pause-aware
         └─ Macbook                        /models/macbook-opt.glb
```

The room is exported separately from the animated laptop. Its editable source is
`assets/studio/hari-studio-v5.blend` with earlier versions preserved. The v5
scripts under `scripts/studio/` author the architectural corner, storage, rug,
chair additions, generic tools and abstract wall study alongside adapted
furniture. A separate duplicate receives the 4096 px daylight atlas; the web
export uses that atlas with an emissive/unlit material, while the source
collection stays editable. See `STUDIO-V5.md` for pipeline/verification status,
`STUDIO-SOURCES.md` for provenance and `3d-model-analysis.md` for the laptop.

`MacbookHandle` exposes `setLid`, `setScreenPower`, `root`, `screenAnchor`
and `screenSize` / `glassSize`. OfficeScene writes projected screen coordinates
directly to CSS variables on the DOM display and exposes independently projected
glass bounds for QA. No desktop UI is rasterized into the model. Camera, manual
offsets, hover and steam use the R3F loop; paused-room and desktop settle to idle.

## Desktop and apps

```text
MacDesktop (C)
├─ wallpaper and preferences               graphite default, guarded persisted schema
├─ desktop-interactive                     inert while Spotlight is open
│  ├─ menubar                              Workspace, File, View, Go, Help
│  ├─ Control Center                       light/dark appearance, brightness, show desktop
│  ├─ desktop files                        Projects / Résumé / Contact launchers
│  ├─ windows                              empty initially; desktopReducer ordered instances
│  │  └─ WindowFrame × open window
│  │     ├─ functional traffic lights      close / minimize / maximize
│  │     ├─ title button                   drag, arrow-key movement, double-click maximize
│  │     ├─ optional Favorites sidebar
│  │     └─ DesktopApp
│  └─ six-app dock                         default 40 px; open/restore/running indicators
├─ Spotlight                              project/app search; keyboard selection/focus trap
├─ short welcome overlay                   omitted quickly for reduced motion
└─ aria-live status                        opened / closed / minimized announcements
```

Window entrances use Anime.js `waapi.animate`. Bounded drag coordinates stay
in refs/CSS variables. Closing removes a window; minimizing keeps it mounted and
restoring raises the same instance. Apps are not iframes.

| App | Implementation and content |
|---|---|
| About Hari | Identity, project previews and actions into Projects/Contact |
| Projects | Typed projects, search/filter, status labels, project windows |
| Project detail | Shared project record, screenshots/gallery, evidence, limits and canonical case-study link |
| Experience | Existing public-safe delivery narrative and selected technologies |
| Résumé | Public profile built from typed data; requests the latest résumé by email |
| Contact | Typed public email/socials, clipboard action and status |
| Terminal | Bounded local commands: help, whoami, ls, projects, contact, open, clear |
| This Mac | Hari's workspace identity and navigation hints |
| Settings (dynamic) | Wallpaper, appearance, dock size and transparency; versioned preferences |
| Field notes (dynamic) | Six typed engineering readings with links to canonical project evidence |

The internal `credits` app ID is retained for compatibility; its public label is
“This Mac.” Source and license records live in documentation, not in the public
app. The terminal is a portfolio navigator, not a shell or a remote command API.
Its local app commands/completion also cover Settings and Field notes. Desktop
preferences are persisted; no game is part of the current app registry.

## Canonical document routes

```text
/work (S)
└─ ProjectCard × projects
/work/[slug] (S)
└─ ProjectCaseStudy
   ├─ project copy, evidence, actions and limitations
   └─ ProjectGallery → ImageLightbox (C)
/contact (S)
└─ TerminalContact                         ordinary public contact UI
/demo/contentops (S + client islands)
└─ existing ContentOps interactive demo
```

Typed content stays in `src/content/`. Canonical routes render independently of
the studio; the desktop reads the same records instead of inventing a separate
project list. ProjectGallery's shared full-screen lightbox escapes the MacBook
screen container through its existing portal.

## Retained and future code

- `HomeExperience`, `WorkspaceBrowser`, `CinematicSection`, `SceneRoot`,
  `ExperienceScene` and the cinematic progress utilities are retained legacy
  work; they no longer serve the public home/workspace routes.
- `/dev/cinematic`, `/dev/inspect` and `/dev/poster` retain the isolated
  calibration/inspection route family and remain noindex.
- Legacy `LandingHero` and `ClientPortfolioHome` are not the entry route.
  Their portrait renderings were removed; the user's image asset is preserved.
- `usePrefsStore` and `useSceneStore` exist. The studio window reducer is local.
  Proposed assistant/workspace stores are not implemented.
- No Ask Hari AI UI, RAG handler or live GitHub activity integration is built.
  Their future contracts remain explicitly marked as designs in `architecture.md`.

This tree records source responsibilities. Current browser, accessibility and
build results must be recorded separately after validation.
