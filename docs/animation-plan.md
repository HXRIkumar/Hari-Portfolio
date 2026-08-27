# Animation Plan

The scroll choreography as a timeline. All values derive from the measured model
(`3d-model-analysis.md`) and the ownership rules in `architecture.md` §5. **Every motion is
scroll-linked** (Lenis → ScrollTrigger → refs → `useFrame`), except discrete DOM
micro-interactions (Framer Motion) and the boot text reveal.

Design intent: **Apple-keynote calm.** Restraint reads as senior. No overshoot unless
named. No bounce. Nothing "demo reel."

---

## 1. Easing & timing tokens (standardize on these)

CSS custom properties + GSAP equivalents live in one place (`src/lib/motion/tokens.ts`).

| Token | cubic-bezier | GSAP | Use |
|---|---|---|---|
| `ease-cinematic` | `0.83, 0, 0.17, 1` (in-out quint) | `power4.inOut` | the big lid/camera moves |
| `ease-out-expo` | `0.16, 1, 0.3, 1` | `expo.out` | entrances, screen power-on |
| `ease-standard` | `0.4, 0, 0.2, 1` | `power2.inOut` | UI state changes |
| `ease-out-soft` | `0.22, 1, 0.36, 1` | `power3.out` | reveals, hovers |

| Duration token | ms | Use |
|---|---|---|
| `dur-micro` | 120 | hover, press |
| `dur-short` | 200 | toggles, chips |
| `dur-medium` | 320 | section crossfade, panel open |
| `dur-long` | 560 | emphasis reveals |
| cinematic | *scroll-bound* | the MacBook sequence has no fixed ms — it's mapped to scroll distance (~2.4× viewport height of pinned scroll) |

**Lerp factors** (for `useFrame` smoothing toward scroll targets): camera `0.08`, lid `0.1`,
power `0.12`. Frame-rate-independent: `lerp(cur, target, 1 - Math.pow(1 - k, dt * 60))`.

---

## 2. The setup (one clock, no brawl)

```ts
// Lenis owns scroll; GSAP owns the timeline; one ticker drives both.
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
gsap.ticker.add((t) => lenis.raf(t * 1000))
gsap.ticker.lagSmoothing(0)
lenis.on('scroll', ScrollTrigger.update)
ScrollTrigger.scrollerProxy(/* … wire to Lenis … */)
```

The cinematic is **one pinned ScrollTrigger** over a tall spacer section (`~240vh`). Its
`onUpdate(self)` writes `self.progress` (0→1) into a plain ref object. `useFrame` reads that
ref and lerps the camera/lid/power toward stage targets. **Scroll progress never enters React
state.**

```ts
// shared, mutable, NOT React state:
export const cinematic = { progress: 0 }            // written by ScrollTrigger
// in useFrame: read cinematic.progress → derive stage targets → lerp → macbook.setLid(...)
```

---

## 3. The MacBook sequence (8 stages over progress 0→1)

Progress `p` is the pinned section's scroll progress. Stages overlap slightly so motion
never "stops and starts." Camera positions are in meters (model is ~0.31 m wide; see
`3d-model-analysis.md` §3).

| Stage | `p` range | What moves | From → To | Easing |
|---|---|---|---|---|
| **1. Rise** | 0.00–0.18 | laptop group Y; camera dolly | group Y `-0.35 → 0.0`; cam `z 1.4 → 1.1`, looking down slightly | `ease-out-expo` |
| **2. Settle to center** | 0.15–0.30 | group Y micro-settle; camera target → laptop center | overshoot-free ease into frame | `ease-cinematic` |
| **3. Push in** | 0.28–0.46 | camera dolly + slight tilt | cam `z 1.1 → 0.62`, `y 0.22 → 0.16` | `ease-cinematic` |
| **4. Lid opens** | 0.40–0.66 | `macbook.setLid(t)` 0→1 (hinge rotation, §3d-model §6) | lid `closed → 111°` open | `ease-cinematic` |
| **5. Lid fully open / hold** | 0.64–0.70 | tiny hold; camera frames screen | settle; no motion spike | `ease-standard` |
| **6. Screen powers on** | 0.68–0.80 | `setScreenPower(t)` 0→1; "glow" light up; subtle bloom ramp | emissive `0→1`; rim light `+`; bezel catches glow | `ease-out-expo` |
| **7. Boot sequence** | 0.78–0.92 | `<Html transform>` boot lines stream in | "Initializing Workspace… / Loading Projects… / Loading Research… / Loading AI Assistant…" | per-line `ease-out-soft`, 90–140ms stagger |
| **8. Handoff → workspace** | 0.90–1.00 | camera locks head-on to screen; boot dissolves; DOM workspace cross-fades in over the screen rect | `setBootPhase('ready')` fires once | `ease-cinematic` (camera), `dur-medium` (DOM fade) |

Notes:
- **Stage 4 is the hero moment.** Lid rotation is `lerp(-OPEN_ANGLE, 0, t)` on the
  hinge-repivoted group. Keep it slow and weighted — this is the "wow" and it must feel like
  a real hinge, not a flip.
- **Stage 6** has no emissive screen mesh in the model, so the glow is *our* `ScreenSurface`
  plane + a light whose intensity tracks `power`. Avoid HDR bloom that crushes the rest of
  the scene — subtle.
- **Stage 7 boot is 0.5–1.0s of *felt* time** but it's scroll-bound; if the user scrolls
  fast it compresses gracefully (lines snap in). It must read as an OS, not a spinner.
- **Stage 8 is the architectural handoff** (`architecture.md` §1): `transform` Html is
  retired; the real DOM workspace takes over. One-time per session.

### Reverse scroll

The timeline is fully scrubbable: scrolling up reverses every stage (lid closes, screen
powers down). Because everything is `lerp`-toward-target, reverse is free and smooth. The
DOM workspace, once `ready`, stays mounted (we don't tear it down on scroll-up); instead it
fades opacity with the handoff range so scrubbing up/down feels continuous.

---

## 4. After the laptop: Journey Timeline

Below the pinned cinematic, the **Journey Timeline** (2023→2026) is a second, lighter
ScrollTrigger:
- Each `TimelineStage` pins briefly and reveals its content (`ease-out-soft`, opacity +
  8px rise).
- A vertical progress line draws as you scroll (`scaleY` 0→1 mapped to section progress).
- No 3D here — pure DOM + Framer Motion reveals. Keeps the page light below the fold.

---

## 5. Workspace micro-interactions (Framer Motion, discrete)

| Interaction | Motion | Token |
|---|---|---|
| Section switch | crossfade + 12px slide, exit-before-enter | `dur-medium`, `ease-standard` |
| Card hover | scale `1.0→1.015`, shadow lift | `dur-micro`, `ease-out-soft` |
| Assistant open | panel scale `0.96→1` + fade from launcher origin | `dur-medium`, `ease-out-expo` |
| Tool-call chip | "Opening Apollo Tyres…" slides in, then triggers nav | `dur-short` |
| Focus ring | instant (no animation) | — |

`AnimatePresence` with `mode="wait"` for section transitions so the SR/`aria-live` region
announces cleanly without overlap.

---

## 6. Reduced motion (`prefers-reduced-motion: reduce`)

**The content is never locked behind the animation** (a11y hard rule). Reduced-motion path:

| Element | Full-motion | Reduced-motion |
|---|---|---|
| MacBook cinematic | scroll-scrubbed 8-stage WebGL | **static rendered poster of the open, booted laptop**; no pin, no scrub. (Or, if WebGL already loaded, render one static open frame, no scroll linkage.) |
| Boot sequence | streamed lines | shown instantly, complete |
| Journey timeline | scroll reveals | static, fully visible |
| Section transitions | crossfade/slide | instant opacity swap (≤1 frame) or none |
| Assistant typing | streamed | rendered immediately |
| Background "alive" ambiance | subtle drift | frozen |

Implementation: a single `useReducedMotion()` (drives `usePrefsStore`) gates ScrollTrigger
setup and feeds Framer Motion's `MotionConfig reducedMotion="user"`. We also respect the
OS setting at the GSAP layer: if reduced, we **don't create** the pinned cinematic timeline
at all — we jump the scene to the "ready" pose. Re-check on change (media query listener).

---

## 7. Performance guardrails for animation

- `useFrame` does math on **refs only**; zero per-frame allocations in the hot loop (reuse
  `Vector3`/`Quaternion` scratch objects).
- drei `<PerformanceMonitor>` downgrades `quality` (drops shadows/env resolution, caps DPR)
  if fps sags; at the floor it pauses rendering and shows the poster.
- Canvas `frameloop="demand"` when the cinematic is idle/off-screen; back to `always`
  while the pinned section is active (visibility-driven).
- All lerps are dt-corrected so behavior is identical at 60/90/120 Hz.

See `performance-strategy.md` for budgets and the mobile no-WebGL path.
