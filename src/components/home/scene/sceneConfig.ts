/**
 * Shared numbers for the hero scene. The camera mirrors `Hero camera` in
 * scripts/blender/ai-scene/build_scene.py (Blender Z-up -> three Y-up: x, z, -y);
 * the baked highlights are only correct near this viewpoint, so parallax stays small.
 */
export const SCENE_VERSION = 'v1'
export const MODEL_URL = `/models/ai/ai-scene-${SCENE_VERSION}.glb`
export const BAKE_URL = `/models/ai/ai-scene-bake-${SCENE_VERSION}.webp`
export const POSTER = {
  src: `/posters/ai-scene-${SCENE_VERSION}.webp`,
  small: `/posters/ai-scene-${SCENE_VERSION}-sm.webp`,
  width: 1600,
  height: 900,
} as const

/** 16:9 stage, identical for the WebGL canvas and the poster that precedes it. */
export const STAGE_ASPECT = 16 / 9

export const CAMERA = {
  position: [-6.0, 6.1, 12.6] as const,
  target: [0.3, 0.95, -1.0] as const,
  /** Blender: 40 mm lens on a 36 mm sensor, horizontal fit. */
  horizontalFov: 2 * Math.atan(18 / 40),
}

/** Maximum pointer parallax (radians) — keeps the camera inside the bake's valid envelope. */
export const PARALLAX = { yaw: 0.045, pitch: 0.022 }

/**
 * Scene labels: DOM (never text in WebGL), anchored to 3D points (three.js coords).
 * `poster` is the anchor projected through the hero camera at the stage aspect, in %;
 * the live scene re-projects every frame so labels follow the parallax.
 */
export const SCENE_LABELS: readonly {
  id: string
  text: string
  anchor: readonly [number, number, number]
  poster: readonly [number, number]
}[] = [
  { id: 'gpu', text: 'GPU cluster', anchor: [-3.75, 2.95, -0.95], poster: [20.03, 30.7] },
  { id: 'retrieval', text: 'Retrieval', anchor: [-1.55, 0.9, -2.75], poster: [33.87, 47.43] },
  { id: 'tools', text: 'Agent tools', anchor: [-1.0, 1.73, -0.13], poster: [43.69, 45.82] },
  { id: 'model', text: 'Transformer', anchor: [0.75, 3.32, -0.75], poster: [53.79, 20.73] },
  { id: 'evals', text: 'Eval gate', anchor: [3.178, 3.245, -0.603], poster: [69.41, 19.62] },
  { id: 'production', text: 'Production', anchor: [4.15, 1.0, -0.77], poster: [73.24, 44.18] },
  { id: 'prompt', text: 'Prompt', anchor: [0.35, 0.09, 1.55], poster: [58.89, 72.05] },
]
