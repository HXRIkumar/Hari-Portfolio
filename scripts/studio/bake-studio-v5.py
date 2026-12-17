"""Bake inspected v5 composition; preserve individually editable source objects."""
import bpy
import math

ROOT='/Users/hari/hari-portfolio'
scene=bpy.context.scene
assert scene.get('studio_v5_authored')
assert not scene.get('studio_v5_baking'), 'Bake stage already prepared'
assert not bpy.app.is_job_running('RENDER') and not bpy.app.is_job_running('OBJECT_BAKE')
copies=[]
for obj in bpy.data.collections['v5 — editable systems studio'].objects:
    duplicate=obj.copy();duplicate.data=obj.data.copy()
    scene.collection.objects.link(duplicate)
    duplicate.name='v5 bake — '+obj.name
    duplicate.hide_set(False);duplicate.hide_render=False
    copies.append(duplicate)
for obj in scene.objects:
    if obj.type in {'MESH','CURVE','FONT'}:
        # The separate animated MacBook is an occluder, never part of the atlas.
        # Keeping it visible gives the mat/desk credible contact and cast shadows.
        obj.hide_render=obj not in copies and obj.name!='Hari — studio floor' and not obj.name.startswith('Object_')
        obj.hide_set(obj.hide_render)
bpy.ops.object.select_all(action='DESELECT')
for obj in copies:obj.select_set(True)
bpy.context.view_layer.objects.active=copies[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
room=bpy.context.object
room.name='Hari — v5 physical studio'
for uv in list(room.data.uv_layers):
    if uv.name!='SourceUV':room.data.uv_layers.remove(uv)
uv=room.data.uv_layers.new(name='BakeUV');room.data.uv_layers.active=uv;uv.active_render=True
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.003)
bpy.ops.object.mode_set(mode='OBJECT')
atlas=bpy.data.images.new('Hari studio — v5 daylight',width=4096,height=4096,alpha=False)
atlas.filepath_raw=ROOT+'/assets/studio/office-daylight-v5.png';atlas.file_format='PNG'
for slot in room.material_slots:
    if not slot.material:continue
    slot.material=slot.material.copy()
    node=slot.material.node_tree.nodes.new('ShaderNodeTexImage');node.image=atlas
    slot.material.node_tree.nodes.active=node;node.select=True
scene.cycles.device='GPU';scene.cycles.samples=768
scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.003
scene.render.bake.margin=24;scene.render.bake.use_clear=True
scene['studio_v5_baking']=True
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets/studio/hari-studio-v5.blend')
bpy.ops.object.bake('INVOKE_DEFAULT',type='DIFFUSE',pass_filter={'COLOR','DIRECT','INDIRECT'})
