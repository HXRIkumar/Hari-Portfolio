"""Finish the imported reference studio in the connected Blender scene.

Run after importing environment, decor and the uncompressed MacBook source.
The original startup scene remains in the blend file.
"""
import bpy
import math
from mathutils import Vector

scene = bpy.context.scene

def surface(name, color, roughness=0.5):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    return mat

# A graphite desk mat makes the MacBook belong to the reused office composition.
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.25, -0.49))
pad = bpy.context.object
pad.name = 'Hari — graphite desk mat'
pad.dimensions = (2.95, 2.35, 0.035)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
pad.data.materials.append(surface('Graphite felt', (0.09, 0.12, 0.16), 0.95))
bevel = pad.modifiers.new('Soft bound edge', 'BEVEL')
bevel.width = 0.07
bevel.segments = 4
pad.modifiers.new('Weighted corner normals', 'WEIGHTED_NORMAL')

# Present the laptop slightly open in the entrance poster, then open it in R3F.
lid_names = {'Object_83','Object_85','Object_87','Object_89','Object_91','Object_94',
             'Object_96','Object_98','Object_100','Object_103','Object_105','Object_109','Object_111'}
lids = [o for o in scene.objects if o.name in lid_names]
points = [o.matrix_world @ Vector(c) for o in lids for c in o.bound_box]
pivot = bpy.data.objects.new('Hari — hinge', None)
scene.collection.objects.link(pivot)
pivot.location = (0, min(p.y for p in points), min(p.z for p in points))
bpy.context.view_layer.update()
for obj in lids:
    world = obj.matrix_world.copy()
    obj.parent = pivot
    obj.matrix_world = world
pivot.rotation_euler.x = math.radians(106) * 0.72

world = bpy.data.worlds.new('Hari studio daylight')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.82, 0.95, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.7
scene.world = world
for name, loc, energy, size, color in [
    ('Large window', (-5, -3, 8), 1800, 7, (1.0, 0.96, 0.90)),
    ('Soft fill', (4, -1, 4), 950, 5, (0.77, 0.85, 1.0)),
]:
    light = bpy.data.lights.new(name, 'AREA')
    light.energy, light.shape, light.size, light.color = energy, 'DISK', size, color
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector((0, 0, 0)) - obj.location).to_track_quat('-Z', 'Y').to_euler()

camera_data = bpy.data.cameras.new('Studio camera')
camera = bpy.data.objects.new('Studio camera', camera_data)
scene.collection.objects.link(camera)
camera.location = (-10.5, -13.5, 8.5)
camera.rotation_euler = (Vector((0.4, -0.4, -1.15)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera_data.type = 'PERSP'
camera_data.lens = 47
scene.camera = camera
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 1000
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = '/Users/hari/hari-portfolio/assets/studio/office-poster.png'
bpy.ops.wm.save_as_mainfile(filepath='/Users/hari/hari-portfolio/assets/studio/hari-studio.blend')
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.region_3d.view_perspective = 'CAMERA'
        area.spaces.active.shading.type = 'MATERIAL'
bpy.ops.render.render('INVOKE_DEFAULT', write_still=True)
