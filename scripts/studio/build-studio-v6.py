"""Refine the v5 studio into a lighter, purposeful v6 source (one-shot).

Run inside Blender with the final v5 source open. All v5 objects and materials
are retained, hidden, and a new independently editable collection is created.
The process board is original decorative process study, not project architecture.
"""
import bpy
import math
from mathutils import Vector

ROOT = '/Users/hari/hari-portfolio'
scene = bpy.context.scene
assert not bpy.app.is_job_running('OBJECT_BAKE') and not bpy.app.is_job_running('RENDER')
assert not scene.get('studio_v6_authored'), 'v6 already authored; do not duplicate'
assert bpy.data.collections.get('v5 — editable systems studio')
bpy.ops.wm.save_as_mainfile(filepath=ROOT + '/assets/studio/hari-studio-v6.blend')
collection = bpy.data.collections.new('v6 — editable purposeful studio')
scene.collection.children.link(collection)
objects = []
omitted = ('oak archive carcass', 'linen cabinet door', 'recessed cabinet pull',
           'cabinet metal foot', 'cabinet top shadow line', 'study frame',
           'study cotton mount', 'system study cell', 'system study trace',
           'study caption stroke')
headphone_terms = ('headphone', 'headband', 'earcup', 'ear cushion')
for original in bpy.data.collections['v5 — editable systems studio'].objects:
    if any(term in original.name for term in omitted):
        continue
    obj = original.copy()
    obj.data = original.data.copy()
    obj.name = original.name.replace('v5', 'v6', 1)
    collection.objects.link(obj)
    # Clear the inherited 0.02-unit stand/folio intersection without changing
    # any original or separating headphone components from their stand.
    if any(term in original.name for term in headphone_terms):
        obj.location.x -= .065
    objects.append(obj)

oak = bpy.data.materials['v5 — warm oak joinery']
ink = bpy.data.materials['v5 — charcoal anodized metal']
paper = bpy.data.materials['v5 — drawing stock']
blue = bpy.data.materials['v5 — midnight book cloth']
rust = bpy.data.materials['v5 — clay book cloth']
bronze = bpy.data.materials['v5 — muted bronze']

def color(value):
    values = [int(value[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values) + (1,)

def material(name, value, roughness=.7):
    mat = bpy.data.materials.new('v6 — ' + name)
    mat.diffuse_color = color(value)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color(value)
    shader.inputs['Roughness'].default_value = roughness
    return mat

linen = material('sage linen pinboard', 'A9B0A4', .94)
nodes, links = linen.node_tree.nodes, linen.node_tree.links
noise = nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 130
coord = nodes.new('ShaderNodeTexCoord'); links.new(coord.outputs['Generated'], noise.inputs['Vector'])
bump = nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .12; bump.inputs['Distance'].default_value = .009
links.new(noise.outputs['Fac'], bump.inputs['Height']); links.new(bump.outputs['Normal'], nodes.get('Principled BSDF').inputs['Normal'])
vellum = material('warm white card', 'F3F0E7', .87)
graphite = material('printed graphite', '32454B', .83)
umber = material('kraft folder', 'B9A17A', .90)

def register(obj, name, mat):
    obj.name = 'v6 — ' + name
    for col in list(obj.users_collection): col.objects.unlink(obj)
    collection.objects.link(obj)
    if mat: obj.data.materials.append(mat)
    objects.append(obj)
    return obj

def box(name, loc, size, mat, bevel=.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = register(bpy.context.object, name, mat)
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('Soft machined edge', 'BEVEL'); mod.width = bevel; mod.segments = 3
        obj.modifiers.new('Weighted face normals', 'WEIGHTED_NORMAL')
    return obj

def stroke(name, points, radius, mat):
    data = bpy.data.curves.new(name, 'CURVE'); data.dimensions = '3D'; data.resolution_u = 1
    data.bevel_depth = radius; data.bevel_resolution = 2
    spline = data.splines.new('POLY'); spline.points.add(len(points)-1)
    for point, co in zip(spline.points, points): point.co = (*co, 1)
    obj = bpy.data.objects.new(name, data); scene.collection.objects.link(obj)
    return register(obj, name, mat)

def text(name, body, loc, size, mat, align='LEFT'):
    data = bpy.data.curves.new(name, 'FONT'); data.body = body
    data.size = size; data.align_x = align; data.resolution_u = 3
    data.extrude = .0005; data.bevel_depth = 0
    obj = bpy.data.objects.new(name, data); scene.collection.objects.link(obj)
    obj.location = loc; obj.rotation_euler.x = math.pi / 2
    return register(obj, name, mat)

# An open, freestanding console: actual air through both shelves, no doors or
# full back panel. Four slim posts carry the shelves and a narrow oak top.
for x in (-4.63, -1.93):
    for y in (1.76, 2.64):
        box('console slender oak leg', (x, y, -2.26), (.085, .085, 2.12), oak, .018)
        box('console felt foot', (x, y, -3.325), (.078, .078, .018), ink, .007)
for name, z, width, depth in [('bottom shelf', -2.91, 2.80, 1.02), ('open middle shelf', -2.10, 2.80, 1.02), ('thin top', -1.16, 2.98, 1.16)]:
    box('console ' + name, (-3.28, 2.20, z), (width, depth, .075), oak, .018)
# A single low back rail resists racking but leaves the lower space visibly open.
box('console rear stability rail', (-3.28, 2.65, -2.57), (2.68, .055, .18), oak, .012)

# Sparse lower-shelf folios with visible paper blocks, covers and spines.
for i, (width, height, cloth) in enumerate([(.15,.57,blue),(.19,.66,paper),(.14,.59,rust)]):
    x = -4.36 + i * .185
    z = -2.8725 + height / 2
    box('archive folio %d cover' % i, (x,2.27,z), (width,.55,height), cloth,.009)
    box('archive folio %d pages' % i, (x,1.988,z), (width*.77,.008,height*.88),vellum,.002)
box('console folio support',(-3.82,2.27,-2.62),(.028,.54,.51),ink,.007)

# The upper-shelf tray is genuinely open: floor and raised side/back rails,
# with an exposed stack of sheets and one kraft folder. No fake sealed box.
tx, ty, tz = -4.04, 2.19, -2.028
box('open paper tray base',(tx,ty,tz),(.91,.69,.035),ink,.010)
for x in (tx-.435,tx+.435): box('open paper tray side',(x,ty,tz+.075),(.025,.67,.15),ink,.006)
box('open paper tray back',(tx,ty+.327,tz+.075),(.87,.024,.15),ink,.006)
for i in range(3):
    box('visible archive sheets %d' % i,(tx+.015*i,ty-.018*i,tz+.026+i*.012),(.77,.56,.009),vellum,.002)
box('archive kraft folder',(tx,ty-.025,tz+.068),(.80,.57,.015),umber,.005)
box('archive folder tab',(tx-.24,ty+.275,tz+.068),(.22,.06,.015),umber,.004)
# The right-hand bays intentionally stay empty so the console reads as furniture
# with useful storage, not more scene clutter or a misleading interaction target.

# A framed pin-up: three purposeful process artifacts instead of the former
# decorative node network. Real relief, edge thickness and clips create depth.
box('process board oak frame',(-.40,3.005,1.62),(2.42,.095,2.61),oak,.022)
box('process board linen inset',(-.40,2.947,1.62),(2.27,.022,2.46),linen,.006)
text('process board title','MAKE IT USEFUL',(-1.36,2.925,2.59),.165,graphite)
box('process title rule',(-.40,2.925,2.49),(1.93,.006,.009),graphite,.001)
rows=[('Discover',2.12),('Build',1.40),('Refine',.68)]
for i,(title,z) in enumerate(rows):
    text('process heading '+title,title,(-1.34,2.907,z+.075),.204,graphite)
    text('process stage %d' % i, str(i+1).zfill(2),(-1.34,2.907,z-.112),.085,graphite)
    box('pinned %s sheet' % title,(.165,2.913,z),(.87,.018,.56),vellum,.008)
    # Short brass clip sits over each actual paper edge, casting a tiny shadow.
    box('brass %s clip' % title,(.165,2.886,z+.263),(.10,.027,.071),bronze,.007)

# Discover: three questions in an editorial list, represented at artifact scale
# with a readable label and short lines (not invented production data).
text('discover card title','NEEDS',(-.19,2.895,2.265),.080,graphite)
for i,width in enumerate((.52,.38,.46)):
    box('discovery note line %d' % i,(-.16+width/2,2.893,2.115-i*.085),(width,.005,.012),graphite,.002)

# Build: a wireframe paper study with distinct header/content/sidebar blocks.
box('wireframe page border',(.165,2.893,1.395),(.62,.006,.35),graphite,.007)
box('wireframe paper interior',(.165,2.888,1.395),(.595,.006,.325),vellum,.004)
box('wireframe header',(.165,2.883,1.515),(.55,.004,.048),blue,.003)
box('wireframe content',(.065,2.883,1.385),(.33,.004,.15),linen,.003)
box('wireframe side column',(.35,2.883,1.385),(.15,.004,.15),umber,.003)

# Refine: an actual three-item visual checklist, not another arbitrary graph.
for i,width in enumerate((.46,.36,.41)):
    z=.82-i*.13
    stroke('review check %d'%i,[(-.16,2.887,z-.008),(-.135,2.887,z-.035),(-.086,2.887,z+.026)],.008,blue)
    box('review line %d'%i,(.0+width/2,2.89,z),(width,.005,.012),graphite,.002)

for obj in scene.objects:
    if obj.type in {'MESH','CURVE','FONT'}:
        show=obj in objects or obj.name=='Hari — studio floor' or obj.name.startswith('Object_')
        obj.hide_render=not show;obj.hide_set(not show)
scene.camera=bpy.data.objects['Studio camera']
scene.cycles.device='GPU';scene.cycles.samples=96;scene.cycles.use_denoising=True
scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.filepath=ROOT+'/assets/studio/v6-composition-study.png'
scene['studio_v6_authored']=True
scene['studio_v6_provenance']='Original open console and decorative process study. Not verified project architecture. Inherited source notices retained.'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets/studio/hari-studio-v6.blend')
print('Authored v6 purposeful refinement:',len(objects),'editable objects; old v5 objects preserved.')
