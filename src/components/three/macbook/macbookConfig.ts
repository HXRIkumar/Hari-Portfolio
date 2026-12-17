/**
 * MacBook model configuration — derived from measured analysis of
 * public/models/macbook-opt.glb (see docs/3d-model-analysis.md + scripts/glb).
 *
 * The optimized GLB uses KHR_mesh_quantization, so absolute coordinates are only
 * correct AFTER three.js dequantizes at load. Therefore the hinge point is
 * derived at runtime from the loaded geometry (Box3); only ratios/angles and the
 * authored mesh grouping are hardcoded here.
 */
import * as THREE from 'three'

export const MODEL_URL = '/models/macbook-opt.glb'

/**
 * The 13 meshes that make up the LID assembly (screen panel, bezel, glass,
 * camera/notch, Apple logo) — i.e. the authored subtree under node
 * "RcexTyyhpuJYATQ_61". Rotating these as one rigid body = opening the lid.
 * Robust to gltfjsx flattening: we group by name + THREE.attach() at runtime.
 */
export const LID_MESH_NAMES: ReadonlySet<string> = new Set([
  'Object_83',
  'Object_85',
  'Object_87',
  'Object_89',
  'Object_91',
  'Object_94',
  'Object_96',
  'Object_98',
  'Object_100',
  'Object_103',
  'Object_105',
  'Object_109',
  'Object_111',
])

/** Baked screen lean past vertical when open (~22°). Used to orient the screen
 *  surface/Html in the open pose. (≈ baked-open clamshell angle − 90°.) */
export const OPEN_ANGLE = THREE.MathUtils.degToRad(112)

/**
 * Rotation applied about the hinge to CLOSE the lid (positive folds it forward
 * onto the keyboard; +1 sign). Calibrated to 106° via dev/inspect screenshots:
 * the lid rests flat on the base with the Apple logo up and a natural front gap.
 * NOTE: this is LESS than the 112° baked lean — the lid comes to rest on top of
 * the base (which has thickness), so it doesn't travel the full lean. >108° here
 * overshoots and the keyboard pokes through.
 */
export const CLOSE_ANGLE = THREE.MathUtils.degToRad(106)

/** Hinge rotation axis in world space (lid swings about the laptop's width = X). */
export const HINGE_AXIS = new THREE.Vector3(1, 0, 0)

/** The glossy display-glass mesh in the lid (material ZtrFkpzRROyZncn). Its
 *  bbox gives the real display rect, measured at runtime. */
export const SCREEN_GLASS_MESH = 'Object_105'

/**
 * Display placement for the emissive surface + boot/UI <Html>, as fractions of
 * the measured glass-mesh bbox (resolved to world coords at runtime). The lit
 * area sits inside the painted black bezel border, with rounded corners.
 */
export const SCREEN = {
  /** inset from the glass edges (fraction) to land inside the bezel border */
  // The glass already sits inside the physical bezel. A second 4–5% inset
  // doubled its apparent thickness. These small safety margins retain the
  // measured ~1.54 MacBook panel aspect while filling the actual glass.
  insetX: 0.008,
  insetY: 0.014,
  /** corner radius as a fraction of min(displayW, displayH) */
  radiusFrac: 0.012,
  /** lean of the open screen from vertical, radians (matches OPEN_ANGLE − 90°) */
  tilt: OPEN_ANGLE - Math.PI / 2,
} as const
