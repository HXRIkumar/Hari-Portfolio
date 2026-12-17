"""Restore the editable studio after the v2 ground-shadow render completes."""
import bpy
import json

assert not bpy.app.is_job_running('RENDER'), 'Ground-shadow render still running'
scene = bpy.context.scene
restore = json.loads(scene['studio_shadow_restore'])
scene.camera = bpy.data.objects[restore['camera']]
scene.render.resolution_x = restore['resolution_x']
scene.render.resolution_y = restore['resolution_y']
scene.render.film_transparent = restore['transparent']
scene.render.filepath = restore['filepath']
bpy.data.objects['Hari — studio floor'].is_shadow_catcher = False
for name, visible in restore['visible_camera'].items():
    obj = bpy.data.objects.get(name)
    if obj:
        obj.visible_camera = visible
for name, hidden in restore['hide_render'].items():
    obj = bpy.data.objects.get(name)
    if obj:
        obj.hide_render = hidden
bpy.ops.wm.save_as_mainfile(filepath='/Users/hari/hari-portfolio/assets/studio/hari-studio-v2.blend')
