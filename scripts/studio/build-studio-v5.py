"""Author the daylit systems-studio corner. Run on saved v4, once.

Keeps v4 and all original objects. Only new v5 copies are modified. This stage
does not bake: inspect the composition before running bake-studio-v5.py.
"""
import bpy
import bmesh
import math
import runpy
from mathutils import Vector, Matrix

ROOT = '/Users/hari/hari-portfolio'
scene = bpy.context.scene
assert not bpy.app.is_job_running('OBJECT_BAKE') and not bpy.app.is_job_running('RENDER')
assert not scene.get('studio_v5_authored'), 'v5 already authored; do not duplicate'
bpy.ops.wm.save_as_mainfile(filepath=ROOT + '/assets/studio/hari-studio-v5.blend')
collection = bpy.data.collections.new('v5 — editable systems studio')
scene.collection.children.link(collection)
objects = []

def color(value):
    values = [int(value[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values) + (1,)

def material(name, hex_color, roughness=.6, metal=0):
    mat = bpy.data.materials.new('v5 — ' + name)
    mat.diffuse_color = color(hex_color)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color(hex_color)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    return mat

plaster = material('warm mineral plaster', 'D5D2C8', .83)
chalk = material('chalk ceramic', 'DAD8D0', .48)
ink = material('charcoal anodized metal', '242B2E', .38, .38)
bronze = material('muted bronze', '9A7955', .4, .55)
paper = material('drawing stock', 'E9E7DF', .85)
rust = material('clay book cloth', '9A624B', .85)
blue = material('midnight book cloth', '304E5D', .85)
gray = material('stone book cloth', 'A0A29A', .85)
oak = bpy.data.materials['v4 — quarter-sawn oak'].copy()
oak.name = 'v5 — warm oak joinery'
wool = bpy.data.materials['v4 — woven petrol wool'].copy()
wool.name = 'v5 — charcoal wool'
for node in wool.node_tree.nodes:
    if node.type == 'VALTORGB':
        node.color_ramp.elements[0].color = color('353C3D')
        node.color_ramp.elements[1].color = color('505B5C')
rug = material('flatwoven limestone', 'BCBBAE', .95)
nodes, links = rug.node_tree.nodes, rug.node_tree.links
coord = nodes.new('ShaderNodeTexCoord')
noise = nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 160
links.new(coord.outputs['Generated'], noise.inputs['Vector'])
ramp = nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = color('9D9F96')
ramp.color_ramp.elements[1].color = color('D3D0C0')
links.new(noise.outputs['Fac'], ramp.inputs[0])
links.new(ramp.outputs['Color'], nodes.get('Principled BSDF').inputs['Base Color'])
bump = nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .22; bump.inputs['Distance'].default_value = .014
links.new(noise.outputs['Fac'], bump.inputs['Height'])
links.new(bump.outputs['Normal'], nodes.get('Principled BSDF').inputs['Normal'])

def register(obj, name, mat):
    obj.name = 'v5 — ' + name
    for col in list(obj.users_collection): col.objects.unlink(obj)
    collection.objects.link(obj)
    if mat: obj.data.materials.append(mat)
    objects.append(obj)
    return obj

def box(name, loc, size, mat, bevel=.03, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = register(bpy.context.object, name, mat)
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('Machined edge', 'BEVEL'); mod.width = bevel; mod.segments = 4
        obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    if smooth:
        for face in obj.data.polygons: face.use_smooth = True
    return obj

def line(name, points, radius, mat, cyclic=False):
    data = bpy.data.curves.new(name, 'CURVE'); data.dimensions = '3D'; data.resolution_u = 12
    data.bevel_depth = radius; data.bevel_resolution = 3
    spline = data.splines.new('BEZIER'); spline.bezier_points.add(len(points)-1)
    for point, co in zip(spline.bezier_points, points):
        point.co = co; point.handle_left_type = 'AUTO'; point.handle_right_type = 'AUTO'
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, data); scene.collection.objects.link(obj)
    return register(obj, name, mat)

def cylinder(name, loc, radius, depth, mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=depth, location=loc)
    obj = register(bpy.context.object, name, mat)
    bevel = obj.modifiers.new('Turned edge', 'BEVEL'); bevel.width = .018; bevel.segments = 3
    obj.modifiers.new('Turned normals', 'WEIGHTED_NORMAL')
    for face in obj.data.polygons: face.use_smooth = True
    return obj

# Reuse the authored furniture finish, but remove the disliked large floor plant
# and angular chair padding from a NEW physical copy. Their sources survive v4.
base = bpy.data.objects['Hari — v4 physical studio'].copy()
base.data = base.data.copy()
scene.collection.objects.link(base)
base.name = 'v5 — inherited physical furniture'
for col in list(base.users_collection): col.objects.unlink(base)
collection.objects.link(base)
remove_slots = {i for i, mat in enumerate(base.data.materials)
                if 'potted_plant' in mat.name or 'woven petrol wool' in mat.name}
bm = bmesh.new(); bm.from_mesh(base.data)
bmesh.ops.delete(bm, geom=[face for face in bm.faces if face.material_index in remove_slots], context='FACES')
bm.to_mesh(base.data); bm.free()
objects.append(base)

# A real spatial envelope: open front and left, short return, framed work wall.
box('rear plaster plane', (-.55, 3.18, -.05), (8.8, .16, 6.56), plaster, .06)
box('right low return', (3.8, 2.25, -1.15), (.16, 1.95, 4.36), plaster, .06)
box('shadow-gap skirting', (-.55, 3.04, -3.13), (8.65, .06, .22), oak, .012)
for i in range(16):
    box('oak acoustic batten %02d' % i, (-4.78 + i*.13, 3.045, -.03), (.065, .16, 6.34), oak, .014)

# Floor plane stays at -3.33: rug is thin with a clean bound perimeter.
box('woven studio rug', (-.15, -.9, -3.303), (8.15, 6.65, .04), rug, .055)
for x in (-4.16, 3.86):
    line('rug side binding', [(x, -4.16, -3.278), (x, 2.36, -3.278)], .018, gray)
for y in (-4.16, 2.36):
    line('rug end binding', [(-4.14, y, -3.278), (3.84, y, -3.278)], .018, gray)

# Low two-door cabinet: floating shadow gap and thin metal feet.
box('oak archive carcass', (-3.28, 2.20, -2.17), (2.94, 1.22, 1.78), oak, .035)
for x in (-4.0, -2.56):
    box('linen cabinet door', (x, 1.575, -2.17), (1.39, .07, 1.67), chalk, .025)
    box('recessed cabinet pull', (x+.42, 1.524, -1.66), (.3, .022, .045), ink, .012)
for x in (-4.4, -2.17):
    for y in (1.75, 2.62): cylinder('cabinet metal foot', (x, y, -3.17), .035, .30, ink)
box('cabinet top shadow line', (-3.28, 2.20, -1.25), (3.01, 1.28, .10), oak, .025)

# Original systems-relief print; decorative abstraction, not a technical claim.
box('study frame', (-.40, 3.01, 1.62), (2.42, .10, 2.61), oak, .025)
box('study cotton mount', (-.40, 2.947, 1.62), (2.25, .022, 2.44), paper, .008)
for x, z in [(-1.04,2.21),(.22,2.21),(-.41,1.53),(-1.04,.84),(.22,.84)]:
    line('system study cell', [(x-.19,2.925,z-.11),(x+.19,2.925,z-.11),(x+.19,2.925,z+.11),(x-.19,2.925,z+.11)], .011, blue, True)
for points in [[(-1.04,2.1),(-1.04,1.8),(-.41,1.8),(-.41,1.64)],[(.22,2.1),(.22,1.8),(-.41,1.8)],[(-.41,1.42),(-.41,1.16),(-1.04,1.16),(-1.04,.95)],[(-.41,1.16),(.22,1.16),(.22,.95)]]:
    line('system study trace', [(x,2.923,z) for x,z in points], .008, bronze)
for i, width in enumerate((.65,.44,.54)):
    box('study caption stroke', (-.62,2.923,.58-i*.055), (width,.008,.014), gray, .002)

# Right-side shelves give a second, finer depth scale rather than a solid wall.
for z in (-.18, 1.91):
    box('floating oak shelf', (2.02, 2.73, z), (2.75, .72, .095), oak, .025)
    for x in (1.0, 3.0):
        box('shelf underside bracket', (x, 2.98, z-.20), (.045,.22,.32), ink, .008)
for i, (width,height,mat) in enumerate([(.17,.76,blue),(.23,.91,paper),(.15,.68,rust),(.19,.83,gray)]):
    x = .95+i*.21
    box('bound book %d' % i, (x,2.62,-.12+height/2), (width,.42,height), mat,.009)
    for z in (-.02,.03): box('book spine foil', (x,2.404,z), (width*.6,.008,.014),bronze,.002)
box('bookend', (1.88,2.66,.12), (.04,.44,.5),ink,.008)
for i in range(3):
    box('horizontal journal %d' % i, (1.37,2.65,2.01+i*.1), (1.1,.46,.085), [paper,blue,rust][i],.012)
    box('journal page edge', (1.37,2.411,2.01+i*.1), (.99,.009,.048),paper,.004)

# Small chalk vessel and the same detailed CC0 leaves, at a new subordinate scale.
def lathe(name, profile, mat):
    vertices=[]; faces=[]; n=64
    for radius,z in profile:
        vertices.extend([(2.90+radius*math.cos(i*2*math.pi/n),2.68+radius*math.sin(i*2*math.pi/n),z) for i in range(n)])
    for j in range(len(profile)-1):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n; faces.append((a,b,b+n,a+n))
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh); scene.collection.objects.link(obj); register(obj,name,mat)
    for f in mesh.polygons: f.use_smooth=True
    return obj
lathe('small chalk planter',[(.01,1.964),(.19,1.964),(.22,1.99),(.25,2.35),(.247,2.39),(.22,2.39),(.21,2.35),(.18,2.04),(.01,2.04)],chalk)
cylinder('planter soil', (2.9,2.68,2.34), .211, .02, ink)
leaves=bpy.data.objects['v4 — potted_plant_02_leaves'].copy(); leaves.data=leaves.data.copy()
scene.collection.objects.link(leaves)
for vertex in leaves.data.vertices:
    vertex.co = (vertex.co - Vector((-5.55,.72,-1.98))) * .28 + Vector((2.9,2.68,2.35))
leaves.name='v5 — shelf foliage'
for col in list(leaves.users_collection): col.objects.unlink(leaves)
collection.objects.link(leaves); objects.append(leaves)

# Replace low-poly padding with a curved laminated shell and tailored cushions.
chair=[]
cylinder('chair gas lift extension', (1.7608,-2.5063,-2.17), .105, .40, ink)
mechanism=box('chair tilt mechanism', (1.7608,-2.5063,-2.025), (.52,.68,.13),ink,.035)
mechanism.rotation_euler.z=math.radians(-15)
chair.append(box('chair tailored seat', (1.74,-2.7,-1.86), (1.72,1.65,.30),wool,.145,True))
def back_panel(name, mat, offset, low, high, width, thickness):
    vertices=[]; faces=[]; nu=18; nv=12
    for j in range(nv+1):
        v=j/nv
        for i in range(nu+1):
            u=i/nu*2-1
            taper=1-.08*abs(2*v-1)**3
            x=1.74+u*width*.5*taper
            y=-3.34+.19*u*u-.14*v+offset
            z=low+(high-low)*v-.055*abs(u)**4
            vertices.append((x,y,z))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i; faces.append((a,a+1,a+nu+2,a+nu+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj);register(obj,name,mat)
    solid=obj.modifiers.new('Laminated thickness','SOLIDIFY');solid.thickness=thickness
    bevel=obj.modifiers.new('Upholstery radius','BEVEL');bevel.width=.055;bevel.segments=4
    for f in mesh.polygons:f.use_smooth=True
    chair.append(obj)
back_panel('curved oak chair shell',oak,0,-1.65,.22,1.75,.075)
back_panel('tailored back cushion',wool,.083,-1.52,.12,1.60,.13)
for x in (.79,2.69):
    chair.append(line('chair arm support',[(x,-3.14,-2.02),(x,-3.12,-1.29),(x,-2.40,-1.23),(x,-2.2,-1.37)],.035,ink))
    chair.append(box('soft arm cap',(x,-2.68,-1.20),(.15,.73,.10),wool,.049,True))
for obj in chair:
    pivot=Vector((1.74,-2.7,0)); rot=Matrix.Rotation(math.radians(-15),4,'Z')
    obj.matrix_world=Matrix.Translation(pivot) @ rot @ Matrix.Translation(-pivot) @ obj.matrix_world

objects.extend(runpy.run_path(ROOT+'/scripts/studio/v5-detail-props.py')['build_details'](collection))

for obj in scene.objects:
    if obj.type in {'MESH','CURVE','FONT'}:
        show=obj in objects or obj.name=='Hari — studio floor' or obj.name.startswith('Object_')
        obj.hide_render=not show;obj.hide_set(not show)

# Broad key + cool fill, with the rear wall receiving indirect bounce.
bpy.data.lights['Large window'].energy=1500
bpy.data.lights['Large window'].size=5.5
bpy.data.lights['Soft fill'].energy=550
bpy.data.lights['Soft fill'].size=6
scene.cycles.device='GPU';scene.cycles.samples=96;scene.cycles.use_denoising=True
scene.render.resolution_x=1600;scene.render.resolution_y=1000
camera=scene.camera
camera.location=(-17.2,-23.6,14.4)
camera.rotation_euler=(Vector((-.6,-.2,-.8))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='PERSP';camera.data.lens=40.57
scene.render.filepath=ROOT+'/assets/studio/v5-composition-study.png'
scene['studio_v5_authored']=True
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets/studio/hari-studio-v5.blend')
print('Authored v5 original composition:',len(objects),'objects. Inspect before baking.')
