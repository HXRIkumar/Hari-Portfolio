# AI scene pipeline (Blender → web)

The home hero is an "inference floor": GPU racks (compute) → a transformer stack
with causal-attention cells (model), fed by a retrieval store and orbited by agent
tools → an eval gate → production pods serving traffic. Everything is generated
from Python, so the scene can be rebuilt, restyled and re-baked at will.

| Step | Command | Output |
|---|---|---|
| 1. Build (live) | In Blender with the MCP bridge, or the Text Editor: `exec(open("scripts/blender/ai-scene/build_scene.py").read())` | scene in collection `AI Scene` |
| 1. Build (headless) | `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scripts/blender/ai-scene/build_scene.py -- --save assets/ai-scene/ai-scene.blend` | `assets/ai-scene/ai-scene.blend` |
| 2. Bake + export | `/Applications/Blender.app/Contents/MacOS/Blender -b assets/ai-scene/ai-scene.blend -P scripts/blender/ai-scene/bake_export.py -- --out assets/ai-scene/build --size 4096 --samples 256` (~10 min on an M4; `--size 2048 --samples 64` for a 1-min draft) | `build/baked.png`, `build/ai-scene-source.glb`, `build/bake.json` |
| 3. Optimise | `node scripts/blender/ai-scene/optimize.mjs assets/ai-scene/build v1` | `public/models/ai/ai-scene-v1.glb` (meshopt), `ai-scene-bake-v1.webp` |
| 4. Poster | `npm run build && npx next start -p 3001`, then `node scripts/blender/ai-scene/capture-poster.mjs http://localhost:3001 v1`, then rebuild (Next only serves `public/` files that existed at build time) | `public/posters/ai-scene-v1{,-sm}.webp`, `ai-scene-share-v1.png` |
| 5. Measure | `node scripts/perf/fps.mjs http://localhost:3001 6 2` | frame-time report |

Bump `SCENE_VERSION` in `src/components/home/scene/sceneConfig.ts` (and the `v1`
arguments above) whenever the assets change: `/models/*` and `/posters/*` are served
`immutable`.

## Contracts between Blender and the runtime

- Every object has a custom property `role`: `static` (baked, merged into `Static`),
  `glow`, `cells`, `stream`, `glass`, `tool`, `meta`.
- Animated meshes carry a float colour attribute `Tag`, exported as `COLOR_0`:
  - glow: `R = group / 8` (1 GPU bar, 2 status dot, 3 edge, 4 ring, 5 mint), `G/B` = per-item phase;
  - cells: `R = (layer + .5) / 8`, `G = row`, `B = col` (normalised), `A = 0` attention / `1` MLP;
  - streams: `R = id / 16` (1 compute, 2 retrieval, 3 output, 4 traffic, 5 prompt); UV.x runs 0→1 from source to sink.
- The empty `Scene meta` carries JSON extras: token `paths` (already in three.js
  coordinates), the agent `orbit`, stream ids and the `eval_gate` position.
- The bake is **COMBINED from the hero camera** with AgX applied, so the runtime draws
  `Static` unlit on a `flat` canvas. Keep the runtime camera near the Blender `Hero camera`
  (parallax is limited to ±2.6°), or re-bake from the new viewpoint.

## Budgets (measured 18 Dec 2026)

- Triangles: ~29.8k total after culling (static 8.9k).
- Bytes: GLB + bake WebP + poster ≈ 0.5 MB on disk, ~0.3 MB over the wire. Budget 3 MB.
- Frame time on Apple M4 (ANGLE/Metal), 1440×900 @ DPR 2, uncapped: p95 3.6 ms.
