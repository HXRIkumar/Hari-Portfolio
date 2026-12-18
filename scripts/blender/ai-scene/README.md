# AI scene pipeline (Blender → web)

The home hero is a scroll-driven 3D story through an "inference floor": a raised
data-centre floor with GPU racks, a retrieval store with an embedding cloud, a
transformer stack (smoked-glass layers, attention cells, a light core), agent tools,
an eval gate on the output stream and production pods serving traffic. The camera
follows one request through it; each stop says something about Hari:

| Chapter | Scene | Content |
|---|---|---|
| 01 Work | GPU rack: five project sleds slide out, one per case study | project cards |
| 02 Skills | retrieval store + embedding cloud, white chunks streaming out | skill chips |
| 03 How I build | camera flies *between* two transformer layers | principles |
| 04 Open source | eval gate flashing as tokens pass | Promptfoo / Instructor |
| 05 Production | pods + traffic | Xeno |

Everything is generated from Python, so it can be rebuilt, restyled and re-baked.

| Step | Command | Output |
|---|---|---|
| 1. Build (live) | In Blender with the MCP bridge, or the Text Editor: `exec(open("scripts/blender/ai-scene/build_scene.py").read())` | collection `AI Scene` |
| 1. Build (headless) | `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scripts/blender/ai-scene/build_scene.py -- --save assets/ai-scene/ai-scene.blend` | `assets/ai-scene/ai-scene.blend` |
| 2. Bake + export | `/Applications/Blender.app/Contents/MacOS/Blender -b assets/ai-scene/ai-scene.blend -P scripts/blender/ai-scene/bake_export.py -- --out assets/ai-scene/build --size 4096 --samples 160` (~12 min on an M4; `--size 1024 --samples 16` for a 30 s draft) | `build/baked.png`, `build/ai-scene-source.glb`, `build/bake.json` |
| 3. Optimise | `node scripts/blender/ai-scene/optimize.mjs assets/ai-scene/build v2` | `public/models/ai/ai-scene-v2.glb` (meshopt), `ai-scene-bake-v2.webp` |
| 4. Poster | `npm run build && npx next start -p 3001`, then `node scripts/blender/ai-scene/capture-poster.mjs http://localhost:3001 v2`, then rebuild (Next only serves `public/` files that existed at build time) | `public/posters/ai-scene-v2{,-sm}.webp`, `ai-scene-share-v2.png` |
| 5. Measure | `node scripts/perf/fps.mjs http://localhost:3001 4 2 0,0.2,0.74,0.855` · `node scripts/perf/story-shots.mjs <dir>` · `node scripts/perf/lighthouse.mjs http://localhost:3001/ 3 mobile` | frame times per chapter, screenshots, Lighthouse medians |

Bump `SCENE_VERSION` in `src/components/home/scene/sceneConfig.ts` (and the version
argument above) whenever the assets change: `/models/*` and `/posters/*` are served
`immutable`.

## Contracts between Blender and the runtime

- Every object has a custom property `role`: `static` (baked, merged into `Static`),
  `sled` (project sleds, `sled_index`; exported as `Sled_<i>`), `glow`, `cells`,
  `stream`, `glass`, `tool`, `meta`.
- Animated meshes carry a float colour attribute `Tag`, exported as `COLOR_0`:
  - glow: `R = group / 8` (1 GPU bar/chip, 2 status dot, 3 edge, 4 ring/core, 5 mint),
    `G` = per-item phase (GPU bars: `sled / 7`; status dots: `(sled*3+k)/24`), `B` = rack
    index (0 = rack A). The vertex shader offsets rack-A GPU lights by `uSled[sled]` so
    they ride out with their sled;
  - cells: `R = (layer + .5) / 8`, `G = row`, `B = col` (normalised), `A = 0` attention / `1` MLP;
  - streams: `R = id / 16` (1 compute, 2 retrieval, 3 output, 4 traffic, 5 prompt); UV.x runs 0→1 from source to sink.
- The empty `Scene meta` carries JSON extras: `paths` (three.js coords), `orbit`,
  `streams`, `eval_gate`, `sleds` (`project_sleds` top→bottom = case-study order, `slide`).
- The bake is **COMBINED, view-independent** (`ABOVE_SURFACE`) because the camera
  flies; AgX is applied at save time, so `Static` and the sleds are drawn unlit on a
  `flat` canvas. The room bakes into a 4096² atlas with every sled pushed in; the
  project sleds bake into their own (SIZE/2)² atlas (`ai-scene-sleds-*.webp`), pulled
  out in two staggered passes (alternate sleds) so none shadows a neighbour.

## Budgets (measured 18 Dec 2026)

- Triangles: ~29k after culling. Bytes: GLB ~340 KiB (≈85 KB gzipped) + bake WebP
  ~140 KiB + poster ~100 KiB. Budget 3 MB.
- Frame time, Apple M4 (ANGLE/Metal), 1440×900 at DPR 2 (canvas 2520×1575), uncapped:
  p95 4.7–5.3 ms at every chapter, including inside the model. The runtime caps DPR at
  1.5 and steps down via PerformanceMonitor for slower GPUs (MacBook Air headroom).
