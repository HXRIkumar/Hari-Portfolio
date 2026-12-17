"""Create a higher-sample, higher-resolution office bake without deleting v1.

Run in the open Hari — Studio scene, then finish-refinement.py after OBJECT_BAKE.
The original .blend and exported v1 GLB remain available for comparison.
"""
import bpy
import json
import math

scene = bpy.context.scene
assert scene.name == 'Hari — Studio'
assert not bpy.app.is_job_running('OBJECT_BAKE')
assert not bpy.app.is_job_running('RENDER')
assert not scene.get('studio_refinement_prepared'), 'Refinement already prepared'
scene['studio_refinement_visibility'] = json.dumps({o.name: o.hide_render for o in scene.objects})
bpy.ops.wm.save_as_mainfile(filepath='/Users/hari/hari-portfolio/assets/studio/hari-studio-v2.blend')

old = bpy.data.objects['Hari — baked office']
old.hide_render = True
old.hide_set(True)
# Clear the table silhouette: give the planter its own patch of floor.
bpy.data.objects['plant'].location.x -= 0.75
bpy.data.objects['plant'].location.y += 0.1

names = ['desk', 'chair_base', 'chair_seat', 'coffee', 'paper', 'paper_stack_1',
         'plant', 'Hari — navy notebook', 'Hari — lamp base',
         'Hari — curved lamp stem', 'Hari — lamp shade',
         'Hari — lamp diffuser', 'Hari — graphite desk mat']
copies = []
for name in names:
    original = bpy.data.objects[name]
    duplicate = original.copy()
    duplicate.data = original.data.copy()
    scene.collection.objects.link(duplicate)
    duplicate.hide_render = False
    duplicate.hide_set(False)
    if name in ['chair_seat', 'chair_base', 'desk', 'coffee']:
        weld = duplicate.modifiers.new('Weld shading seams', 'WELD')
        weld.merge_threshold = 0.0005
        bpy.context.view_layer.objects.active = duplicate
        bpy.ops.object.modifier_move_to_index(modifier=weld.name, index=0)
    if name == 'chair_seat':
        duplicate.modifiers['Soft upholstery edges'].width = 0.055
        duplicate.modifiers['Soft upholstery edges'].segments = 6
    if name == 'desk':
        bevel = duplicate.modifiers.new('Subtle furniture edge', 'BEVEL')
        bevel.width = 0.018
        bevel.segments = 4
        duplicate.modifiers.new('Weighted furniture normals', 'WEIGHTED_NORMAL')
    copies.append(duplicate)
    original.hide_render = True
    original.hide_set(True)

for obj in scene.objects:
    if obj.name.startswith('Object_'):
        obj.hide_render = True

bpy.ops.object.select_all(action='DESELECT')
for obj in copies:
    obj.select_set(True)
bpy.context.view_layer.objects.active = copies[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
room = bpy.context.object
room.name = 'Hari — refined office'
room.data.name = 'Refined office daylight mesh'
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
bpy.ops.object.mode_set(mode='OBJECT')

atlas = bpy.data.images.new('Hari studio — refined daylight', width=4096, height=4096, alpha=False)
atlas.filepath_raw = '/Users/hari/hari-portfolio/assets/studio/office-daylight-v2.png'
atlas.file_format = 'PNG'
for slot in room.material_slots:
    slot.material = slot.material.copy()
    node = slot.material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = atlas
    node.select = True
    slot.material.node_tree.nodes.active = node

# One broad key and a gentle fill; no competing hard shadow directions.
bpy.data.lights['Large window'].energy = 1150
bpy.data.lights['Large window'].size = 5.5
bpy.data.lights['Soft fill'].energy = 300
bpy.data.lights['Soft fill'].size = 7
scene.cycles.samples = 512
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.005
scene.cycles.use_denoising = True
scene.render.bake.margin = 48
scene.render.bake.use_clear = True
scene['studio_refinement_prepared'] = True
bpy.ops.object.bake('INVOKE_DEFAULT', type='DIFFUSE', pass_filter={'COLOR', 'DIRECT', 'INDIRECT'})
