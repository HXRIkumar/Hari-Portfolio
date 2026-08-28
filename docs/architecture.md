# Architecture

System overview for **Hari K — Portfolio OS**. Read `3d-model-analysis.md` first; it
constrains several decisions here.

---

## 1. The core idea, stated precisely

The site is a single narrative scroll that boots a 3D MacBook into a **real, DOM-based
"portfolio OS."** Two distinct experiences share one content layer:

1. **The cinematic** — a scroll-driven WebGL sequence: a closed laptop rises, opens,
   powers on, and boots. This is *enhancement*. It ships only where it can hold 60fps.
2. **The workspace** — the actual portfolio (About / Projects / Research / Resume /
   Experience / Contact). This is **real, routable, crawlable DOM**. It is the *product*.

> **Hard rule (from the spec, and we agree):** UI is never rendered into a Three.js
> texture. The laptop is a shell; the app is real DOM.

### Where we push back on the spec — and what we do instead

The spec says the workspace is "a real React interface projected via Drei `<Html transform>`
onto the screen mesh," and calls it mandatory. **We honor the *intent* (real DOM, not a
texture) but reject `<Html transform>` as the host for the full interactive app.** Reasons:

- `<Html transform>` (CSS3D) does **not clip to the canvas**, has z-fighting/occlusion
  bugs against WebGL, renders text blurrily at scale, and behaves poorly with nested
  scroll, focus traps, and complex pointer interaction.
- It is a measurable performance and accessibility liability for a multi-section app.

**Our model — "transform for the show, real layer for the work":**

| Phase | Screen host | Why |
|---|---|---|
| Boot sequence (≤1s) | `<Html transform>` glued to the glass | Sells the illusion: boot text literally on the tilted screen. Small, static, short-lived. |
| Interactive workspace | **Full-DOM overlay** pinned to the screen rectangle, camera locked head-on | Real DOM: crawlable, accessible, fast, deep-linkable. The 3D laptop frames it as a bezel on desktop. |

The handoff: when boot completes, the camera animates to a head-on framing of the screen,
the WebGL canvas dims/parks behind, and a `position: fixed` DOM workspace cross-fades in,
sized and positioned to the on-screen rectangle (via a measured screen-rect store). On
mobile there is no WebGL at all — the workspace is simply the page (see `performance-strategy.md`).

This is the senior call: it preserves the "projected on the screen" feeling during the
cinematic, but the thing users actually operate is robust real DOM. Documented so a future
maintainer doesn't "fix" it back into `transform`.

---

## 2. Rendering strategy (what runs where)

Next.js 15 App Router. Default to **Server Components**; drop to client only at the edges
that need interactivity, WebGL, or browser APIs.

| Layer | Strategy | Rationale |
|---|---|---|
| Landing hero (name, roles, tagline, CTAs) | **SSG / Server Component**, pure DOM | Fast LCP; no JS needed to paint the most important text. Role-switcher is a tiny client island. |
| All workspace section **content** (About/Projects/Research/Resume/Experience/Contact) | **SSG from the typed content layer**, server-rendered into real routes | SEO + a11y + instant first paint. The "OS" is progressive enhancement over these pages. |
| MacBook canvas + scroll cinematic | **Client-only, dynamically imported, lazy on viewport/idle** | WebGL needs the browser; must not block LCP or ship to phones. |
| AI assistant ("Ask Hari AI") | **Client island**, persistent, global state | Needs to survive route changes; talks to a server route handler for inference. |
| Inference / RAG / GitHub data | **Route Handlers (`app/api/*`) — server** | Keeps keys server-side; swappable providers (§6). |

**Routes vs in-canvas state.** Every workspace section is a real route
(`/`, `/work/[slug]`, `/research`, `/resume`, `/experience`, `/contact`, plus `/about`
content on `/`). The "OS" feeling — instant section switching with no reload — is achieved
with App-Router **soft navigation** + a client `workspaceStore` that mirrors the active
section for the in-canvas chrome. URLs stay canonical and shareable; the 3D never owns
navigation truth. If JS/WebGL fails, the routes still resolve to full content.

---

## 3. State management boundaries (Zustand)

Four small, single-responsibility stores. **Nothing global re-renders on scroll.**

| Store | Owns | Notably does NOT own |
|---|---|---|
| `useSceneStore` | WebGL lifecycle: `canvasMounted`, `quality` ('high'\|'low'\|'off'), `isVisible`, `bootPhase` ('idle'\|'rising'\|'opening'\|'powering'\|'booting'\|'ready'), measured `screenRect` | per-frame transforms (those live in refs) |
| `useWorkspaceStore` | Active section, last-focused element per section, "OS chrome" state (which window/tab), deep-link sync | DOM content (that's SSG/routes) |
| `useAssistantStore` | Chat: `isOpen`, `messages`, `status` ('idle'\|'thinking'\|'streaming'), pending tool calls, queued navigation actions | the laptop (it dispatches *intents*, not transforms) |
| `usePrefsStore` | `prefersReducedMotion`, `theme`, `soundEnabled`, persisted to `localStorage` | anything server-derived |

**The scroll value is not in any store.** ScrollTrigger writes the cinematic progress to a
plain ref / object that `useFrame` reads. Putting scroll progress in Zustand would re-render
React 60×/s — explicitly forbidden (see §5).

---

## 4. The 3D ↔ React DOM boundary

This is the highest-risk seam. Rules:

1. **Imperative, not reactive, for motion.** The `<Macbook>` component exposes a
   `MacbookHandle` (`setLid`, `setScreenPower`, `group`) via `useImperativeHandle`. The
   scroll timeline calls these every frame. React state is never touched per-frame.
2. **`useFrame` reads refs, never store selectors that change each frame.** Camera lerps
   toward target vectors stored in refs; ScrollTrigger updates those targets.
3. **State crosses the boundary only at discrete events**: `bootPhase` changes, section
   changes, "ready" handoff, quality downgrade. These are infrequent and may re-render.
4. **DOM → 3D**: the workspace measures its on-screen rectangle (ResizeObserver) and writes
   `screenRect` to `useSceneStore` so the camera can frame it precisely. Infrequent.
5. **3D → DOM**: when `bootPhase === 'ready'`, the cinematic emits one event; the DOM
   workspace mounts/fades. One-way, one-time per session.

```
 Lenis (smooth scroll)
   └─> GSAP ScrollTrigger (the cinematic timeline; owns scroll→progress)
         └─> writes target refs (camera pos/target, lidT, powerT)   [no React render]
               └─> useFrame: lerp current→target, call macbook.setLid/setScreenPower
         └─> at thresholds: setBootPhase(...) in useSceneStore        [rare React render]
                                   └─> DOM workspace reacts (mount/fade/route)
```

Framer Motion is confined to **discrete DOM transitions** (section enter/exit, hover,
modal, assistant panel). It must never animate scroll-linked 3D — that's GSAP+useFrame.

---

## 5. Animation ownership (preventing the multi-library brawl)

We run Lenis + GSAP/ScrollTrigger + Framer Motion + R3F's render loop. Overlapping RAF
loops are the classic source of jank. Strict division:

| Concern | Owner | Notes |
|---|---|---|
| Smooth scroll | **Lenis** | One source of scroll truth |
| Scroll → cinematic timeline | **GSAP ScrollTrigger** | `ScrollTrigger.scrollerProxy` wired to Lenis; `gsap.ticker` drives Lenis RAF so there's **one** clock |
| Per-frame 3D interpolation | **R3F `useFrame`** | reads refs set by ScrollTrigger; does the lerps |
| Discrete DOM micro-interactions | **Framer Motion** | mount/unmount, hover, section crossfade |
| Boot text reveal | **GSAP timeline** (or FM) inside the `<Html>` boot | short, self-contained |

Single ticker rule: `lenis.on('scroll', ScrollTrigger.update)` and drive Lenis from
`gsap.ticker` so Lenis, GSAP, and R3F don't each spin their own loop out of phase.
Full timeline in `animation-plan.md`.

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
   ├─> SSG pages (real routes, crawlable)          ← source of truth for SEO/a11y
   ├─> workspace UI (client, hydrated from same data)
   ├─> RAG retriever (mock embeddings/index)        ← assistant grounding
   └─> JSON-LD structured data (seo-strategy.md)

scroll (Lenis) → ScrollTrigger → refs → useFrame → <Macbook> imperative API
assistant → tool calls → workspaceStore → soft nav + camera nudge
```

One content layer feeds pages, the OS UI, the AI, and structured data. No duplicated truth.

---

## 9. Cross-cutting

- **Error boundaries** around the Canvas (WebGL context loss → poster fallback), the
  assistant (inference failure → graceful message), and each lazy workspace section.
- **Suspense** boundaries: Canvas + GLB, each route segment, assistant.
- **Strict TS, no `any`.** Content, AI events, tool calls, and the GLTF result are all typed.
- **Env-driven config** (*planned*: `AI_PROVIDER`, `GITHUB_TOKEN`, model ids) — never
  hardcoded. Today the only vars any code reads are `NEXT_PUBLIC_SITE_URL`,
  `NEXT_PUBLIC_CLARITY_ID` and Vercel's own `VERCEL_*`; `.env.example` lists exactly those.
- **Feature flags** (*`NEXT_PUBLIC_ENABLE_3D` was never read by any code and has been
  removed*; the live gate is the `useCanRender3D` capability check) so the cinematic can be
  killed instantly without code changes if a regression ships.
