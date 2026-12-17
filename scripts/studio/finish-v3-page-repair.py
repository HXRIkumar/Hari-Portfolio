"""Publish the corrected journal bake after repair-v3-page.py finishes."""
import bpy
import json
assert not bpy.app.is_job_running('OBJECT_BAKE')
scene = bpy.context.scene
root = '/Users/hari/hari-portfolio'
physical = bpy.data.objects['Hari — v3 physical archive']
atlas = physical.material_slots[0].material.node_tree.nodes.active.image
atlas.filepath_raw = root + '/assets/studio/office-daylight-v3.png'
atlas.save()
atlas.pack()
# A previously packed image can retain the pre-repair bytes in glTF export.
# Reload the saved result so the exported image is exactly the verified disk bake.
atlas = bpy.data.images.load(atlas.filepath_raw, check_existing=False)
atlas.name = 'Hari studio — corrected disk bake'
atlas.pack()
room = bpy.data.objects['Hari — field journal studio']
for node in room.data.materials[0].node_tree.nodes:
    if node.type == 'TEX_IMAGE':
        node.image = atlas
physical.hide_render = True
physical.hide_set(True)
room.hide_render = False
room.hide_set(False)
for name, hidden in json.loads(scene['studio_v3_visibility']).items():
    if name.startswith('Object_'):
        bpy.data.objects[name].hide_render = hidden
        bpy.data.objects[name].hide_set(False)
bpy.ops.object.select_all(action='DESELECT')
room.select_set(True)
bpy.context.view_layer.objects.active = room
bpy.ops.export_scene.gltf(filepath=root + '/assets/studio/office-source-v3.glb',
                         export_format='GLB', use_selection=True, export_apply=True,
                         export_cameras=False, export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=root + '/assets/studio/hari-studio-v3.blend')
