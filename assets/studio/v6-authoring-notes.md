# V6 source handoff — purposeful studio

Source: `assets/studio/hari-studio-v6.blend`. Previous v1–v5 files and the v5
editable collection remain preserved. The new collection is
`v6 — editable purposeful studio`, with 168 independently editable objects.

## Changes from v5

- The old solid cabinet, two doors and pulls are omitted only from the v6 copy.
  A four-legged oak console has a thin top, two exposed shelves, a low stability
  rail, sparse bound folios, and an actually open paper tray. The right bays are
  intentionally empty. It is scenery, not fake clickable storage.
- The arbitrary node-network print is replaced by an original linen pin-up board
  with the short labels **Discover / Build / Refine**. Clipped paper artifacts
  distinguish a brief, a wireframe study and a review checklist. This is an
  illustrative process study, not a verified architecture diagram or a claim
  about the implementation of a specific project.
- Headphones and stand move together 0.065 Blender units left to clear the
  inherited folio edge. Table, laptop, chair, shelves, rug and lighting remain.
- The new physical mesh has 70,960 triangles (v5 had 72,280). No source geometry
  is decimated and no source notice is removed. New geometry is original; prior
  furniture/foliage and laptop notices still apply.

The board retains its prior footprint, centered at Blender (-0.4, 3.005, 1.62).
The existing runtime study target [-0.4, 1.62, -2.92] still frames it. Suggested
discovery wording: **Process board** / “Making useful things.” Actual explanations
and links must remain accessible DOM, not an interface in a Three.js texture.

`v6-composition-study.png` is a physical Blender composition preview, not a
browser screenshot or final runtime/performance proof.

## Replay (one-shot stages, not idempotent repair scripts)

Start from the preserved, final v5 file. Do not run these against an already
authored v6 source; the stage guards intentionally reject duplicate runs.

1. `scripts/studio/build-studio-v6.py` creates and saves the v6 copy. Inspect it.
2. `scripts/studio/bake-studio-v6.py` creates the evaluated physical duplicate,
   preserves textured foliage `SourceUV`, unwraps `BakeUV`, and starts a 4096²
   diffuse/color/direct/indirect bake at 768 GPU samples. The separately animated
   MacBook remains an occluder but is not joined into the room.
3. After confirmed bake completion, `scripts/studio/finish-studio-v6.py` saves
   the atlas, loads a fresh disk image datablock, packs it, and exports
   `office-source-v6.glb`. Only the export copy drops unused vertex colors and
   non-BakeUV layers. It then starts the 1536², 512-sample denoised shadow render.
4. After that render completes and its image is inspected,
   `scripts/studio/finish-shadow-v6.py` restores normal camera/visibility and saves.
5. Run `scripts/studio/check-v6-source.py` inside Blender and the external source
   pixel/optimization commands below.

```sh
node scripts/studio/check-bake-export.mjs assets/studio/office-source-v6.glb assets/studio/office-daylight-v6.png
node scripts/studio/optimize-office.mjs assets/studio/office-source-v6.glb assets/studio/office-webp-v6.glb
npx @gltf-transform/cli@4.4.0 quantize assets/studio/office-webp-v6.glb public/models/studio/hari-office-v6.glb --quantize-position 16 --quantize-normal 12 --quantize-texcoord 16
node scripts/studio/prepare-shadow.mjs v6
```

Root integration owns the runtime URLs, readable discovery text, browser-captured
posters/share image, and complete fresh release verification. No public deploy
or remote push is part of source authoring.

## Completion record

The diffuse bake (4096², 768 GPU samples), fresh-image source export and matching
shadow render (1536², 512 samples, denoised) are complete. No Blender job remains
active. The final saved source is **154,115,537 bytes**. Source verification passes
**12/12** in `v6-source-inspection.json` and the source atlas comparison reports
mean decoded pixel difference **0** before lossy compression.

The final `public/models/studio/hari-office-v6.glb` is **4,031,424 bytes** with
70,960 triangles, one primitive/material, one 4096² RGB WebP atlas, and only
POSITION/NORMAL/TEXCOORD_0 attributes. The atlas has 16,777,216 decoded pixels.
The prior 5 MiB / 200k triangles / 16 primitives / 32M pixels limits remain
unchanged and all pass. SHA-256:
`4381ed7b09bd7b3ad83edf379b0d82d353fbf786a2a90880b688423f298ae473`.

The prepared `public/models/studio/ground-shadow-v6.webp` is **91,424 bytes**.
The raw shadow is black RGB with meaningful alpha; `v6-shadow-preview.png`
composites it over a neutral background solely for inspection. The large dark
contact patch is beneath the opaque rug; nearby open-console feet and wall
contacts remain present. Runtime alignment uses the unchanged 18-unit
orthographic footprint and existing plane transform.

These are source/asset checks, not browser, accessibility, or FPS claims. The
composition is still a composed studio illustration with static baked lighting,
not real-time GI. The board and archive are scenery; actual content and actions
are DOM. No extra model vendor, paid service, secret, public deployment or remote
push was used. All authoring scripts pass Python compilation and diff checks.
