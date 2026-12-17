# Studio source record

Current editable source: **`assets/studio/hari-studio-v6.blend`**. The v6
candidate refines the open plaster-and-oak room with open archive shelving and
an original Discover/Build/Refine process board, retaining the rug, chair details
and generic desk/audio tools. The smaller
chalk shelf planter reuses the CC0 foliage by Rico Cilliers; its
[source record](licenses/polyhaven-potted-plant-02.md) is retained. Read
[STUDIO-V6.md](STUDIO-V6.md) for the current authoring/export pipeline and
verification status. Earlier sources remain preserved; [STUDIO-V5.md](STUDIO-V5.md)
records the preceding version. The v1/v2 pipeline below is historical, not the
current asset selection or current release evidence.

Hari approved the implementation and reuse of Henry Heffernan's code and assets on
26 September 2026, reporting direct permission from Henry for this portfolio.
The private chat screenshots are not part of the website or public repository.

## Reused resources

- [Henry's outer portfolio](https://github.com/henryjeff/portfolio-website): environment
  and decor GLBs supplied the furniture topology. Baked environment and modified
  decor textures were imported for the initial reference study. The adapted
  room is a Blender remodel with new PBR materials and composition. Its new
  daylight atlas is baked onto a separate duplicate, then exported as
  a versioned room GLB (`public/models/studio/hari-office-v6.glb` for the current
  candidate); it does not use the original baked office
  textures for its visible furniture. The office-to-screen camera concept is
  adapted to React Three Fiber. MIT notice retained at
  `docs/licenses/henry-portfolio-MIT.txt` in the project source.
- [Henry's inner OS](https://github.com/henryjeff/portfolio-inner-site): studied for
  window lifecycle, stacking, dock/taskbar restoration and desktop interaction.
  Hari's macOS-inspired UI uses the existing portfolio's typed project data.
- Original credits in Henry's inner OS identify **Henry Heffernan** for texturing,
  composition and UV, and **Sean Nicolas** for environment models. These source
  credits are retained here with the project's license records. The retro computer is replaced
  by the portfolio's existing MacBook model; no personal content or résumé from
  Henry's portfolio is used as Hari's work.
- Existing MacBook: `public/models/macbook-opt.glb`, documented in
  `3d-model-analysis.md`. A pre-compression source is recovered from the local git
  history for Blender editing and kept outside `public/`.

`scripts/studio/prepare-assets.mjs <reference-checkout>` prepares source assets in
`assets/studio/reference/`, outside the public website.
The reference repositories and a full pre-change working-copy archive are stored
in `/Users/hari/.local/share/portfolio-references/`.

## Historical v1/v2 Blender work and reproduction

The authoritative editable result at this stage was `assets/studio/hari-studio-v2.blend`.
The first `hari-studio.blend` and v1 runtime export remain preserved. Its
`Hari — Studio` scene contains the adapted office and separate MacBook; the
original startup `Scene` remains in the file. The rebuild changes the desk to ash
and chalk aluminium, the chair to petrol upholstery/graphite steel, repositions
the plant, turns the chair outward, rearranges notebooks and adds a curved lamp
and felt desk mat. The runtime room GLB is a separate duplicate with its newly
baked lighting and excludes the laptop, camera and lights. Original furniture
objects remain preserved in the editable file; the web scene renders the
already-optimized MacBook separately.

The preparation sequence is recorded in `scripts/studio/`:

1. `prepare-assets.mjs` prepares reference GLBs/textures and the uncompressed
   MacBook source from local git history.
2. `import-blender.py` reconstructs the initial imports in a new scene and leaves
   all existing scenes intact. It refuses an existing target scene or conflicting
   object names; it does not save or export. It is a reconstruction helper,
   statically checked but not replayed over the authoritative scene.
3. `finish-blender.py` adds the desk mat, hinge setup, studio lights/camera and
   initial render. `restyle-blender.py` changes the composition/materials, adds
   the lamp, saves the editable scene, exports `hari-office.glb` and renders.
   These two scripts are one-time stages, not idempotent reruns; inspect their
   output paths before using them for a new version.
4. `bake-office.py` duplicates the furniture, makes its mesh/material data
   independent, joins and UV-unwraps the duplicate, and bakes a 2048 pixel diffuse
   atlas including new direct/indirect lighting. The moving MacBook is excluded
   so its shadow is not fixed in the room texture. Existing furniture is hidden,
   not deleted. Run `finish-bake.py` only after the bake job finishes: it packs
   the atlas, gives the duplicate its final baked material, exports
   `assets/studio/office-source.glb` and saves the editable scene.
5. The refinement uses `refine-bake.py` to save a separate v2 scene, improve plant
   spacing and shading, and bake a 4096 px daylight atlas at 512 CPU samples onto
   new duplicate geometry. `finish-refinement.py` packs that atlas and exports
   `assets/studio/office-source-v2.glb`. The moving laptop remains separate.
6. `finish-refinement.py` also renders a transparent, denoised area-light ground
   shadow at 1536 × 1536 / 256 GPU samples, using a physical-material duplicate
   instead of the emissive baked furniture. After completion, `finish-shadow.py`
   restores the editable scene's camera/visibility and saves `hari-studio-v2.blend`.
   `prepare-shadow.mjs` feathers the outer 18% of alpha, applies 0.72 opacity,
   and writes `public/models/studio/ground-shadow-v2.webp`. The browser maps it
   onto an 18 × 18 plane; no runtime ContactShadows pass is needed.
7. `optimize-office.mjs` replaces the export's lighting PNG with WebP quality 92
   while preserving geometry. Pass `assets/studio/office-source-v2.glb` and
   `public/models/studio/hari-office-v2.glb` explicitly for v2; its default paths
   still name v1. The earlier v1 export used quality 88.
8. `capture-poster.py` captures the final browser canvas into the v2 poster PNG;
   `prepare-poster.mjs` compresses it into versioned 1600/800 px WebP at quality
   92/90 (`office-v2.webp` / `office-small-v2.webp`). Matching the runtime
   renderer avoids a Blender/Three color-management change on canvas handoff.
   The poster contains the Blender-authored scene, not a copied website image.

The v2 model, ground shadow and runtime posters were completed. The editable v2
file has its scene restored and image dependencies packed. Local production
browser/performance checks were completed; see `STUDIO-REFINEMENT.md` for the
recorded results and limits. No public deployment is claimed.

The desktop's `public/wallpapers/graphite.jpg` is an unchanged copy of the owner's
supplied 736 × 478 JPEG, not sourced from Henry's site. Aurora and Midnight remain
CSS wallpaper choices. Source attribution here is distinct from the Hari-branded
visitor-facing desktop.

Current studio appearance is a substantive adaptation of the source furniture,
not a claim that its underlying topology was created entirely from scratch.
Private permission screenshots stay outside website assets. Provenance and full
source notices are preserved in this record and `docs/licenses/`; the public
desktop presents Hari's “This Mac” app without a Credits launcher.

## Direction

The office is the homepage. A single Enter action moves toward the MacBook, opens
its lid and hands off to a real DOM desktop. The finished screen is projected into
the laptop bezel and can expand to the full viewport. `/os` opens the desktop
directly. Mobile, reduced motion, Save-Data and unsupported WebGL skip scene
loading. A runtime WebGL failure also opens the DOM desktop, although scene bytes
may already have been loaded before the failure.

Studio palette: cloud `#edf1f5`, graphite `#1d2735`, secondary slate `#596576`,
glass `#f7f9fc`, focus blue `#096ee8`, warm paper `#f7e5cc`.
Satoshi supplies the restrained display type; system/Geist Sans supplies the OS
interface, with Geist Mono for shortcuts and the optional terminal.

The signature is the continuous office-to-MacBook transition. The surrounding
type and controls stay quiet; the user's own project screenshots carry the color.
