"""Bake the adapted room's soft daylight onto a duplicate mesh, non-destructively.

Run inside the prepared Hari — Studio Blender scene. Once OBJECT_BAKE finishes,
run finish-bake.py. Originals and animated laptop stay separate and editable.
"""
import bpy
import math
import json

scene = bpy.context.scene
assert scene.name == 'Hari — Studio'
assert not bpy.app.is_job_running('RENDER')
assert bpy.data.objects.get('Hari — baked office') is None, 'Bake duplicate already exists'
names = ['desk','chair_base','chair_seat','coffee','paper','paper_stack_1','plant',
         'Hari — navy notebook','Hari — lamp base','Hari — curved lamp stem',
         'Hari — lamp shade','Hari — lamp diffuser','Hari — graphite desk mat']
hidden = {o.name: o.hide_render for o in scene.objects}
scene['studio_prebake_visibility'] = json.dumps(hidden)
duplicates = []
for name in names:
    original = bpy.data.objects[name]
    duplicate = original.copy()
    duplicate.data = original.data.copy()
    scene.collection.objects.link(duplicate)
    duplicate.hide_set(False)
    duplicate.hide_render = False
    if name in ['chair_seat', 'chair_base', 'desk', 'coffee']:
        # Imported glTF splits vertices at shading seams. Weld first so bevels
        # and weighted normals can actually soften the solid furniture edges.
        weld = duplicate.modifiers.new('Weld imported seams', 'WELD')
        weld.merge_threshold = 0.0005
        bpy.context.view_layer.objects.active = duplicate
        bpy.ops.object.modifier_move_to_index(modifier=weld.name, index=0)
        if name == 'chair_seat':
            duplicate.modifiers['Soft upholstery edges'].width = 0.065
            duplicate.modifiers['Soft upholstery edges'].segments = 5
        if name == 'desk':
            bevel = duplicate.modifiers.new('Fine furniture edges', 'BEVEL')
            bevel.width = 0.015
            bevel.segments = 3
            duplicate.modifiers.new('Furniture normals', 'WEIGHTED_NORMAL')
    duplicates.append(duplicate)
    original.hide_render = True
    original.hide_set(True)

# The MacBook moves. Do not bake its keyboard/lid shadow onto the furniture.
for obj in scene.objects:
    if obj.name.startswith('Object_'):
        obj.hide_render = True

bpy.ops.object.select_all(action='DESELECT')
for obj in duplicates: obj.select_set(True)
bpy.context.view_layer.objects.active = duplicates[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
room = bpy.context.object
room.name = 'Hari — baked office'
room.data.name = 'Adapted studio bake mesh'
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.012)
bpy.ops.object.mode_set(mode='OBJECT')

image = bpy.data.images.new('Hari studio — daylight atlas', width=2048, height=2048, alpha=False)
image.filepath_raw = '/Users/hari/hari-portfolio/assets/studio/office-daylight.png'
image.file_format = 'PNG'
for slot in room.material_slots:
    material = slot.material.copy()
    slot.material = material
    node = material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    node.select = True
    material.node_tree.nodes.active = node
scene.cycles.samples = 64
scene.render.bake.margin = 16
scene.render.bake.use_clear = True
bpy.ops.object.bake('INVOKE_DEFAULT', type='DIFFUSE', pass_filter={'COLOR','DIRECT','INDIRECT'})
