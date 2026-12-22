/**
 * The scroll story: camera stations, beat timings and the 16:9 "frame" the scene
 * is composed in. Pure functions — ScrollStory feeds scroll progress in, AIScene
 * damps towards the result every frame. Coordinates are three.js (Y up).
 *
 * The camera follows one request through the system, and each stop says
 * something about Hari:
 *   hero → GPU rack: the work (five project sleds slide out, top to bottom)
 *        → retrieval store: the skills → through the model: how he builds
 *        → eval gate: open source → production: Xeno → pull back
 */

export type V3 = [number, number, number]

/** Where the 16:9 scene frame sits on the canvas, in CSS px. */
export interface FrameRect { x: number; y: number; w: number; h: number }

type FrameSpec = { kind: 'hero' } | { kind: 'cover'; shift: number; zoom?: number }

/** hfov: horizontal field of view (degrees) of the 16:9 frame. */
interface Station { pos: V3; target: V3; hfov: number; frame: FrameSpec }

const HERO_FOV = (2 * Math.atan(18 / 65) * 180) / Math.PI // Blender 65 mm on a 36 mm sensor
const HERO: Station = { pos: [-9.95, 9.33, 21.14], target: [0.3, 0.95, -1.0], hfov: HERO_FOV, frame: { kind: 'hero' } }
// 1 · Work — the GPU rack; project sleds slide out top to bottom
const RACK_TOP: Station = { pos: [-1.2, 2.8, 2.75], target: [-3.7, 1.95, -0.35], hfov: 46, frame: { kind: 'cover', shift: -0.16 } }
const RACK_BOTTOM: Station = { pos: [-1.2, 1.62, 2.75], target: [-3.7, 0.9, -0.35], hfov: 46, frame: { kind: 'cover', shift: -0.16 } }
// 2 · Skills — the retrieval store and its embedding cloud
const RAG: Station = { pos: [-2.45, 2.25, 1.25], target: [-1.5, 1.35, -2.75], hfov: 46, frame: { kind: 'cover', shift: 0.17 } }
// 3 · How I build — into the model, between two layers
const MODEL_APPROACH: Station = { pos: [-1.55, 1.85, 1.95], target: [0.75, 1.8, -0.75], hfov: 52, frame: { kind: 'cover', shift: 0.1 } }
const MODEL_IN: Station = { pos: [0.0, 1.84, 0.1], target: [1.55, 1.6, -1.65], hfov: 74, frame: { kind: 'cover', shift: 0.12 } }
const MODEL_EXIT: Station = { pos: [0.95, 1.86, 1.7], target: [1.9, 2.1, -0.75], hfov: 56, frame: { kind: 'cover', shift: 0.1 } }
// 4 · Open source — the eval gate on the output stream
const GATE: Station = { pos: [4.5, 2.05, 2.5], target: [3.15, 2.95, -0.6], hfov: 46, frame: { kind: 'cover', shift: 0.15 } }
// 5 · Production — the gateway serving traffic
const PROD: Station = { pos: [2.45, 1.75, 2.9], target: [4.55, 0.45, -0.6], hfov: 50, frame: { kind: 'cover', shift: 0.21 } }
const OUTRO: Station = { pos: [-11.2, 12.6, 24.5], target: [0.3, 0.7, -1.0], hfov: HERO_FOV, frame: { kind: 'cover', shift: 0 } }

const KEYS: { p: number; s: Station; ease: boolean }[] = [
  { p: 0.0, s: HERO, ease: true },
  { p: 0.12, s: RACK_TOP, ease: true },
  { p: 0.44, s: RACK_BOTTOM, ease: false },
  { p: 0.53, s: RAG, ease: true },
  { p: 0.6, s: RAG, ease: true },
  { p: 0.66, s: MODEL_APPROACH, ease: true },
  { p: 0.72, s: MODEL_IN, ease: true },
  { p: 0.76, s: MODEL_IN, ease: true },
  { p: 0.79, s: MODEL_EXIT, ease: true },
  { p: 0.84, s: GATE, ease: true },
  { p: 0.87, s: GATE, ease: true },
  { p: 0.92, s: PROD, ease: true },
  { p: 0.95, s: PROD, ease: true },
  { p: 1.0, s: OUTRO, ease: true },
]

/** Project sleds slide out one after another inside the rack beat. */
export const SLED_WINDOW = { start: 0.17, step: 0.055 }

/** Caption beats [fadeInStart, fullyVisible, fadeOutStart, gone]. */
export const BEATS = {
  hero: [-1, 0, 0.015, 0.05],
  rack: [0.04, 0.07, 0.15, 0.168],
  skills: [0.5, 0.53, 0.6, 0.625],
  model: [0.68, 0.71, 0.77, 0.795],
  gate: [0.815, 0.84, 0.875, 0.895],
  prod: [0.9, 0.925, 0.96, 0.98],
} as const

/**
 * Stills shown while the 3D scene is loading, or instead of it: one per chapter, captured
 * from the live scene at `at` (scripts/blender/ai-scene/capture-chapters.mjs). Envelopes
 * overlap, so one crossfades into the next as the camera would travel.
 */
export const CHAPTER_STILLS = [
  { id: 'work', at: 0.1975, window: [0.05, 0.1, 0.465, 0.505] },
  { id: 'skills', at: 0.56, window: [0.465, 0.505, 0.62, 0.66] },
  { id: 'build', at: 0.74, window: [0.62, 0.66, 0.785, 0.82] },
  { id: 'oss', at: 0.855, window: [0.785, 0.82, 0.88, 0.91] },
  { id: 'production', at: 0.935, window: [0.88, 0.91, 0.965, 0.995] },
] as const

/** Story chapters for the progress rail: [label, progress to jump to]. */
export const CHAPTERS: [string, number][] = [
  ['Work', 0.2],
  ['Skills', 0.56],
  ['How I build', 0.74],
  ['Open source', 0.855],
  ['Production', 0.935],
]

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** 0 → 1 → 0 envelope for a beat. */
export function envelope(p: number, [a, b, c, d]: readonly number[]): number {
  if (p <= a || p >= d) return 0
  if (p < b) return smoother((p - a) / (b - a))
  if (p <= c) return 1
  return 1 - smoother((p - c) / (d - c))
}

/** How far sled k (0..4, case-study order) is pulled out, 0..1. */
export function sledOut(p: number, k: number): number {
  const a = SLED_WINDOW.start + k * SLED_WINDOW.step
  const w = SLED_WINDOW.step
  return envelope(p, [a, a + w * 0.3, a + w * 0.72, a + w * 1.02])
}

/** Project card k: fully hands over to the next one (never two cards at once). */
export function cardIn(p: number, k: number): number {
  const a = SLED_WINDOW.start + k * SLED_WINDOW.step
  const w = SLED_WINDOW.step
  return envelope(p, [a + w * 0.12, a + w * 0.32, a + w * 0.7, a + w * 0.9])
}

/** Below this width the story uses the compact (phone/portrait) framing. */
export const COMPACT = 900

/** Where the model sits inside the 16:9 hero frame (the poster's opaque box, plus parallax room). */
const MODEL_BOX = { x0: 0.015, x1: 0.98, y0: 0.11, y1: 0.955 }

/** Hero frame. Desktop: the whole model fits the column between the copy and the
 * page container's right edge (where the nav ends); compact: a wide band at the bottom.
 * Mirrors `.story__frame` in home.css. */
export function heroFrame(vw: number, vh: number): FrameRect {
  if (vw < COMPACT) {
    const w = 1.25 * vw
    const h = (w * 9) / 16
    return { x: -0.125 * vw, y: vh - h - 0.05 * vh, w, h }
  }
  const page = Math.min(vw, 1200) // --container-page
  const copy = vw > 1180 ? 448 : 368 // .story__copy > * max-width
  const left = (vw - page) / 2 + 24 + copy + 48
  const right = (vw + page) / 2 - 24
  const w = (right - left) / (MODEL_BOX.x1 - MODEL_BOX.x0)
  const h = (w * 9) / 16
  // centred on the copy (which sits 2rem below the middle, under the header)
  const y = vh / 2 + 32 - ((MODEL_BOX.y0 + MODEL_BOX.y1) / 2) * h
  return { x: left - MODEL_BOX.x0 * w, y, w, h }
}

function frameFor(spec: FrameSpec, vw: number, vh: number): FrameRect {
  if (spec.kind === 'hero') return heroFrame(vw, vh)
  if (vw < COMPACT) {
    // Portrait: the subject (camera target) centred in a band above the caption.
    const w = Math.min(Math.max(vw, (vh * 16) / 9), 2.4 * vw) * (spec.zoom ?? 1)
    const h = (w * 9) / 16
    return { x: (vw - w) / 2, y: Math.max(0.1 * vh, 0.42 * vh - h / 2), w, h }
  }
  const w = Math.max(vw, (vh * 16) / 9) * (spec.zoom ?? 1)
  const h = (w * 9) / 16
  return { x: (vw - w) / 2 + spec.shift * vw, y: (vh - h) / 2, w, h }
}

export interface StoryPose {
  pos: V3
  target: V3
  /** horizontal field of view of the 16:9 frame, degrees */
  hfov: number
  frame: FrameRect
}

export function poseAt(p: number, vw: number, vh: number): StoryPose {
  const q = clamp01(p)
  let i = 0
  while (i < KEYS.length - 2 && q > KEYS[i + 1].p) i++
  const k0 = KEYS[i]
  const k1 = KEYS[i + 1]
  const raw = k1.p > k0.p ? clamp01((q - k0.p) / (k1.p - k0.p)) : 0
  const t = k1.ease ? smoother(raw) : raw
  const f0 = frameFor(k0.s.frame, vw, vh)
  const f1 = frameFor(k1.s.frame, vw, vh)
  return {
    pos: [0, 1, 2].map((j) => lerp(k0.s.pos[j], k1.s.pos[j], t)) as V3,
    target: [0, 1, 2].map((j) => lerp(k0.s.target[j], k1.s.target[j], t)) as V3,
    hfov: lerp(k0.s.hfov, k1.s.hfov, t),
    frame: { x: lerp(f0.x, f1.x, t), y: lerp(f0.y, f1.y, t), w: lerp(f0.w, f1.w, t), h: lerp(f0.h, f1.h, t) },
  }
}

/** Shared, mutable story state (never React state): written on scroll, read per frame. */
export interface StoryState {
  /** true when the pinned, scroll-driven layout is active */
  story: boolean
  progress: number
  vw: number
  vh: number
  /** 0..1 per project sled, in case-study order */
  sleds: number[]
  /** 0..1 per project card (narrower than the sled, so cards never overlap) */
  cards: number[]
  /** 0..1 — how close the camera is to the model beat (boosts the activations) */
  focusModel: number
}

export function createStoryState(): StoryState {
  return { story: false, progress: 0, vw: 1440, vh: 900, sleds: [0, 0, 0, 0, 0], cards: [0, 0, 0, 0, 0], focusModel: 0 }
}

export function updateStoryState(state: StoryState, progress: number, vw: number, vh: number) {
  state.progress = progress
  state.vw = vw
  state.vh = vh
  for (let k = 0; k < state.sleds.length; k++) {
    state.sleds[k] = sledOut(progress, k)
    state.cards[k] = cardIn(progress, k)
  }
  state.focusModel = envelope(progress, [0.64, 0.7, 0.77, 0.82])
}
