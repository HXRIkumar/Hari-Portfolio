/**
 * The laptop display rect projected to viewport pixels (computed in ExperienceScene
 * each frame from the real display-glass geometry, with the framed camera made
 * perpendicular to the screen so it projects as an axis-aligned rectangle).
 * HomeExperience reads this to size the DOM browser to fill the screen edge-to-edge.
 */
export const screenRect = { x: 0, y: 0, w: 0, h: 0, ready: false }
