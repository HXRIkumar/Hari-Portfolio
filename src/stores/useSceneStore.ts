import { create } from 'zustand'

export type BootPhase =
  | 'idle' // before the cinematic
  | 'rising' // laptop rising / camera push
  | 'opening' // lid opening
  | 'powering' // screen emissive ramp
  | 'booting' // boot lines streaming
  | 'ready' // booted; handoff to workspace (Phase 4)

export type SceneQuality = 'high' | 'low'

interface SceneState {
  bootPhase: BootPhase
  setBootPhase: (p: BootPhase) => void
  quality: SceneQuality
  setQuality: (q: SceneQuality) => void
  /** true once the cinematic section is in view and the canvas should render */
  active: boolean
  setActive: (v: boolean) => void
}

/**
 * WebGL lifecycle state. Discrete, low-frequency updates only — per-frame
 * transforms live in refs, never here (see docs/architecture.md §3).
 */
export const useSceneStore = create<SceneState>((set) => ({
  bootPhase: 'idle',
  setBootPhase: (bootPhase) => set({ bootPhase }),
  quality: 'high',
  setQuality: (quality) => set({ quality }),
  active: false,
  setActive: (active) => set({ active }),
}))
