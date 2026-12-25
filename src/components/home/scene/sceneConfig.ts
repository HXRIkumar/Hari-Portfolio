/**
 * Shared numbers for the hero scene. The camera mirrors `Hero camera` in
 * scripts/blender/ai-scene/build_scene.py (Blender Z-up -> three Y-up: x, z, -y);
 * the baked highlights are only correct near this viewpoint, so parallax stays small.
 */
export const SCENE_VERSION = 'v4'
export const MODEL_URL = `/models/ai/ai-scene-${SCENE_VERSION}.glb`
export const BAKE_URL = `/models/ai/ai-scene-bake-${SCENE_VERSION}.webp`
/** The project sleds' own, denser bake (they are seen in close-up). */
export const SLEDS_URL = `/models/ai/ai-scene-sleds-${SCENE_VERSION}.webp`
export const POSTER = {
  src: `/posters/ai-scene-${SCENE_VERSION}.webp`,
  small: `/posters/ai-scene-${SCENE_VERSION}-sm.webp`,
  width: 1600,
  height: 900,
  /** Sharp on 3x phones: the phone frame is 125vw wide, the desktop frame about half the window. */
  srcSet: [
    `/posters/ai-scene-${SCENE_VERSION}-sm.webp 640w`,
    `/posters/ai-scene-${SCENE_VERSION}-828.webp 828w`,
    `/posters/ai-scene-${SCENE_VERSION}-1284.webp 1284w`,
    `/posters/ai-scene-${SCENE_VERSION}.webp 1600w`,
  ].join(', '),
  sizes: '(max-width: 899px) 125vw, 50vw',
} as const

/** 16:9 stage, identical for the WebGL canvas and the poster that precedes it. */
export const STAGE_ASPECT = 16 / 9

export const CAMERA = {
  position: [-9.95, 9.33, 21.14] as const,
  target: [0.3, 0.95, -1.0] as const,
  /** Blender: 65 mm lens on a 36 mm sensor, horizontal fit. */
  horizontalFov: 2 * Math.atan(18 / 65),
}

/** Maximum pointer parallax (radians) — keeps the camera inside the bake's valid envelope. */
export const PARALLAX = { yaw: 0.035, pitch: 0.018 }
