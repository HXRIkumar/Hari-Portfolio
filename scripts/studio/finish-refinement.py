"""Export the finished v2 daylight bake and prepare a transparent ground shadow."""
import bpy
import json
from mathutils import Vector

assert not bpy.app.is_job_running('OBJECT_BAKE'), 'Wait for the bake to finish'
scene = bpy.context.scene
room = bpy.data.objects['Hari — refined office']
atlas = bpy.data.images['Hari studio — refined daylight']
atlas.save()
atlas.pack()
# Preserve physical materials on a hidden duplicate for the shadow render.
# Rendering the emissive, already-lit atlas would incorrectly light the floor.
shadow_room = room.copy()
shadow_room.data = room.data.copy()
scene.collection.objects.link(shadow_room)
shadow_room.name = 'Hari — refined shadow caster'
shadow_room.hide_render = True
shadow_room.hide_set(True)
material = bpy.data.materials.new('Hari studio — refined baked daylight')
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

for name, hidden in json.loads(scene['studio_refinement_visibility']).items():
    obj = bpy.data.objects.get(name)
    if obj:
        obj.hide_render = hidden
bpy.data.objects['Hari — baked office'].hide_render = True
bpy.data.objects['Hari — baked office'].hide_set(True)
room.hide_render = False
room.hide_set(False)
bpy.ops.object.select_all(action='DESELECT')
room.select_set(True)
bpy.context.view_layer.objects.active = room
bpy.ops.export_scene.gltf(filepath='/Users/hari/hari-portfolio/assets/studio/office-source-v2.glb',
                         export_format='GLB', use_selection=True, export_apply=True,
                         export_cameras=False, export_lights=False)

# Render real, denoised area-light shadows once. They need no live shadow maps.
floor = bpy.data.objects['Hari — studio floor']
scene['studio_shadow_restore'] = json.dumps({
    'camera': scene.camera.name,
    'resolution_x': scene.render.resolution_x, 'resolution_y': scene.render.resolution_y,
    'transparent': scene.render.film_transparent, 'filepath': scene.render.filepath,
    'visible_camera': {o.name: o.visible_camera for o in scene.objects if o.type in {'MESH', 'CURVE'}},
    'hide_render': {o.name: o.hide_render for o in scene.objects},
})
room.hide_render = True
shadow_room.hide_render = False
for obj in scene.objects:
    if obj.type in {'MESH', 'CURVE'} and obj != floor:
        obj.visible_camera = False
floor.is_shadow_catcher = True
camera_data = bpy.data.cameras.new('Ground shadow orthographic')
camera = bpy.data.objects.new('Hari — shadow bake camera', camera_data)
scene.collection.objects.link(camera)
camera.location = (0, -0.5, 15)
camera.rotation_euler = (Vector((0, -0.5, -3.33)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 18
scene.camera = camera
scene.render.resolution_x = 1536
scene.render.resolution_y = 1536
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.cycles.samples = 256
scene.cycles.device = 'GPU'
scene.cycles.use_denoising = True
scene.render.filepath = '/Users/hari/hari-portfolio/assets/studio/ground-shadow-v2.png'
bpy.ops.render.render('INVOKE_DEFAULT', write_still=True)
