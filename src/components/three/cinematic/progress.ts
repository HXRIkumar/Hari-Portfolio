/**
 * Shared scroll progress for the cinematic. ScrollTrigger (in CinematicSection,
 * DOM-land) writes `cinematic.progress`; the Canvas reads it in useFrame. This
 * is a plain mutable object on purpose — scroll progress must NEVER be React
 * state (would re-render 60×/s). See docs/architecture.md §4–§5.
 */
export const cinematic = { progress: 0 }
