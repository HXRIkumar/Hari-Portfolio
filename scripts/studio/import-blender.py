"""Reconstruct the initial studio imports without overwriting the saved scene.

Run with Blender's Python, after prepare-assets.mjs, in a separate fresh file.
This creates and selects a new scene but does not save, export, or render. Existing
scenes remain intact. The authoritative assets/studio/hari-studio.blend should be
opened for normal editing; this helper exists to reproduce the initial setup.

Next stages: finish-blender.py, then restyle-blender.py (both write output files).
Those stages expect the original object names and are intended to run once.
"""

from pathlib import Path
import json
import struct

import bpy


PROJECT = Path(__file__).resolve().parents[2]
SCENE_NAME = "Hari — Studio"
ROOM = PROJECT / "assets/studio/reference"
LAPTOP = PROJECT / "assets/studio/macbook-source.glb"
SOURCES = [ROOM / "environment.glb", ROOM / "decor.glb", LAPTOP]
TEXTURES = [ROOM / "environment.webp", ROOM / "decor.webp"]


def glb_object_names(filepath):
    """Read names before importing so Blender cannot silently append .001."""
    with filepath.open("rb") as handle:
        header = handle.read(20)
        if len(header) != 20:
            raise RuntimeError(f"Truncated GLB: {filepath}")
        magic, version, _length, chunk_length, chunk_type = struct.unpack("<5I", header)
        if magic != 0x46546C67 or version != 2 or chunk_type != 0x4E4F534A:
            raise RuntimeError(f"Expected glTF 2 GLB with JSON first: {filepath}")
        document = json.loads(handle.read(chunk_length))
    return {node["name"] for node in document.get("nodes", []) if "name" in node}


def preflight():
    missing = [str(path) for path in SOURCES + TEXTURES if not path.is_file()]
    if missing:
        raise RuntimeError("Run prepare-assets.mjs first. Missing: " + ", ".join(missing))
    if bpy.context.mode != "OBJECT" or bpy.context.window is None:
        raise RuntimeError("Run from a Blender window in Object mode.")
    if SCENE_NAME in bpy.data.scenes:
        raise RuntimeError("Hari — Studio already exists. Open the saved result or use a separate fresh file.")
    imported_names = set().union(*(glb_object_names(path) for path in SOURCES))
    imported_names.add("MacBook — Hari")
    conflicts = sorted(imported_names.intersection(bpy.data.objects.keys()))
    if conflicts:
        raise RuntimeError("Use a separate fresh file; existing object names conflict: " + ", ".join(conflicts))


def import_objects(filepath):
    before = set(bpy.data.objects)
    outcome = bpy.ops.import_scene.gltf(
        filepath=str(filepath),
        import_pack_images=True,
        import_scene_as_collection=False,
    )
    if "FINISHED" not in outcome:
        raise RuntimeError(f"Import did not finish: {filepath}")
    return [obj for obj in bpy.data.objects if obj not in before]


def baked_reference_material(name, texture):
    """Reference-stage emission; restyle-blender.py replaces visible finishes."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    image = bpy.data.images.load(str(texture), check_existing=True)
    image.colorspace_settings.name = "sRGB"
    image.pack()
    image_node = nodes.new("ShaderNodeTexImage")
    image_node.image = image
    emission = nodes.new("ShaderNodeEmission")
    output = nodes.new("ShaderNodeOutputMaterial")
    material.node_tree.links.new(image_node.outputs["Color"], emission.inputs["Color"])
    material.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def main():
    preflight()
    previous_scene = bpy.context.scene
    scene = bpy.data.scenes.new(SCENE_NAME)
    bpy.context.window.scene = scene
    try:
        for model, texture, label in zip(SOURCES[:2], TEXTURES, ["Environment", "Decor"]):
            objects = import_objects(model)
            material = baked_reference_material(f"Reference baked — {label}", texture)
            for obj in objects:
                if obj.type == "MESH":
                    obj.data.materials.clear()
                    obj.data.materials.append(material)

        laptop_objects = import_objects(LAPTOP)
        laptop_roots = [obj for obj in laptop_objects if obj.parent is None]
        wrapper = bpy.data.objects.new("MacBook — Hari", None)
        scene.collection.objects.link(wrapper)
        for obj in laptop_roots:
            world = obj.matrix_world.copy()
            obj.parent = wrapper
            obj.matrix_world = world
        # glTF Y-up becomes Blender Z-up: web [0, -0.43, 0.32].
        wrapper.location = (0, -0.32, -0.43)
        wrapper.scale = (7.2, 7.2, 7.2)
        bpy.context.view_layer.update()
        bpy.ops.object.select_all(action="DESELECT")
        wrapper.select_set(True)
        bpy.context.view_layer.objects.active = wrapper
    except Exception:
        # Preserve a partial import for inspection; never delete user's data.
        bpy.context.window.scene = previous_scene
        raise
    return {"scene": scene.name, "objects": len(scene.objects), "saved": False}


if __name__ == "__main__":
    result = main()
    print(result)
