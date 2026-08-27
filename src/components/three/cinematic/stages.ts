/** Cinematic stage mapping for the continuous hero → open flow. */

export function range(p: number, a: number, b: number): number {
  if (b === a) return p >= b ? 1 : 0
  return Math.min(1, Math.max(0, (p - a) / (b - a)))
}
export function smooth(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
export function easeInOutQuint(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2
}
/** Fast, confident open: quick start, soft settle. Used for the lid flip. */
export function easeOutQuart(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return 1 - Math.pow(1 - x, 4)
}

type Vec3 = [number, number, number]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
]

export interface CinematicState {
  /** laptop group offset (world units) — starts hero-right, moves to centre */
  groupPos: Vec3
  /** laptop group uniform scale — starts smaller, enlarges to desk size */
  groupScale: number
  camPos: Vec3
  camTarget: Vec3
  lidT: number
  powerT: number
}

/* Camera frames the laptop as it settles to a head-on-ish view for the browser. */
const CAM = {
  hero: { pos: [1.4, 1.05, 4.0] as Vec3, target: [0.55, 0.25, -0.1] as Vec3 },
  settle: { pos: [0, 0.66, 3.7] as Vec3, target: [0, 0.55, -0.35] as Vec3 },
  framed: { pos: [0, 0.62, 3.15] as Vec3, target: [0, 0.6, -0.45] as Vec3 },
}

/**
 * p (0–1) = the OPEN cinematic progress.
 *  - laptop moves from hero-right + smaller → centre + enlarged
 *  - lid opens, then the screen powers on
 * The browser/Apple-logo overlays are DOM, driven separately by the track.
 */
export function cinematicState(p: number): CinematicState {
  // Snappy + confident: the laptop flies in and starts opening at the same time,
  // lands open fast, powers on, content snaps in — no dead empty-laptop dwell.
  // move in from the right + enlarge. Ranges run NEAR p=1 so the laptop is in
  // motion across (almost) the whole open budget — no dead "settled but progress
  // still climbing" zone (which read as slow-mo). Compression lives in OPEN_END.
  const inT = smooth(range(p, 0, 0.5))
  const groupPos: Vec3 = [lerp(1.45, 0, inT), lerp(0.5, 0, inT), 0]
  const groupScale = lerp(4.2, 6.4, smooth(range(p, 0, 0.6)))

  // camera: hero framing → settle → framed (head-on-ish). NOTE: ExperienceScene
  // drives the camera from a fixed perpendicular settle pose; these are retained
  // for the type/debug harness only.
  let camPos: Vec3
  let camTarget: Vec3
  if (p < 0.5) {
    const t = smooth(range(p, 0, 0.5))
    camPos = lerp3(CAM.hero.pos, CAM.settle.pos, t)
    camTarget = lerp3(CAM.hero.target, CAM.settle.target, t)
  } else {
    const t = easeInOutQuint(range(p, 0.5, 1.0))
    camPos = lerp3(CAM.settle.pos, CAM.framed.pos, t)
    camTarget = lerp3(CAM.settle.target, CAM.framed.target, t)
  }

  // ONE continuous boot: lid opens at a steady pace (overlapping the fly-in) and
  // the screen wakes mid-open so the Apple logo can already be loading on it —
  // no "open → dead-black → wait → logo" stutter. (See HomeExperience overlays.)
  const lidT = smooth(range(p, 0.12, 0.96))
  const powerT = smooth(range(p, 0.5, 0.85))

  return { groupPos, groupScale, camPos, camTarget, lidT, powerT }
}
