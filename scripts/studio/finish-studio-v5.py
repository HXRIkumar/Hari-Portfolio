"""Export v5 from fresh disk bake, then render matching physical ground shadow."""
import bpy
import json
from mathutils import Vector

ROOT='/Users/hari/hari-portfolio'
scene=bpy.context.scene
assert not bpy.app.is_job_running('OBJECT_BAKE') and not bpy.app.is_job_running('RENDER')
assert scene.get('studio_v5_baking') and not scene.get('studio_v5_exported')
physical=bpy.data.objects['Hari — v5 physical studio']
atlas=bpy.data.images['Hari studio — v5 daylight'];atlas.save()
atlas=bpy.data.images.load(atlas.filepath_raw,check_existing=False)
atlas.name='Hari studio — v5 verified disk bake';atlas.pack()
room=physical.copy();room.data=physical.data.copy();scene.collection.objects.link(room)
room.name='Hari — systems studio v5'
# The emission atlas contains the final surface color. Inherited vertex-color
# layers are unused by this material; keep them only on the editable source.
for attribute in list(room.data.color_attributes):
    room.data.color_attributes.remove(attribute)
for uv in list(room.data.uv_layers):
    if uv.name!='BakeUV':room.data.uv_layers.remove(uv)
room.data.uv_layers.active_index=0
mat=bpy.data.materials.new('Hari studio — v5 baked daylight');mat.use_nodes=True
nodes=mat.node_tree.nodes;nodes.clear()
tex=nodes.new('ShaderNodeTexImage');tex.image=atlas
emission=nodes.new('ShaderNodeEmission');output=nodes.new('ShaderNodeOutputMaterial')
mat.node_tree.links.new(tex.outputs['Color'],emission.inputs['Color'])
mat.node_tree.links.new(emission.outputs['Emission'],output.inputs['Surface'])
room.data.materials.clear();room.data.materials.append(mat)
for face in room.data.polygons:face.material_index=0
bpy.ops.object.select_all(action='DESELECT');room.select_set(True);bpy.context.view_layer.objects.active=room
bpy.ops.export_scene.gltf(filepath=ROOT+'/assets/studio/office-source-v5.glb',export_format='GLB',use_selection=True,export_apply=True,export_cameras=False,export_lights=False)
physical.hide_render=True;physical.hide_set(True)
for obj in scene.objects:
    if obj.name.startswith('Object_'):obj.hide_render=False;obj.hide_set(False)
scene['studio_v5_exported']=True
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets/studio/hari-studio-v5.blend')
floor=bpy.data.objects['Hari — studio floor']
scene['studio_v5_shadow_restore']=json.dumps({'camera':scene.camera.name,'resolution_x':scene.render.resolution_x,'resolution_y':scene.render.resolution_y,'transparent':scene.render.film_transparent,'filepath':scene.render.filepath,'visible_camera':{o.name:o.visible_camera for o in scene.objects if o.type in {'MESH','CURVE'}},'hide_render':{o.name:o.hide_render for o in scene.objects}})
room.hide_render=True;physical.hide_render=False
for obj in scene.objects:
    if obj.type in {'MESH','CURVE'} and obj!=floor:obj.visible_camera=False
floor.is_shadow_catcher=True
camera=bpy.data.objects['Hari — shadow bake camera'];camera.location=(0,-.5,15)
camera.rotation_euler=(Vector((0,-.5,-3.33))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO';camera.data.ortho_scale=18;scene.camera=camera
scene.render.resolution_x=1536;scene.render.resolution_y=1536;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.cycles.samples=512;scene.cycles.use_denoising=True
scene.render.filepath=ROOT+'/assets/studio/ground-shadow-v5.png'
bpy.ops.render.render('INVOKE_DEFAULT',write_still=True)
