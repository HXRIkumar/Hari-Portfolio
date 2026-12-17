/** One shared contract for the authored desk and its accessible DOM guide.
 * Coordinates are measured in the exported Blender room's Y-up space. */
export const deskStops = [
  { id: 'macbook', label: 'The MacBook', position: [0, 0.65, 0.25], radius: 0.76 },
  { id: 'journal', label: 'Field journal', position: [-2.48, -0.39, 1.01], radius: 0.57 },
  { id: 'work', label: 'Selected work', position: [-2.7, -0.36, -0.38], radius: 0.64 },
  { id: 'study', label: 'Process board', position: [-0.4, 1.62, -2.92], radius: 0.7 },
] as const
export type DeskStop = (typeof deskStops)[number]['id']
