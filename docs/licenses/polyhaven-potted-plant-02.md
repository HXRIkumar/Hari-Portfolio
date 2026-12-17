# Potted Plant 02 — source and license

Acquired for the editable studio scene on 22 October 2026. This record describes
the untouched source asset, not the final optimized web export.

- Asset: [Potted Plant 02](https://polyhaven.com/a/potted_plant_02)
- Artist: Rico Cilliers; distributed by Poly Haven.
- License: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
  Poly Haven confirms its downloadable 3D assets are CC0 and may be modified,
  redistributed, and used commercially without attribution. We retain this
  voluntary credit for provenance. See [Poly Haven's license](https://polyhaven.com/license).
- Official file metadata: <https://api.polyhaven.com/files/potted_plant_02>
- API terms: <https://github.com/Poly-Haven/Public-API/blob/master/ToS.md>.
  The acquisition helper supplies the identifying user agent
  `HariPortfolioAssetAcquisition/1.0`; the website does not call this API at runtime.
- Download selection: `gltf → 2k → gltf`, including all seven dependencies.
  No example render, website branding, or other non-asset site content is reused.

## Reproduction and integrity

```bash
node scripts/studio/acquire-polyhaven-plant.mjs
node scripts/studio/acquire-polyhaven-plant.mjs --verify
```

Source directory: `assets/studio/reference/polyhaven/potted_plant_02/`.
The existing repository ignore rule excludes this raw acquisition directory from
Git. The helper can reconstruct it; the versioned Blender source and optimized
public assets are maintained separately by the studio pipeline.

`source-manifest.json` retains the selected official download metadata.
`integrity-report.json` records the verified sizes, MD5, SHA-256, and measured
geometry. All eight files match the official size and MD5: **4,876,997 bytes** in
total. Existing files with different hashes cause a failure and are not overwritten.

| Relative path | Bytes | Official MD5 |
| --- | ---: | --- |
| `potted_plant_02_2k.gltf` | 6,653 | `9161f84da94065f5b3888347c0f275ce` |
| `potted_plant_02.bin` | 1,852,244 | `cdbd4619b2596c9c469ad34676085fa8` |
| `textures/potted_plant_02_leaves_diff_2k.jpg` | 584,084 | `96aa3bba976e762eedced66d9832c2a5` |
| `textures/potted_plant_02_leaves_nor_gl_2k.jpg` | 481,780 | `c187345d2875a28be93e61db4dd61558` |
| `textures/potted_plant_02_leaves_rough_2k.jpg` | 435,284 | `0b1e1d0c38da3a5d73dc1274fc739fa0` |
| `textures/potted_plant_02_pot_diff_2k.jpg` | 596,006 | `d7c6055680866af21f73e14a57bbd7d3` |
| `textures/potted_plant_02_pot_nor_gl_2k.jpg` | 494,387 | `0b333cfc921defac311dc9232f2f01b9` |
| `textures/potted_plant_02_pot_rough_2k.jpg` | 426,559 | `08a89ef59d4fd0b19a925cc4d2c512af` |

## Measured source geometry

Measurements come from every glTF `POSITION` vertex after its node world matrix,
not from the rounded dimensions on the asset page. Units are metres in the
source glTF Y-up coordinate system. Blender converts the orientation on import.

- Overall width × height × depth: **0.701157 × 0.841179 × 0.657387 m**.
- World bounds: minimum `(-0.396660, 0.000053, -0.420313)`;
  maximum `(0.304497, 0.841232, 0.237074)`.
- Pot: **0.474148 m** diameter and **0.336142 m** high.
- Three meshes, three primitives, two materials, six 2K JPEG textures.
- 44,794 vertices and 69,806 triangles before optimization.

| Mesh | Vertices | Triangles |
| --- | ---: | ---: |
| `potted_plant_02_pot` | 2,840 | 5,184 |
| `potted_plant_02_leaves` | 7,348 | 10,692 |
| `potted_plant_02_dirt` | 34,606 | 53,930 |

The small dirt surface contains 77% of the triangles. The studio derivative can
simplify that mesh aggressively while retaining the leaf geometry, varied leaf
normals, textured ceramic pot, and overall silhouette. Do not ship this raw
4.88 MB source directly; bake/optimize through the studio pipeline and validate
the final appearance and runtime cost.
