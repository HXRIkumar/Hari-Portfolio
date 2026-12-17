"""Adapt the imported furniture into Hari's brighter, quieter studio.

Keeps reference mesh topology and changes composition, finishes and accessories.
Exports only the room; the animated MacBook remains a separate web asset.
"""
import bpy
import math
from mathutils import Vector

scene = bpy.context.scene

def srgb(hex_color):
    values = [int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values)

def material(name, color, roughness=0.7, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*srgb(color), 1)
    node = mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = mat.diffuse_color
    node.inputs['Roughness'].default_value = roughness
    node.inputs['Metallic'].default_value = metallic
    return mat

ash = material('Ash veneer', 'CBB99B', 0.62)
frame = material('Warm chalk aluminium', 'D8DEDF', 0.4, 0.45)
chair = material('Deep petrol upholstery', '385363', 0.82)
metal = material('Graphite steel', '343E48', 0.35, 0.65)
ceramic = material('Porcelain', 'E1E7E0', 0.25)
green = material('Foliage', '456B50', 0.86)
paper = material('Warm stationery', 'F0EDE5', 0.9)
orange = material('Ochre linen notebook', 'B17F51', 0.85)
navy = material('Navy notebook', '3D5264', 0.8)

desk = bpy.data.objects['desk']
desk.data.materials.clear()
desk.data.materials.append(frame)
desk.data.materials.append(ash)
for poly in desk.data.polygons:
    poly.material_index = 1 if min((desk.matrix_world @ desk.data.vertices[i].co).z for i in poly.vertices) > -0.76 else 0

def assign(name, mat):
    obj = bpy.data.objects[name]
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj

assign('chair_seat', chair)
assign('chair_base', metal)
# Turn the chair out from the desk, opening a clear view of the MacBook.
for name in ['chair_seat', 'chair_base']:
    obj = bpy.data.objects[name]
    center = Vector((0.8, -2.6, -2.0))
    from mathutils import Matrix
    transform = Matrix.Translation(center) @ Matrix.Rotation(math.radians(-18), 4, 'Z') @ Matrix.Translation(-center)
    obj.matrix_world = Matrix.Translation(Vector((1.0, 0.1, 0))) @ transform @ obj.matrix_world

plant = bpy.data.objects['plant']
plant.data.materials.clear()
plant.data.materials.append(green)
plant.data.materials.append(ceramic)
for poly in plant.data.polygons:
    poly.material_index = 1 if max(plant.data.vertices[i].co.z for i in poly.vertices) < -2.16 else 0
plant.location += Vector((-8.25, 0.3, 0))

assign('coffee', ceramic).location += Vector((0.2, 0.3, 0))
assign('paper', paper)
for name in ['paper_holder_bottom','paper_holder_top','paper_stack_2','binder_2']:
    bpy.data.objects[name].hide_render = True
    bpy.data.objects[name].hide_set(True)
assign('paper_stack_1', paper)
binder = assign('binder_1', navy)
# Reuse the binder mesh as a horizontal notebook stack at the left of the desk.
points = [binder.matrix_world @ Vector(c) for c in binder.bound_box]
center = sum(points, Vector()) / 8
from mathutils import Matrix
binder.matrix_world = Matrix.Translation(Vector((-2.75, -0.12, -0.14))) @ Matrix.Rotation(math.pi/2, 4, 'Y') @ Matrix.Translation(-center) @ binder.matrix_world
binder.name = 'Hari — navy notebook'

def cylinder(name, radius, depth, loc, mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=depth, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new('Machined edge', 'BEVEL'); bevel.width = 0.035; bevel.segments = 3
    obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return obj

cylinder('Hari — lamp base', 0.34, 0.06, (1.9, 0.55, -0.45), navy)
curve = bpy.data.curves.new('Lamp stem curve', 'CURVE')
curve.dimensions = '3D'; curve.bevel_depth = 0.025; curve.bevel_resolution = 3
spline = curve.splines.new('BEZIER'); spline.bezier_points.add(2)
for point, coordinate in zip(spline.bezier_points, [(1.9,0.55,-0.42),(1.9,0.55,1.3),(1.32,0.55,1.55)]):
    point.co = coordinate; point.handle_left_type = 'AUTO'; point.handle_right_type = 'AUTO'
stem = bpy.data.objects.new('Hari — curved lamp stem', curve)
scene.collection.objects.link(stem); curve.materials.append(metal)
bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, location=(1.3,0.55,1.43))
shade = bpy.context.object; shade.name = 'Hari — lamp shade'; shade.scale = (0.4,0.4,0.19)
shade.data.materials.append(navy)
for p in shade.data.polygons: p.use_smooth = True
cylinder('Hari — lamp diffuser', 0.31, 0.015, (1.3,0.55,1.29), ceramic)

pad = bpy.data.objects['Hari — graphite desk mat']
pad.data.materials.clear(); pad.data.materials.append(material('Mist felt', '8B9DA2', 0.95))

background = bpy.data.objects['Background']
background.hide_render = True; background.hide_set(True)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-3.33))
ground = bpy.context.object; ground.name = 'Hari — studio floor'
ground.data.materials.append(material('Cloud studio floor', 'E7ECEE', 0.95))

# Smoothing restores the furniture's soft upholstered silhouette under PBR light.
for name in ['chair_seat', 'chair_base', 'coffee', 'plant']:
    obj = bpy.data.objects[name]
    for poly in obj.data.polygons: poly.use_smooth = True
    if name == 'chair_seat':
        bevel = obj.modifiers.new('Soft upholstery edges', 'BEVEL')
        bevel.width = 0.025; bevel.segments = 3
        obj.modifiers.new('Weighted upholstered normals', 'WEIGHTED_NORMAL')
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.4
bpy.data.lights['Large window'].energy = 1100
bpy.data.lights['Soft fill'].energy = 550

# Camera starts a little higher with room around the composition for the UI.
camera = scene.camera
camera.location = (-10.8, -14.6, 9.2)
camera.rotation_euler = (Vector((-0.4, -0.2, -0.9)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.lens = 44
scene.render.resolution_x = 1600; scene.render.resolution_y = 1000
scene.cycles.samples = 48
scene.render.filepath = '/Users/hari/hari-portfolio/assets/studio/office-poster.png'

# Source file remains editable with originals preserved in a separate startup scene.
bpy.ops.wm.save_as_mainfile(filepath='/Users/hari/hari-portfolio/assets/studio/hari-studio.blend')
# Only the adapted office goes to the room GLB. The MacBook is already optimized.
export_names = ['desk','chair_base','chair_seat','coffee','paper','paper_stack_1','plant',
                'Hari — navy notebook','Hari — lamp base','Hari — curved lamp stem',
                'Hari — lamp shade','Hari — lamp diffuser','Hari — graphite desk mat']
bpy.ops.object.select_all(action='DESELECT')
for name in export_names:
    bpy.data.objects[name].select_set(True)
bpy.context.view_layer.objects.active = desk
bpy.ops.export_scene.gltf(filepath='/Users/hari/hari-portfolio/public/models/studio/hari-office.glb',
                         export_format='GLB', use_selection=True, export_apply=True,
                         export_cameras=False, export_lights=False)
bpy.ops.render.render('INVOKE_DEFAULT', write_still=True)
