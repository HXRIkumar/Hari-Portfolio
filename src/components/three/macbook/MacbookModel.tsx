/**
 * GENERATED (derived) — do not hand-edit the type map; regenerate via:
 *   npx gltfjsx@latest public/models/macbook-opt.glb --types --keepnames
 *
 * gltfjsx flattens the node hierarchy in its JSX output, which drops the lid
 * group we need for the hinge. So instead of using its <Model> component, we
 * keep the typed GLTFResult + preload here and drive the scene imperatively in
 * Macbook.tsx (clone + group lid meshes by name + THREE.attach() to a pivot).
 */
import type * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import type { GLTF } from 'three-stdlib'
import { MODEL_URL } from './macbookConfig'

export type MacbookGLTF = GLTF & {
  nodes: Record<string, THREE.Mesh>
  materials: Record<string, THREE.Material>
}

/** Typed loader for the optimized MacBook GLB (meshopt + webp + quantized). */
export function useMacbookGLTF(): MacbookGLTF {
  return useGLTF(MODEL_URL) as unknown as MacbookGLTF
}

useGLTF.preload(MODEL_URL)
