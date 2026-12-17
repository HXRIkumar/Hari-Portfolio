# Architecture

**22 October 2026, v6:** current additions/asset pipeline are in `STUDIO-V6.md`.
`DeskGuide` supplies accessible DOM discovery panels and projected DOM markers;
OfficeScene owns finite focus moves through refs. Field notes replaces Arcade.
The source is `hari-studio-v6.blend`; room, ground shadow and posters are v6.
The open architectural corner has exposed archive shelving and a meaningful
Process board discovery. The animated MacBook, DOM handoff and intent-only
graphics gate are unchanged. Enter works from the body, main content and room
focus, without overriding editable fields or interactive controls.
September measurement claims below are historical, not current QA evidence.

System overview for **Hari K — Studio / Hari OS**, updated 26 September 2026 from
the implementation. Read `3d-model-analysis.md` before changing the MacBook hinge,
and `STUDIO-SOURCES.md` before replacing or re-exporting the room assets.

This supersedes the September client-homepage / optional-cinematic architecture.
The latest Mac desktop / v2 office refinement and assets are implemented and
locally production-verified. `STUDIO-REFINEMENT.md` describes that pass.
`STATUS.md` and `performance-strategy.md` distinguish its 125/27 browser-suite,
14 native-check and current performance evidence from retained earlier builds.
Local checks do not establish every device or a public deployment.

---

## 1. The public experience

The homepage is a quiet, photo-free office: an ash desk, petrol chair, plant,
notebooks, curved lamp and MacBook. A rendered poster paints before WebGL. Pressing
Enter, clicking the entry button, or clicking the laptop starts a camera move and
lid opening. A brief terminal-style status overlay introduces the workspace. The
camera settles perpendicular to the screen and a real DOM desktop takes over.
The desktop begins with **Start here**, a work-first introduction with PulsePoll
and RetailIQ evidence. Explicit discovery entry can instead open Notes or
Projects. Finder supports search/filter, gallery/list, sorting and native-modal
Quick Look. Settings and Field notes are dynamically loaded apps.

The studio footer opens `StudioContactDialog` in place, with native modal focus
containment, background inertness and focus return. `ContactExperience` is shared
by that lazy-loaded sheet, the desktop Contact app and the SSR `/contact` route.
Draft text is component-memory-only; its mailto link delegates review/sending to
the visitor's mail app. There is no submission backend or contact persistence.

| Route | Purpose |
|---|---|
| `/` | Main studio entrance and interactive desktop |
| `/workspace` | Alternate entry into the same studio, `noindex` |
| `/os` | Direct, expanded DOM desktop, `noindex`; bypasses the scene |
| `/work`, `/work/[slug]` | Crawlable project index and full case studies |
| `/contact` | Public contact route |
| `/demo/contentops` | Existing interactive ContentOps demonstration |

The project content remains available through ordinary routes without the
cinematic. The studio's “Open desktop” control bypasses camera travel. Phones,
reduced-motion, Save-Data, low-resource and no-WebGL clients use the same DOM
desktop after entry, without loading the 3D scene.

**The interface is never a Three.js texture.** The screen overlay is ordinary
React DOM, positioned with the projected screen rectangle and optionally expanded
to fill the viewport. The new studio does not use Drei `<Html transform>` for its
desktop or boot overlay. The old scroll cinematic remains isolated from public
entry routes and is retained for development/calibration only.

---

## 2. Rendering strategy (what runs where)

Next.js 15 App Router. Default to **Server Components**; drop to client only at the edges
that need interactivity, WebGL, or browser APIs.

| Layer | Strategy | Rationale |
|---|---|---|
| Studio route page | **SSG / Server Component wrapper** around `StudioExperience` | Metadata and route identity stay server-side; poster and introduction render without a canvas. |
| Project and contact content | **SSG from the typed content layer** | SEO + a11y + instant first paint. |
| Office canvas | **Client-only, `dynamic(..., { ssr: false })`** | Loaded after the capability gate on first studio pointer movement or entry intent; no automatic startup timer. |
| Mac desktop | **Client component**, real DOM | Window lifecycle, menus, search and app state remain independent of WebGL. |
| Settings / Field notes | **Conditional dynamic imports** | App-specific code is requested when the app is opened; no new third-party dependency. |
| Global document chrome | **Server-rendered children of a small client `RouteChrome` wrapper** | Hidden on `/`, `/workspace`, `/os`; retained on document routes. |

`RootLayout` keeps the skip link, a focusable `<main id="main">`, metadata,
structured data, font setup and existing analytics. Each studio route has a single
screen-reader heading. Desktop apps use the same `profile` and `projects` data as
canonical routes; a window's local state does not change the canonical URL.
The direct `/os` route does not request the room poster or run the WebGL
capability probe. The home poster is the initial visual until entry intent warms
the actual scene; merely reading the page does not mount the canvas.
Legacy `/research` and `/experience` URLs redirect home, and `/resume` redirects to
contact. AI and dynamic GitHub services below remain future designs, not live
features.

---

## 3. State boundaries

| Owner | State |
|---|---|
| `StudioExperience` | Discrete `office → entering → desktop` phase; loading/ready/error; expanded/fitted display; automatic/manual and pause controls |
| `OfficeScene` refs | Transition progress, orbital/drag/hover values, scratch vectors and camera/lid transforms |
| `desktopReducer` in `desktop-model.ts` | Ordered window instances, active stacking, close/minimize/restore/show-desktop |
| `MacDesktop` local state | Open menus, Spotlight, validated preferences, clock and announcements; no initial window |
| `WindowFrame` refs/local state | Bounded drag position; maximized/sidebar flags; entrance animation lifecycle |
| Individual apps | Project search/filter, contact copy status, terminal command/output |
| `desktop-preferences.ts` | Versioned localStorage schema for wallpaper, appearance, dock size, transparency and brightness; safe fallback on storage errors |
| `FieldNotesApp` | Searchable engineering notes, selected article and mobile index/reader navigation; no game |
| `usePrefsStore` | Existing reduced-motion preference bridge; no per-frame data |

Opening an existing window restores and raises the same instance; minimizing
preserves its local content state. Closing removes it. The studio does not use a
global window store. `useSceneStore` and the old cinematic progress objects belong
to retained legacy components; neither drives the new studio. There is no
`useWorkspaceStore` or `useAssistantStore` implementation in this repository.

---

## 4. The 3D ↔ React DOM boundary

This is the highest-risk seam. Rules:

1. `MacbookHandle` exposes `setLid`, `setScreenPower`, `root`, `screenAnchor`
   and `screenSize` plus independent `glassSize`. `OfficeScene` uses those
   imperative controls in `useFrame`.
2. R3F owns camera/lid progress. Scratch vectors and quaternions are reused;
   transforms never pass through React state each frame.
3. Near the end of camera travel, the four screen corners are projected to viewport
   coordinates. CSS properties `--screen-x/y/w/h` position the DOM display.
   Independent glass-corner data attributes let runtime QA compare the overlay
   against the actual full glass. Current per-side insets are 0.008 / 0.014,
   so the intended display coverage is 98.4% width / 97.2% height.
4. Completion emits `onEntered` once, moving React to the `desktop` phase. The
   camera is perpendicular to the screen before the desktop becomes interactive.
5. Expand changes DOM layout. Return to room reverses the scene transition and
   restores focus to the entry button. On `/os`, return navigates home.
6. A canvas error/context loss switches to the direct desktop. A 14-second entry
   timeout also provides an escape if loading cannot complete.

```text
Enter button / Enter key / laptop click
  → StudioExperience: phase = entering
  → OfficeScene refs + useFrame: camera + hinge + screen power
  → project screen corners to CSS variables
  → onEntered: phase = desktop
  → MacDesktop: interactive DOM, optionally expanded
```

---

## 5. Animation ownership (preventing the multi-library brawl)

The studio transition is event-driven, not scroll-scrubbed. It has one R3F motion
clock; Anime.js animates only discrete desktop window entrances using the browser's
Web Animations API. Global providers do not start Lenis or GSAP.

| Concern | Owner | Notes |
|---|---|---|
| Public page scroll | **Browser native scroll** | No global animation download or custom scroll ownership |
| Room → screen and reverse | **R3F `useFrame`** | Demand rendering, ref progress and imperative MacBook controls |
| Awake office orbit, manual camera, hover and steam | **The same R3F clock** | Active automatic motion deliberately invalidates frames; Pause stops ambient work; settled desktop is static |
| Window entrance | **Anime.js `waapi.animate`** | Short opacity/translation/scale transition, cancelled on unmount, omitted under reduced motion |
| Dragging | **Pointer capture + refs** | CSS position variables; arrow-key alternative on title buttons |
| Menus, dock and display layout | **CSS / discrete React state** | No custom scroll ownership |
| Old cinematic harness | **Legacy components only** | Its scroll clock is not mounted by `/`, `/workspace` or `/os` |

Timing details live in `animation-plan.md`. The appearance and motion of a desktop
window must not drive the camera or restart its render loop.

---

## 6. AI Assistant — provider-swappable, mock-first

> **NOT BUILT. This entire section is a design, not a description of the repo.**
> There is no `src/lib/ai/`, no `app/api/assistant/`, no chat UI and no `AI_PROVIDER`
> env var — nothing below exists in code. The table further down calling the `mock`
> provider "**Implemented**" is wrong and is corrected there. Keep the section as the
> design of record for a future phase; do not read it as a feature list.

Goal: ship a fully functional **offline mock** today; flip to real LLM/RAG via config
later with zero component changes.

### Interfaces (the contract)

```ts
// src/lib/ai/types.ts
export interface ChatProvider {
  /** Streamed assistant turn. Yields text deltas and tool-call intents. */
  send(input: ChatRequest): AsyncIterable<ChatEvent>
}
export interface Retriever {
  /** RAG step: return top-k content chunks for a query. */
  retrieve(query: string, k?: number): Promise<RetrievedChunk[]>
}
export type ChatEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool'; call: AssistantToolCall }  // e.g. navigate({ section, slug })
  | { type: 'done' }
export interface AssistantToolCall {
  name: 'navigate' | 'openResume' | 'showProject' | 'scrollTo'
  args: Record<string, string>
}
```

### Providers (would be selected by an `AI_PROVIDER` env var — not currently read anywhere)

| Provider | Status now | Swap effort |
|---|---|---|
| `mock` | **Not implemented.** Planned: intent matching + retrieval over the typed content; deterministic, offline, streams token-by-token for feel | write it |
| `openai` | Not implemented | implement `send()` against Responses API + tool-calling |
| `gemini` | Not implemented | implement `send()` |
| `langgraph` | Not implemented | for an agentic RAG graph |

`AI_PROVIDER` was removed from `.env.example` in the dead-code pass: an env var no code
reads is a promise the repo does not keep. Re-add it in the same commit that reads it.

### RAG pipeline (designed; mock-backed)

```
content (typed) → chunker → embeddings → vector index → retriever → LLM → response+tools
                                   │
                          MOCK: in-memory cosine over a small precomputed
                          embedding table (or keyword/intent fallback). No
                          network, no keys, fully functional.
```

We deliberately **do not** stand up a real vector DB for ~20–40 content chunks — that's
theater. The `Retriever` interface makes a real pgvector/Pinecone/LanceDB swap a one-file
change, documented at `src/lib/ai/retriever.ts` ("SWAP POINT" comment).

### The tool/action layer (navigation, the differentiator)

The assistant can *do*, not just *say*. When the model emits a `navigate` tool call, the
client's assistant runtime dispatches it to `useWorkspaceStore`, which performs a real soft
navigation (and, if the cinematic is mounted, nudges the camera). Tool calls are validated
against a Zod schema before execution; unknown/invalid calls are dropped, never executed.
Keys are never in the client; inference goes through `app/api/assistant/route.ts`.

---

## 7. GitHub integration (designed; the mock was written, then deleted)

> **NOT IN THE REPO.** `src/lib/github/source.ts` and `src/content/github.mock.ts` did
> exist — a `GitHubSource` interface, a `MockGitHubSource` with typed fixtures, and a
> documented REST swap point. `getGitHubSource()` had **zero call sites**: no panel, route
> or component ever consumed it, and no UI for it was ever designed. An interface with a
> mock and no consumer is more expensive than nothing — a reader has to work out that it
> is unused, and it reads as architecture theatre. All of it was deleted, along with the
> `Repo` / `ActivityEvent` / `WorkItem` types and the `GITHUB_SOURCE` env var. The design
> below is kept as the shape to rebuild if a repos panel is ever actually designed.

```ts
// former src/lib/github/source.ts — recover with `git show <pre-deletion>:<path>`
export interface GitHubSource {
  recentRepos(): Promise<Repo[]>
  recentActivity(): Promise<ActivityEvent[]>
  currentWork(): Promise<WorkItem[]>
}
```

Rebuilding it needs three things this repo does not have: a `GITHUB_TOKEN`, a designed
UI, and a decision about caching/rate limits. Build the consumer first, then the source.

---

## 8. Data flow summary

```
typed content (src/content/*.ts)
   ├─> SSG project/contact/demo routes
   ├─> DesktopApps and Spotlight project search
   └─> JSON-LD structured data

Blender v2 source → hari-office-v2.glb + final shadow/poster outputs
pointer/entry intent → StudioExperience → OfficeScene refs/useFrame → Macbook
desktop actions → desktopReducer → windows and app content
Settings → validated browser preferences → desktop CSS attributes/variables
Arcade actions → pure move model → local board/score + best-score storage
```

One content layer feeds the site and OS project records. Proposed AI consumers
above are not part of this implemented data flow. Project limits, public-safe
employer descriptions and source links remain attached to the existing content.

---

## 9. Cross-cutting

- **Error boundary** around the office canvas; failure opens the DOM desktop.
- **Suspense** around GLB loading, with the rendered poster underneath.
- **Strict TS, no `any`.** Typed window actions and content; the future AI contracts
  above are designs rather than shipped API types.
- **Env-driven config** (*planned*: `AI_PROVIDER`, `GITHUB_TOKEN`, model ids) — never
  hardcoded. Today the only vars any code reads are `NEXT_PUBLIC_SITE_URL`,
  `NEXT_PUBLIC_CLARITY_ID` and Vercel's own `VERCEL_*`; `.env.example` lists exactly those.
- **Capability gating:** `useCanRender3D` decides before mounting the scene. There is
  no live `NEXT_PUBLIC_ENABLE_3D` feature flag. `/os` is the explicit no-scene route.
- **Accessibility:** inactive intro/desktop layers are `inert`; window actions have
  labels and focus restoration; Spotlight uses a focus trap; the global skip link
  remains available. Current automated/manual verification must establish the
  complete behavior before release.
- **Provenance:** the current editable scene is `assets/studio/hari-studio-v2.blend`
  with the original `hari-studio.blend` preserved;
  source records and retained notices are in `STUDIO-SOURCES.md` and `docs/licenses/`.
  The public “This Mac” app presents Hari's workspace identity.
