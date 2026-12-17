"""Finish bake-office.py once Blender's OBJECT_BAKE job has completed."""
import bpy
import json

assert not bpy.app.is_job_running('OBJECT_BAKE'), 'Bake still running'
scene = bpy.context.scene
room = bpy.data.objects['Hari — baked office']
image = bpy.data.images['Hari studio — daylight atlas']
image.save()
image.pack()
material = bpy.data.materials.new('Hari studio — baked daylight')
material.use_nodes = True
nodes = material.node_tree.nodes
nodes.clear()
texture = nodes.new('ShaderNodeTexImage'); texture.image = image
emission = nodes.new('ShaderNodeEmission')
output = nodes.new('ShaderNodeOutputMaterial')
material.node_tree.links.new(texture.outputs['Color'], emission.inputs['Color'])
material.node_tree.links.new(emission.outputs['Emission'], output.inputs['Surface'])
room.data.materials.clear(); room.data.materials.append(material)
for polygon in room.data.polygons: polygon.material_index = 0

for name, hidden in json.loads(scene['studio_prebake_visibility']).items():
    obj = bpy.data.objects.get(name)
    if obj: obj.hide_render = hidden
# Originals stay intact and hidden; the baked copy is the visible room.
for obj in scene.objects:
    if obj.type in {'MESH','CURVE'} and not obj.name.startswith('Object_') and obj != room and obj.name != 'Hari — studio floor':
        obj.hide_render = True
        obj.hide_set(True)
bpy.data.objects['Hari — hinge'].rotation_euler.x = 1.8500490071139892 * 0.40
bpy.ops.object.select_all(action='DESELECT')
room.select_set(True)
bpy.context.view_layer.objects.active = room
bpy.ops.export_scene.gltf(filepath='/Users/hari/hari-portfolio/assets/studio/office-source.glb',
                         export_format='GLB',use_selection=True,export_apply=True,
                         export_cameras=False,export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath='/Users/hari/hari-portfolio/assets/studio/hari-studio.blend')
scene.render.filepath = '/Users/hari/hari-portfolio/assets/studio/office-poster.png'
bpy.ops.render.render('INVOKE_DEFAULT', write_still=True)
