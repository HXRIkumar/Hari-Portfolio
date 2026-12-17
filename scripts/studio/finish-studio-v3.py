"""Finish the v3 bake; preserve editable props, originals, and v2 assets."""
import bpy
import json

assert not bpy.app.is_job_running('OBJECT_BAKE'), 'Wait for the 4K bake'
scene = bpy.context.scene
root = '/Users/hari/hari-portfolio'
room = bpy.data.objects['Hari — field journal studio']
atlas = bpy.data.images['Hari studio — v3 daylight']
atlas.save()
atlas.pack()
physical = room.copy()
physical.data = room.data.copy()
scene.collection.objects.link(physical)
physical.name = 'Hari — v3 physical archive'
physical.hide_render = True
physical.hide_set(True)
material = bpy.data.materials.new('Hari studio — v3 baked daylight')
material.use_nodes = True
nodes = material.node_tree.nodes
nodes.clear()
texture = nodes.new('ShaderNodeTexImage')
texture.image = atlas
emission = nodes.new('ShaderNodeEmission')
output = nodes.new('ShaderNodeOutputMaterial')
material.node_tree.links.new(texture.outputs['Color'], emission.inputs['Color'])
material.node_tree.links.new(emission.outputs['Emission'], output.inputs['Surface'])
room.data.materials.clear()
room.data.materials.append(material)
for polygon in room.data.polygons:
    polygon.material_index = 0
for name, hidden in json.loads(scene['studio_v3_visibility']).items():
    obj = bpy.data.objects.get(name)
    if obj:
        obj.hide_render = hidden
        if name.startswith('Object_'):
            obj.hide_set(False)
for name in ['Hari — baked office', 'Hari — refined office', 'Hari — refined shadow caster']:
    bpy.data.objects[name].hide_render = True
    bpy.data.objects[name].hide_set(True)
room.hide_render = False
room.hide_set(False)
bpy.ops.object.select_all(action='DESELECT')
room.select_set(True)
bpy.context.view_layer.objects.active = room
bpy.ops.export_scene.gltf(filepath=root + '/assets/studio/office-source-v3.glb',
                         export_format='GLB', use_selection=True, export_apply=True,
                         export_cameras=False, export_lights=False)
scene['studio_v3_finished'] = True
bpy.ops.wm.save_as_mainfile(filepath=root + '/assets/studio/hari-studio-v3.blend')
