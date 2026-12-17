"""Restore the editable v4 file after its ground-shadow render."""
import bpy
import json

assert not bpy.app.is_job_running('RENDER')
scene = bpy.context.scene
restore = json.loads(scene['studio_v4_shadow_restore'])
scene.camera = bpy.data.objects[restore['camera']]
scene.render.resolution_x = restore['resolution_x']
scene.render.resolution_y = restore['resolution_y']
scene.render.film_transparent = restore['transparent']
scene.render.filepath = restore['filepath']
bpy.data.objects['Hari — studio floor'].is_shadow_catcher = False
for name, value in restore['visible_camera'].items():
    bpy.data.objects[name].visible_camera = value
for name, value in restore['hide_render'].items():
    bpy.data.objects[name].hide_render = value
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath='/Users/hari/hari-portfolio/assets/studio/hari-studio-v4.blend')
