'use client'

import { Environment, Lightformer } from '@react-three/drei'

/**
 * "Workstation in a dark room" lighting — calm and matte-premium. Large, soft,
 * dim Lightformers give the anodized aluminium gentle gradient reflections
 * without a blown-out specular hotspot (the glossy glass + camera notch otherwise
 * catch a "flashlight" blob). Keep intensities low; the screen provides its own glow.
 */
export function Lighting({ quality = 'high' as 'high' | 'low' }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      {/* off-axis + dim so the glossy glass/notch don't catch a sharp specular dot */}
      <directionalLight position={[4, 4, 2]} intensity={0.28} color="#fff4e8" />
      <directionalLight position={[-4, 2, -2]} intensity={0.2} color="#aebfff" />

      <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
        {/* large soft top key — broad + dim so reflections read as a gradient, not a dot.
            Pushed back (−z) so its mirror reflection doesn't land on the notch head-on. */}
        <Lightformer
          form="rect"
          intensity={0.7}
          position={[0, 6, -3]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[16, 12, 1]}
          color="#fff3e6"
        />
        {/* gentle warm side fill */}
        <Lightformer
          form="rect"
          intensity={0.5}
          position={[7, 2, 3]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 8, 1]}
          color="#ffe9d2"
        />
        {/* soft cool rim from behind */}
        <Lightformer
          form="rect"
          intensity={0.6}
          position={[-5, 3, -6]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[9, 9, 1]}
          color="#c4d4ff"
        />
      </Environment>
    </>
  )
}
