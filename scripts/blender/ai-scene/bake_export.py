"""
Bake the static lighting of the AI scene and export the web GLB.

Headless only (the bake blocks Blender for a few minutes):
    /Applications/Blender.app/Contents/MacOS/Blender -b assets/ai-scene/ai-scene.blend \
        -P scripts/blender/ai-scene/bake_export.py -- --out assets/ai-scene/build [--size 4096] [--samples 384]

Outputs (in --out):
    baked-sleds.png     (SIZE/2)² bake of the project sleds (their own, denser atlas)
    baked.png           SIZE² display-referred bake (COMBINED from the hero camera, AgX applied),
                        BakeUV of the `Static` mesh. Rendered unlit at runtime (<Canvas flat>).
    ai-scene-source.glb meshes: Static, Glow, Cells, Streams, Glass, Tool_*; empty `Scene meta`
    bake.json           bake settings + triangle counts

The source .blend is never overwritten.
"""
import json
import math
import os
import sys
import time

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(arg("--out", "assets/ai-scene/build"))
SIZE = int(arg("--size", "4096"))
SAMPLES = int(arg("--samples", "384"))
os.makedirs(OUT, exist_ok=True)
t0 = time.time()

scene = bpy.context.scene
root = bpy.data.collections["AI Scene"]


def objs(role):
    return [o for o in root.all_objects if o.get("role") == role]


def join(objects, name):
    """Duplicate + join (sources stay untouched)."""
    dupes = []
    for o in objects:
        d = o.copy()
        d.data = o.data.copy()
        scene.collection.objects.link(d)
        d.matrix_world = o.matrix_world.copy()
        dupes.append(d)
    with bpy.context.temp_override(active_object=dupes[0], selected_editable_objects=dupes,
                                   selected_objects=dupes, object=dupes[0]):
        bpy.ops.object.join()
    j = dupes[0]
    j.name = j.data.name = name
    return j


# ---- Cycles on the GPU ------------------------------------------------------------
prefs = bpy.context.preferences.addons["cycles"].preferences
for backend in ("METAL", "OPTIX", "CUDA", "HIP"):
    try:
        prefs.compute_device_type = backend
        prefs.get_devices()
        if any(d.type == backend for d in prefs.devices):
            break
    except TypeError:
        continue
for d in prefs.devices:
    d.use = True
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.004
scene.cycles.max_bounces = 6

# Glass and orbiting tools never occlude the bake (they move / are see-through at runtime).
for o in objs("glass") + objs("tool"):
    o.visible_shadow = False
    o.visible_diffuse = False
    o.visible_glossy = False
    o.visible_transmission = False

# ---- Bake targets: one joined static mesh + one object per project sled -------------------
import bmesh  # noqa: E402

meta_obj = bpy.data.objects["Scene meta"]
sled_info = json.loads(meta_obj.get("sleds", '{"project_sleds": [], "slide": 0.8}'))
static = join(objs("static"), "Static")
sleds = []
for index in sled_info["project_sleds"]:
    parts = [o for o in objs("sled") if o.get("sled_index") == index]
    if not parts:
        continue
    sled = join(parts, f"Sled_{index}")
    sled["role"] = "sled"
    sled["sled_index"] = index
    sleds.append(sled)
for o in objs("static") + objs("sled"):
    o.hide_render = True  # the joined copies stand in for them during the bake
targets = [static] + sleds


def prepare(obj):
    me = obj.data
    for uv in list(me.uv_layers):
        me.uv_layers.remove(uv)
    me.uv_layers.active = me.uv_layers.new(name="BakeUV")
    # Faces pointing down are never seen from above: drop them (triangles + atlas space).
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    down = [f for f in bm.faces if (obj.matrix_world.to_3x3() @ f.normal).z < -0.7]
    bmesh.ops.delete(bm, geom=down, context="FACES")
    bm.to_mesh(me)
    bm.free()


for obj in targets:
    prepare(obj)


def selection(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    return bpy.context.temp_override(active_object=objects[0], object=objects[0], selected_objects=objects,
                                     selected_editable_objects=objects)


def unwrap(objects):
    """Smart-project + concave packing across `objects` into one UV square."""
    with selection(objects):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0,
                                 correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.pack_islands(rotate=True, rotate_method="ANY", scale=True, margin_method="SCALED",
                                margin=0.003, shape_method="CONCAVE")
        bpy.ops.object.mode_set(mode="OBJECT")


def target_image(name, size, materials):
    image = bpy.data.images.new(name, size, size, alpha=False, float_buffer=True)
    image.colorspace_settings.name = "Linear Rec.709"
    for mat in materials:
        nt = mat.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = image
        nt.nodes.active = node
    return image


# The room gets the big atlas; the project sleds (seen in close-up) get their own,
# much denser one. Sleds use single-user material copies so each bake has its own target.
for sled in sleds:
    for slot in sled.material_slots:
        slot.material = slot.material.copy()
        slot.material.name = slot.material.name.split('.')[0] + ' (sled)'
unwrap([static])
if sleds:
    unwrap(sleds)
SLED_SIZE = max(512, SIZE // 2)
img = target_image("AI lightmap (float)", SIZE, {slot.material for slot in static.material_slots})
sled_img = target_image("AI sleds (float)", SLED_SIZE, {slot.material for o in sleds for slot in o.material_slots}) if sleds else None
baked_materials = {slot.material for o in targets for slot in o.material_slots}

scene.render.bake.margin = 16
scene.render.bake.margin_type = "EXTEND"
# The camera flies through the scene, so bake view-independent lighting.
scene.render.bake.view_from = "ABOVE_SURFACE"
scene.render.bake.target = "IMAGE_TEXTURES"
print(f"BAKE start {SIZE}² @ {SAMPLES} spp (static) + {SLED_SIZE}² ({len(sleds)} sleds)", flush=True)
# Pass A: the room with every sled pushed in.
with selection([static]):
    bpy.ops.object.bake(type="COMBINED", margin=16, use_clear=True)
print(f"BAKE pass A {time.time() - t0:.0f}s", flush=True)
# Pass B: sleds pulled out so the GPU node revealed at runtime is lit. Alternate sleds
# go out together, so no sled ever shadows a neighbour (at runtime one is out at a time).
if sleds:
    slide = sled_info["slide"]
    groups = [sleds[0::2], sleds[1::2]]
    for n, group in enumerate(g for g in groups if g):
        for o in group:
            o.location.y -= slide
        with selection(group):
            bpy.ops.object.bake(type="COMBINED", margin=8, use_clear=(n == 0))
        for o in group:
            o.location.y += slide
        print(f"BAKE pass B{n + 1} {time.time() - t0:.0f}s", flush=True)
print(f"BAKE done in {time.time() - t0:.0f}s", flush=True)

# ---- Save display-referred (AgX applied, exactly like the Cycles render) -------------------
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
img.save_render(filepath=os.path.join(OUT, "baked.png"), scene=scene)
if sled_img:
    sled_img.save_render(filepath=os.path.join(OUT, "baked-sleds.png"), scene=scene)

# ---- Export meshes ------------------------------------------------------------------
for mat in baked_materials:  # the atlas ships separately as WebP
    nt = mat.node_tree
    for n in [n for n in nt.nodes if n.type == "TEX_IMAGE"]:
        nt.nodes.remove(n)

export = [static] + sleds
for role, name in (("glow", "Glow"), ("cells", "Cells"), ("stream", "Streams"), ("glass", "Glass")):
    j = join(objs(role), name)
    if j.data.color_attributes.get("Tag"):
        j.data.color_attributes.active_color = j.data.color_attributes["Tag"]
    export.append(j)
for o in objs("tool"):
    d = o.copy()
    d.data = o.data.copy()
    d.name = "Tool_" + o.name.split(" ", 1)[1]
    scene.collection.objects.link(d)
    export.append(d)
meta = bpy.data.objects["Scene meta"]
export.append(meta)

bpy.ops.object.select_all(action="DESELECT")
for o in export:
    o.hide_render = False
    o.hide_set(False)
    o.select_set(True)
bpy.context.view_layer.objects.active = static
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "ai-scene-source.glb"), export_format="GLB", use_selection=True,
    export_apply=True, export_extras=True, export_cameras=False, export_lights=False,
    export_vertex_color="NAME", export_vertex_color_name="Tag", export_all_vertex_colors=False, export_normals=True, export_texcoords=True,
    export_materials="EXPORT", export_yup=True,
)

info = {
    "view_transform": scene.view_settings.view_transform,
    "look": scene.view_settings.look,
    "bake_size": SIZE,
    "samples": SAMPLES,
    "seconds": round(time.time() - t0, 1),
    "tris": {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in export if o.type == "MESH"},
}
with open(os.path.join(OUT, "bake.json"), "w") as f:
    json.dump(info, f, indent=2)
print("EXPORT done", json.dumps(info), flush=True)
