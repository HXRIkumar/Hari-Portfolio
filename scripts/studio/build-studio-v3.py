"""Author the field-journal studio, preserving both earlier .blend revisions.

Run through Blender MCP in Hari — Studio. Complete with finish-studio-v3.py
after OBJECT_BAKE stops. All added stationery remains editable in its collection.
The illustrated pages are physical props, never a texture-based website UI.
"""
import bpy
import math
import json

scene = bpy.context.scene
assert scene.name == 'Hari — Studio'
assert not bpy.app.is_job_running('OBJECT_BAKE')
assert not bpy.app.is_job_running('RENDER')
assert not scene.get('studio_v3_prepared'), 'v3 already prepared; do not duplicate'
root = '/Users/hari/hari-portfolio'
bpy.ops.wm.save_as_mainfile(filepath=root + '/assets/studio/hari-studio-v3.blend')
scene['studio_v3_visibility'] = json.dumps({o.name: o.hide_render for o in scene.objects})

collection = bpy.data.collections.new('v3 — editable field journal')
scene.collection.children.link(collection)
props = []

def material(name, color, roughness=.7):
    mat = bpy.data.materials.new('v3 — ' + name)
    mat.use_nodes = True
    rgb = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    rgb = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb]
    mat.diffuse_color = (*rgb, 1)
    node = mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = mat.diffuse_color
    node.inputs['Roughness'].default_value = roughness
    return mat

paper = material('cotton paper', 'EEECE4')
linen = material('slate linen', '314958')
ink = material('blueprint ink', '507289')
brass = material('warm brass', 'B89B68', .34)
coffee = material('coffee surface', '37251D', .24)

def collect(obj, name, mat):
    obj.name = 'v3 — ' + name
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collection.objects.link(obj)
    obj.data.materials.append(mat)
    props.append(obj)
    return obj

def block(name, loc, scale, mat, bevel=.008):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = collect(bpy.context.object, name, mat)
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('Soft physical edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        obj.modifiers.new('Weighted surface normals', 'WEIGHTED_NORMAL')
    return obj

def line(name, coords, mat, radius=.006):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    spline = curve.splines.new('POLY')
    spline.points.add(len(coords)-1)
    for point, co in zip(spline.points, coords):
        point.co = (*co, 1)
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    return collect(obj, name, mat)

# A real open journal replaces the tipped-over binder and blank loose sheet.
block('journal cover', (-2.48, -1.01, -.477), (1.43, 1.04, .036), linen, .018)
for side in [-1, 1]:
    block('page block ' + str(side), (-2.48 + side*.352, -1.01, -.449), (.686, 1, .036), paper)
    verts = []
    for row in range(2):
        for col in range(17):
            u = col/16
            verts.append((-2.48 + side*(.018 + u*.676), -1.5 + row*.98,
                          -.426 + .035*math.sin(u*math.pi)))
    faces = [(i, i+1, i+18, i+17) for i in range(16)]
    if side < 0:
        faces = [tuple(reversed(face)) for face in faces]
    mesh = bpy.data.meshes.new('Curved journal page')
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new('Page', mesh)
    scene.collection.objects.link(obj)
    collect(obj, 'curved page ' + str(side), paper)
    for face in mesh.polygons:
        face.use_smooth = True

def page_z(x):
    return -.423 + .035*math.sin(min(1, max(0, (abs(x+2.48)-.018)/.676))*math.pi)

# Small, hand-drawn-system-like diagrams, baked as part of the stationery.
for i, (x, y) in enumerate([(-3.02, -1.18), (-2.69, -1.18), (-2.86, -.78)]):
    points = [(x-.08,y-.055,page_z(x-.08)), (x+.08,y-.055,page_z(x+.08)),
              (x+.08,y+.055,page_z(x+.08)), (x-.08,y+.055,page_z(x-.08)),
              (x-.08,y-.055,page_z(x-.08))]
    line('system node '+str(i), points, ink, .007)
line('data path', [(-3.02,-1.12,page_z(-3.02)),(-3.02,-.9,page_z(-3.02)),
                  (-2.86,-.9,page_z(-2.86)),(-2.86,-.84,page_z(-2.86))], ink)
line('return path', [(-2.69,-1.12,page_z(-2.69)),(-2.69,-.9,page_z(-2.69)),
                    (-2.86,-.9,page_z(-2.86))], ink)
for i in range(6):
    y = -.72-i*.105
    end = -1.89 if i % 3 else -2.03
    line('field note line '+str(i), [(-2.34,y,page_z(-2.34)),(end,y,page_z(end))], ink, .004)
block('ribbon bookmark', (-2.46,-1.15,-.412), (.028,.92,.004), brass, .001)
block('archive cover', (-2.7,.38,-.461), (1.1,.79,.06), linen, .012)
block('archive pages', (-2.7,.38,-.408), (1.06,.75,.05), paper, .006)
block('archive top', (-2.7,.38,-.373), (1.1,.79,.02), linen, .008)
line('brass pen', [(-3.32,-1.39,-.451),(-3.32,-.66,-.451)], brass, .022)
line('pen grip', [(-3.32,-1.39,-.451),(-3.32,-1.2,-.451)], linen, .024)

bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.13, depth=.008, location=(2.07,-.71,.018))
collect(bpy.context.object, 'coffee inside the cup', coffee)

# Editable originals are never applied/joined. Only export copies are baked.
names = ['desk', 'chair_base', 'chair_seat', 'coffee', 'paper_stack_1', 'plant',
         'Hari — lamp base', 'Hari — curved lamp stem', 'Hari — lamp shade',
         'Hari — lamp diffuser', 'Hari — graphite desk mat']
copies = []
for original in [bpy.data.objects[n] for n in names] + props:
    duplicate = original.copy()
    duplicate.data = original.data.copy()
    scene.collection.objects.link(duplicate)
    duplicate.hide_render = False
    duplicate.hide_set(False)
    if original.name in ['chair_seat', 'chair_base', 'desk', 'coffee']:
        weld = duplicate.modifiers.new('Weld shading seams', 'WELD')
        weld.merge_threshold = .0005
        bpy.context.view_layer.objects.active = duplicate
        bpy.ops.object.modifier_move_to_index(modifier=weld.name, index=0)
    if original.name == 'chair_seat':
        duplicate.modifiers['Soft upholstery edges'].width = .055
        duplicate.modifiers['Soft upholstery edges'].segments = 6
    if original.name == 'desk':
        bevel = duplicate.modifiers.new('Furniture edge', 'BEVEL')
        bevel.width = .018
        bevel.segments = 4
        duplicate.modifiers.new('Furniture normals', 'WEIGHTED_NORMAL')
    copies.append(duplicate)
    original.hide_render = True
    original.hide_set(True)

for obj in scene.objects:
    if obj.name.startswith('Object_') or obj.name in ['Hari — baked office', 'Hari — refined office', 'Hari — refined shadow caster']:
        obj.hide_render = True
        obj.hide_set(True)
bpy.ops.object.select_all(action='DESELECT')
for obj in copies:
    obj.select_set(True)
bpy.context.view_layer.objects.active = copies[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
room = bpy.context.object
room.name = 'Hari — field journal studio'
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.01)
bpy.ops.object.mode_set(mode='OBJECT')
atlas = bpy.data.images.new('Hari studio — v3 daylight', width=4096, height=4096, alpha=False)
atlas.filepath_raw = root + '/assets/studio/office-daylight-v3.png'
atlas.file_format = 'PNG'
for slot in room.material_slots:
    slot.material = slot.material.copy()
    node = slot.material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = atlas
    slot.material.node_tree.nodes.active = node
scene.cycles.samples = 512
scene.cycles.device = 'GPU'
scene.render.bake.margin = 48
scene.render.bake.use_clear = True
scene['studio_v3_prepared'] = True
bpy.ops.wm.save_as_mainfile(filepath=root + '/assets/studio/hari-studio-v3.blend')
bpy.ops.object.bake('INVOKE_DEFAULT', type='DIFFUSE', pass_filter={'COLOR', 'DIRECT', 'INDIRECT'})
