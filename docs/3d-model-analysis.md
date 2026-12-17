# 3D Model Analysis — the source MacBook GLB

**22 October 2026:** the current separate room is the v6 authored studio in
`STUDIO-V6.md`. This pass leaves the optimized MacBook geometry, hinge and
screen calibration unchanged. Dated screen-fit measurements below are historical;
fresh native verification belongs to the current candidate's record.

## Current display-fit refinement — 26 September 2026

The historical measurements and proposed skeleton below describe the original
MacBook study. The public studio now uses the optimized laptop plus the separate
v2 room documented in `STUDIO-REFINEMENT.md`; it does not use the old scroll
choreography or literal skeleton code below.

The current `macbookConfig.ts` screen inset is **0.008 horizontally and 0.014
vertically per edge**, relative to the loaded glass bounds. That gives a display
98.4% of the measured glass width and 97.2% of its height. The earlier 0.045 / 0.05
values left 91% / 90%, creating an unnecessarily wide black surround.
`MacbookHandle` now exposes both `screenSize` and `glassSize`; `OfficeScene`
projects the glass corners independently of the display rectangle. QA can compare
the fitted DOM screen with the actual loaded geometry through `data-glass-*`
values, rather than checking an inset constant against itself. The native-Chrome
production check for build `HF8-QQlgfJ7dQNoeI34G5` measures 98.399% / 97.198%
coverage and center offsets of 0.016 / 0.015 px at 1440 × 1000. Evidence:
`assets/studio/qa/refinement-final/20260926T040653392787Z/report.json`.
This confirms this inspected projection, not every possible device or viewport.

> **The file this document analyses is no longer in the repo.** Every measurement below
> was taken from `public/models/macbook.glb` (the 8.3 MB Sketchfab original) before it was
> deleted — it had zero references and was publicly fetchable on every deploy. The shipped
> model is `public/models/macbook-opt.glb`, produced by the §8a commands from that original.
> The facts that matter downstream — node index → role, lid mesh names, hinge axis, screen
> plane — survive the optimization and are what the scene still relies on. To re-derive
> anything, point the `scripts/glb/*.mjs` tools at `macbook-opt.glb` (they now default to
> it), or recover the original from git history:
> `git show 6ba828d^:public/models/macbook.glb > /tmp/macbook.glb`.

> Status: **inspected, not assumed.** Numbers below come from parsing the GLB binary
> directly (`scripts/glb/*.mjs`, reproduced in this doc) and cross-checked with
> `@gltf-transform/cli inspect`. Read this before touching the 3D scene — the model
> is usable but **not clean**, and the centerpiece animation depends on facts that
> are not visible from the file name.

---

## 0. TL;DR for someone picking this up cold

- It's a **Sketchfab export**: *"Macbook Pro 14-inch with M5 chip"*, exported via Blender glTF I/O v5.1.20.
- **8.1 MB, uncompressed.** 6.84 MB is raw geometry (f32 attributes, no DRACO/meshopt), 1.06 MB is textures. This is **~4–5× too heavy** for a web hero. We can get it to **~1.3–1.8 MB** with meshopt + UV-set stripping + selective decimation, lossless-to-the-eye.
- **The lid is baked OPEN (~111°).** There are **no animation tracks** and **no dedicated hinge pivot node**. We rotate the lid in code around a hinge axis we measured: **X-axis, pivot ≈ `(0, 0.00, -0.105)` m**.
- **Every mesh and node name is garbage** (`Object_0`, `zNRfbdNyoCOxSDD`, …). We cannot address parts by name. We address them by **node index → semantic role**, captured in the map in §7.
- **There is no "screen" display mesh and no emissive screen.** The front of the lid is plain glossy black glass (`mesh 40`). The "screen powers on" glow and all on-screen content must be **added by us** — a real DOM layer via `<Html>` + an emissive plane we insert. This matches the spec's "don't render UI into a texture" rule perfectly; the model gives us a bezel and glass, we supply the display.

---

## 1. File-level facts

| Property | Value |
|---|---|
| Path | `public/models/macbook.glb` *(deleted — see the note at the top; recover from git history)* |
| Container | glTF 2.0 binary (GLB), valid header, declared length == actual length |
| File size | **8,335,676 bytes (8.1 MB)** |
| JSON chunk | 51,792 B (0.05 MB) |
| BIN chunk | 8,283,856 B (**7.90 MB**) |
| Generator | `Khronos glTF Blender I/O v5.1.20` (Sketchfab pipeline) |
| `extensionsUsed` | `KHR_materials_clearcoat` |
| `extensionsRequired` | **none** (so we can drop clearcoat safely if needed) |
| Compression | **NONE** — no `KHR_draco_mesh_compression`, no `EXT_meshopt_compression`, no `KHR_texture_basisu` |

### Counts

| scenes | nodes | meshes | materials | textures | images | samplers | accessors | bufferViews | buffers | animations | skins | cameras |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 112 | 43 | 27 | 18 | 10 | 1 | 210 | 220 | 1 | **0** | 0 | 0 |

### Geometry totals

- **43 meshes, 43 primitives → 43 draw calls** (1 primitive each; no instancing).
- **156,631 vertices, 163,822 triangles.**
- Indices are `u16` throughout; attributes are `f32` (uncompressed — this is the bloat).

---

## 2. Where the 8 MB actually goes

| Bucket | Size | Notes |
|---|---|---|
| Geometry + indices | **~6.84 MB** | uncompressed `f32` POSITION/NORMAL/TEXCOORD |
| Embedded textures | **~1.06 MB** | 10 PNG + 1 JPEG, 256²–512² |
| **of which: wasted extra UV sets** | **~1.12 MB** | 16 meshes ship `TEXCOORD_1/2/3` that **no material samples** |

The single biggest, lowest-risk win is **stripping the unused UV sets** and **meshopt-compressing geometry**. The textures are already small and heavily reused (see §4).

### Heaviest meshes (decimation candidates)

| node | mesh | role (see §7) | glTriangles | GPU size |
|---|---|---|---|---|
| 60 | 26 `Object_26` | **keyboard keycaps** | **51,148** | 1.54 MB |
| 7 | 3 `Object_3` | base internals / unibody underside | 20,011 | 1.01 MB |
| 62 | 27 `Object_27` | keyboard deck / well | 19,611 | 936 KB |
| 56 | 24 `Object_24` | base top plate | 9,652 | 489 KB |
| 19 | 9 `Object_9` | base internal | 8,544 | 409 KB |
| 31 | 14 `Object_14` | base detail | 7,476 | 316 KB |

> The keyboard alone (mesh 26) is **31% of all triangles**. At the camera distances
> this experience uses, the keycaps are never inspected closely — they are a prime
> target for 50–70% decimation with zero perceived loss.

---

## 3. Geometry vs. semantic groups (world-space, measured)

Local accessor bbox is meaningless here because of the deep node nesting and the
`scale 0.01` + axis-remapping at the roots. I composed all 112 node world matrices
and transformed each mesh's AABB. Result (meters, after all transforms):

**World bounding box:** `min (-0.156, -0.009, -0.190)` → `max (0.156, 0.202, 0.110)`
**Size:** `0.312 (W) × 0.212 (H) × 0.300 (D)` — i.e. a real ~14" MacBook, **lid open**.

Meshes cluster cleanly into three Y-bands, which is how we know the lid is open:

| Y band (center) | Meshes | What it is |
|---|---|---|
| **~0.00** (flat slab in X–Z) | most meshes, nodes under **node 70** | **BASE**: unibody, bottom case, keyboard deck, keycaps, trackpad, ports, feet, hinge cylinder |
| **~0.10** (tall, standing up, at the back, Z −0.10…−0.19) | meshes 35,36,38,39,40,42 under **node 102** | **LID**: aluminum back panel, black bezel/front frame, glossy glass, Apple logo |
| **~0.195** (tiny, top-center of lid) | meshes 30,31,32,33,34 under node 81 | **CAMERA / notch** assembly (lens `mesh 32`, glass cover `mesh 30`) |

### The critical structural finding

The scene graph **does** have a clean lid/base split, even though nothing is named:

```
node 103  "nIhhmAXgzOpXafM_62"        ← common parent
 ├─ node 70  "EhCmdLAMoLoXcIA_43"     ← BASE subtree  (children 6,34,49,67,69)
 └─ node 102 "RcexTyyhpuJYATQ_61"     ← LID subtree   (children 81,90,99,101)
```

So **rotating `node 102` rotates the entire lid** (panel + bezel + glass + camera + logo)
as one rigid body. That's exactly what we want — **but** node 102's transform is identity,
so its origin is the model origin, **not the hinge**. Rotating it naïvely would swing the
lid around the wrong point. See §6 for the fix.

---

## 4. Materials & textures

- **27 materials**, mostly dark anodized-aluminum variants (`metal≈1, rough≈1`, baseColor ≈ `(0.09,0.09,0.095)` — "Space Black"). Several are near-duplicates and could be deduped.
- Notable materials for our purposes:
  - `mat 26 ZtrFkpzRROyZncn` (metal 0.9, rough 0.1, black) on **mesh 40** = **the glossy screen glass** — our `<Html>` display sits just in front of this.
  - `mat 22 KtCwfhzYtafEPLg` (`alphaMode BLEND`, black, α 0.4) = **camera glass cover** (notch).
  - `mat 23 uHOYziIuFeQJbIX` (metal 1, rough 0.001, deep blue) = **camera lens**.
  - `mat 13 ItKEDAaOJloGKSH` = the only material with a baseColor **and** metalRough **and** normal map (bottom case branding/regulatory text region).
- **18 textures reference only 10 images** — good reuse already. Example: `Image_1` (512²) is shared by 6 textures as a normal map; `Image_0` (512²) by 4 as metal-rough.

### Image inventory (decoded from headers)

| img | name | format | resolution | bytes | NPOT? |
|---|---|---|---|---|---|
| 0 | Image_1 | PNG | 512×512 | 423 KB | no |
| 1 | Image_0 | PNG | 512×512 | 162 KB | no |
| 2 | Image_2 | PNG | 256×256 | 111 KB | no |
| 3 | Image_5 | PNG | 256×256 | 22 KB | no |
| 4 | Image_3 | PNG | 256×256 | 48 KB | no |
| 5 | Image_4 | PNG | 256×256 | 37 KB | no |
| 6 | Image_6 | PNG | 512×512 | 155 KB | no |
| 7 | Image_8 | PNG | 256×256 | 117 KB | no |
| 8 | Image_7 | PNG | 256×256 | 9 KB | no |
| 9 | Image_9 | JPEG | 256×256 | 3 KB | no |

- **All textures are power-of-two** — good, KTX2/Basis will compress cleanly.
- Single sampler, `magFilter LINEAR`, `minFilter LINEAR_MIPMAP_LINEAR` — sane.

---

## 5. Problems found (flagged)

| # | Severity | Problem | Consequence |
|---|---|---|---|
| 1 | 🔴 High | **No mesh compression** (no DRACO/meshopt) | 6.84 MB of geometry over the wire |
| 2 | 🔴 High | **16 meshes carry 3 unused UV sets** (~1.12 MB) | pure waste; no material reads them |
| 3 | 🟠 Med | **Lid baked open, no hinge pivot, no animation** | must rotate in code about a derived axis (§6) |
| 4 | 🟠 Med | **All names are random hashes** | cannot address parts by name; need an index→role map (§7) |
| 5 | 🟠 Med | **Keyboard = 51k tris (31% of model)** | over-detailed for our camera distances; decimate |
| 6 | 🟡 Low | **No emissive / no display mesh** | "screen on" + content must be authored by us (this is actually fine — matches the spec) |
| 7 | 🟡 Low | **27 materials, many near-duplicate dark metals** | minor draw-call/state churn; dedup opportunity |
| 8 | 🟡 Low | **PNG textures** (could be KTX2/Basis) | GPU memory + a little transfer size |
| 9 | 🟡 Low | **Triple root-node rotation stack + `scale 0.01`** | model lives at ~0.3 m; set camera/units accordingly, don't re-scale blindly |
| 10 | 🟡 Low | `KHR_materials_clearcoat` used | supported by three/drei; keep for realism or strip for a tiny perf win |

There are **no ngons** to worry about at the glTF level (everything is already triangulated, `mode 4`), and **no NPOT textures**.

---

## 6. The hinge — how we animate the lid (no re-export required)

Measured facts:
- Lid = **`node 102`** subtree (rotating it moves panel+bezel+glass+camera+logo rigidly).
- Lid is baked **open at ≈111°** from the base plane (screen leans back ~21.8° past vertical; derived from the screen panel going from `Z≈-0.105` at the bottom to `Z≈-0.186` at the top over `Y 0→0.20`).
- **Hinge axis = world X**, pivot point ≈ **`(0, 0.00, -0.105)` m** (the back edge of the base / bottom edge of the lid).

Because node 102's pivot is the model origin (not the hinge), we re-pivot in R3F with a
two-group wrapper (no Blender round-trip needed):

```tsx
// hinge pivot in model-local space (calibrate the last digits visually)
const HINGE = new THREE.Vector3(0, 0.0, -0.105)
const OPEN_ANGLE = THREE.MathUtils.degToRad(111) // baked-open angle we measured

// <group> #1 sits AT the hinge and is the thing we rotate
// <group> #2 undoes the hinge offset so the lid geometry lands where it was authored
<group position={HINGE} rotation-x={lidAngle - OPEN_ANGLE}>
  <group position={HINGE.clone().multiplyScalar(-1)}>
    <LidSubtree />   {/* node 102 contents */}
  </group>
</group>
```

- `lidAngle = OPEN_ANGLE` → the lid sits exactly where the artist baked it (fully open).
- `lidAngle = 0` → lid closed flat on the base.
- Scroll choreography drives `lidAngle` from `0` (closed) → `OPEN_ANGLE` (open). See `animation-plan.md`.
- **Sign/origin are starting values to calibrate visually** (use `leva` during dev). They are measured, not guessed, so calibration is a nudge, not a search.

> Alternative considered & rejected: re-exporting from Blender with a proper hinge
> empty. Not worth it — the rigid lid subtree already exists, and a code pivot keeps
> the asset pipeline single-source. We *will* re-export for compression (§8), but the
> hinge does not require it.

### The screen display surface (for `<Html>`)

There is no display mesh, so we define the projection plane from the glass (`mesh 40`)
measurements:

- **Display plane center (world):** ≈ `(0, 0.105, -0.150)` m
- **Usable display size:** ≈ `0.27 m × 0.17 m` (inside the bezel; glass outer is 0.31×0.20, aspect ≈ 1.59 ≈ MacBook 14" 1512×982).
- **Orientation:** matches the lid tilt (rotate with the lid group so it stays glued to the glass as the lid opens).
- We insert our own **thin emissive plane** at this location whose `emissiveIntensity`
  ramps `0→1` for the "power on," with the real DOM (`<Html>`) fading in over it.
  These are children of the lid group so they inherit the hinge rotation for free.

---

## 7. Semantic mesh map (the only reliable addressing)

Names are useless, so **address parts by node index**. This is the source-of-truth map
the typed component (`<Macbook/>`) will encode. Roles inferred from world-space position,
size, material, and band clustering.

| Role | node(s) | mesh(es) | material | evidence |
|---|---|---|---|---|
| `lidRoot` (rotate this) | **102** | — (group) | — | parent of all lid parts |
| `baseRoot` | **70** | — (group) | — | parent of all base parts |
| `screenGlass` | 93 | 40 | mat26 (glossy black) | front glass plane, lid band |
| `lidBackPanel` | 84 | 36 | mat1 (dark alu) | full-size back of lid |
| `lidBezel` | 82, 100, 91 | 35, 42, 39 | mat11/mat3 (black) | thin frame around glass |
| `appleLogo` | 88 | 38 | mat25 (polished) | small, centered, mid-lid |
| `cameraLens` | 75 | 32 | mat23 (blue, glossy) | top-center, tiny |
| `cameraGlass` | 71 | 30 | mat22 (BLEND α0.4) | top-center, tiny |
| `cameraHousing` | 73, 77, 79 | 31, 33, 34 | mat3/mat24 | top-center cluster |
| `keycaps` | 60 | 26 | mat19 | 51k tris, base, key grid footprint |
| `keyboardDeck` | 62 | 27 | mat20 | base, key well |
| `baseTopPlate` | 56 | 24 | mat17 | base top |
| `trackpad` | 65 | 28 | mat21 | base, front-center, ±0.064 wide |
| `bottomCase` | 35,37,40,43,45,47 | 15–20 | mat11/12/13/14 | flat panels at Y≈−0.008 (underside) |
| `feet` | 11, 13 | 5, 6 | mat4/mat5 | tiny, at front corners |
| `hingeBar` | 97 | 41 | mat9 | spans width at Z≈−0.114, Y≈0 (the visible hinge) |
| `ports/internals` | remaining base nodes | 0–14, 21–25, 29 | various dark metals | clustered at Y≈0 |

> We will **not** rename meshes in Blender. Instead the generated `gltfjsx` component is
> wrapped by a hand-written `Macbook.tsx` that exposes typed refs keyed by these roles,
> resolved by node index against the loaded scene. This keeps us robust if the asset is
> re-exported (indices are stable for this file; we assert the count at load).

---

## 8. Remediation plan

### 8a. Tooling (exact commands)

**Step 1 — Optimize the asset (do this once, commit the result):**

```bash
# Strip unused UV sets, dedup, weld, prune, quantize + meshopt-compress, KTX2 textures.
npx @gltf-transform/cli@latest optimize \
  public/models/macbook.glb \
  public/models/macbook-opt.glb \
  --compress meshopt \
  --texture-compress ktx2 \
  --texture-size 512

# Then explicitly drop the unused secondary UV sets if 'optimize' kept any:
npx @gltf-transform/cli@latest prune public/models/macbook-opt.glb public/models/macbook-opt.glb --keep-attributes false
```

(If KTX2 tooling is unavailable in the build env, fall back to `--texture-compress webp`.
KTX2 is preferred for GPU memory; WebP is the safe minimum.)

**Step 2 — Selective keyboard decimation (optional, big win):** simplify only the
keycap mesh in Blender or via `gltf-transform simplify --ratio 0.5 --error 0.001`
(verify the keys still read at hero camera distance before committing).

**Step 3 — Generate the typed React component:**

```bash
npx gltfjsx@latest public/models/macbook-opt.glb \
  --types \
  --transform \
  --keepnames \
  --output src/components/three/macbook/MacbookModel.tsx
```

`--types` → typed `GLTFResult`; `--transform` → runs a draco/meshopt+texture pass and
writes a `*-transformed.glb`; `--keepnames` → preserves node keys so our index/role map
stays valid.

### 8b. Targets

| Metric | Now | Target | How |
|---|---|---|---|
| File size | 8.1 MB | **≤ 1.8 MB** (stretch 1.3) | meshopt + strip UV sets + KTX2/WebP + keyboard decimate |
| Triangles | 163,822 | ~110,000 | decimate keycaps (−40k) + light cleanup |
| Draw calls | 43 | ≤ 30 | merge duplicate-material static base parts |
| Textures | 10 PNG/JPEG | KTX2/Basis, ≤512² | `--texture-compress ktx2 --texture-size 512` |
| Material count | 27 | ~15 | dedup near-identical anodized-metal mats |

### 8c. Typed component skeleton

```tsx
// src/components/three/macbook/Macbook.tsx
'use client'
import { useGLTF } from '@react-three/drei'
import { useRef, forwardRef, useImperativeHandle } from 'react'
import * as THREE from 'three'
import type { GLTF } from 'three-stdlib'

const MODEL_URL = '/models/macbook-opt.glb'

/** Node indices → semantic roles (see docs/3d-model-analysis.md §7). */
export const MACBOOK_NODES = {
  lidRoot: 102,
  baseRoot: 70,
  screenGlass: 93,
  appleLogo: 88,
  hingeBar: 97,
} as const

/** Measured geometry constants (meters / radians). Calibrate last digits visually. */
export const MACBOOK_GEOM = {
  hinge: new THREE.Vector3(0, 0.0, -0.105),
  openAngle: THREE.MathUtils.degToRad(111),
  display: {
    center: new THREE.Vector3(0, 0.105, -0.15),
    size: new THREE.Vector2(0.27, 0.17), // meters; aspect ≈ 1.59
  },
} as const

export type MacbookHandle = {
  /** 0 = closed, 1 = fully open. Driven by scroll. */
  setLid: (t: number) => void
  /** 0 = screen dark, 1 = full emissive/boot glow. */
  setScreenPower: (t: number) => void
  group: THREE.Group | null
}

type GLTFResult = GLTF & {
  nodes: Record<string, THREE.Mesh>
  materials: Record<string, THREE.Material>
}

export const Macbook = forwardRef<MacbookHandle, JSX.IntrinsicElements['group']>(
  function Macbook(props, ref) {
    const { nodes, materials } = useGLTF(MODEL_URL) as unknown as GLTFResult
    const root = useRef<THREE.Group>(null)
    const lidPivot = useRef<THREE.Group>(null)
    const screenMat = useRef<THREE.MeshStandardMaterial>(null)
    const { hinge, openAngle } = MACBOOK_GEOM

    useImperativeHandle(ref, () => ({
      setLid: (t) => {
        if (lidPivot.current)
          lidPivot.current.rotation.x = THREE.MathUtils.lerp(-openAngle, 0, t)
      },
      setScreenPower: (t) => {
        if (screenMat.current) screenMat.current.emissiveIntensity = t
      },
      group: root.current,
    }))

    return (
      <group ref={root} {...props} dispose={null}>
        {/* BASE — node 70 subtree (rendered from the gltfjsx output, omitted here) */}
        {/* <BaseSubtree nodes={nodes} materials={materials} /> */}

        {/* LID — re-pivoted to the hinge so rotation swings about the right axis */}
        <group position={hinge}>
          <group ref={lidPivot}>
            <group position={hinge.clone().multiplyScalar(-1)}>
              {/* <LidSubtree nodes={nodes} materials={materials} /> (node 102) */}

              {/* OUR additions: emissive "power on" plane + DOM screen live here,
                  glued to the glass so they inherit the lid rotation. */}
              {/* <ScreenSurface matRef={screenMat} /> */}
              {/* <ScreenDOM />  ← <Html> boot, then handoff to real workspace */}
            </group>
          </group>
        </group>
      </group>
    )
  },
)

useGLTF.preload(MODEL_URL)
```

> Note the API shape: the model exposes **imperative `setLid`/`setScreenPower`** so the
> scroll timeline writes to it every frame **without** triggering React re-renders. See
> `architecture.md` (3D↔React boundary) and `animation-plan.md`.

---

## 9. Reproducing this analysis

The scripts used are saved under `scripts/glb/` (move them out of `/tmp` when scaffolding):

- `analyze.mjs` — parses GLB chunks, dumps meshes/materials/nodes/images/animations.
- `world.mjs` — composes node world matrices, computes per-mesh world AABBs, derives the lid/base split, screen plane, and hinge axis.
- `tex.mjs` — texture→image→resolution map and wasted-UV accounting.

Cross-check anytime with: `npm run glb:inspect` (inspects the shipped
`public/models/macbook-opt.glb`). The three scripts above now take an optional path
argument and default to the optimized model; the original they were originally written
against is gone.
