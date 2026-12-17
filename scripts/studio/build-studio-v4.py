"""Bake the material/foliage refinement in Blender, preserving v1–v3.

Requires acquire-polyhaven-plant.mjs and the editable v3 scene. Run once, then
finish-studio-v4.py after OBJECT_BAKE ends. Source UVs survive the bake unwrap.
"""
import bpy
import math
from mathutils import Matrix

root = '/Users/hari/hari-portfolio'
scene = bpy.context.scene
assert scene.name == 'Hari — Studio'
assert not scene.get('studio_v4_prepared'), 'Already prepared; do not duplicate'
assert not bpy.app.is_job_running('OBJECT_BAKE')
bpy.ops.wm.save_as_mainfile(filepath=root + '/assets/studio/hari-studio-v4.blend')

def rgb(hex_color):
    values = [int(hex_color[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in values) + (1,)

def tactile(source, name, low, high, stretch, scale, bump_distance):
    mat = source.copy()
    mat.name = 'v4 — ' + name
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    coords = nodes.new('ShaderNodeNewGeometry')
    mapping = nodes.new('ShaderNodeVectorMath')
    mapping.operation = 'MULTIPLY'
    mapping.inputs[1].default_value = stretch
    links.new(coords.outputs['Position'], mapping.inputs[0])
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 3
    noise.inputs['Roughness'].default_value = .65
    links.new(mapping.outputs['Vector'], noise.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .18
    ramp.color_ramp.elements[0].color = rgb(low)
    ramp.color_ramp.elements[1].position = .82
    ramp.color_ramp.elements[1].color = rgb(high)
    links.new(noise.outputs['Fac'], ramp.inputs[0])
    links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .18
    bump.inputs['Distance'].default_value = bump_distance
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    shader.inputs['Roughness'].default_value = .66
    return mat

ash = tactile(bpy.data.materials['Ash veneer'], 'quarter-sawn oak', 'A38C6D', 'C8B797',
              (.5, 28, 12), 3.5, .012)
fabric = tactile(bpy.data.materials['Deep petrol upholstery'], 'woven petrol wool',
                 '354F5B', '49606A', (1, 1, 1), 115, .004)
felt = tactile(bpy.data.materials['Mist felt'], 'fine graphite felt', '52626A', '5E6C73',
               (1, 1, 1), 160, .002)

# Keep the imported source separate, and only simplify an export copy's soil.
plant = [o for o in scene.objects if o.name.startswith('v4 — potted_plant_02_')]
if not plant:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=root + '/assets/studio/reference/polyhaven/potted_plant_02/potted_plant_02_2k.gltf')
    source_collection = bpy.data.collections.new('v4 — Poly Haven plant source')
    scene.collection.children.link(source_collection)
    plant = list(set(bpy.data.objects) - before)
    for obj in plant:
        obj.name = 'v4 — ' + obj.name
        for collection in list(obj.users_collection):
            collection.objects.unlink(obj)
        source_collection.objects.link(obj)
assert len(plant) == 3, 'Import the verified Poly Haven glTF first'
for obj in plant:
    obj.data.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    # A naturally scaled floor plant with a little air around the desk silhouette.
    for vertex in obj.data.vertices:
        vertex.co *= 4.15
        vertex.co.x -= 5.55
        vertex.co.y += .72
        vertex.co.z -= 3.33022
    obj.data.uv_layers.active.name = 'SourceUV'
    for mat in obj.data.materials:
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        uv = nodes.get('Preserved source coordinates') or nodes.new('ShaderNodeUVMap')
        uv.name = 'Preserved source coordinates'
        uv.uv_map = 'SourceUV'
        for node in list(nodes):
            if node.type == 'TEX_IMAGE' and not node.inputs['Vector'].is_linked:
                links.new(uv.outputs['UV'], node.inputs['Vector'])

names = ['desk', 'chair_base', 'chair_seat', 'coffee', 'paper_stack_1',
         'Hari — lamp base', 'Hari — curved lamp stem', 'Hari — lamp shade',
         'Hari — lamp diffuser', 'Hari — graphite desk mat']
props = list(bpy.data.collections['v3 — editable field journal'].objects)
copies = []
for original in [bpy.data.objects[n] for n in names] + props + plant:
    duplicate = original.copy()
    duplicate.data = original.data.copy()
    duplicate.name = 'v4 export — ' + original.name
    scene.collection.objects.link(duplicate)
    duplicate.hide_render = False
    duplicate.hide_set(False)
    if original.name == 'desk':
        duplicate.data.materials[1] = ash
        bevel = duplicate.modifiers.new('Oak edge radius', 'BEVEL')
        bevel.width = .024
        bevel.segments = 5
        duplicate.modifiers.new('Furniture normals', 'WEIGHTED_NORMAL')
    if original.name == 'chair_seat':
        duplicate.data.materials[0] = fabric
        duplicate.modifiers['Soft upholstery edges'].width = .09
        duplicate.modifiers['Soft upholstery edges'].segments = 8
    if original.name == 'Hari — graphite desk mat':
        duplicate.data.materials[0] = felt
    if original.name in ['chair_seat', 'chair_base', 'desk', 'coffee']:
        weld = duplicate.modifiers.new('Weld shading seams', 'WELD')
        weld.merge_threshold = .0005
        bpy.context.view_layer.objects.active = duplicate
        bpy.ops.object.modifier_move_to_index(modifier=weld.name, index=0)
    if original.name.endswith('potted_plant_02_dirt'):
        mod = duplicate.modifiers.new('Soil silhouette budget', 'DECIMATE')
        mod.ratio = .08
    if original.name == 'v3 — curved page -1':
        for face in duplicate.data.polygons:
            if face.normal.z < 0:
                face.flip()
        duplicate.data.update()
    copies.append(duplicate)

# No old baked surfaces or hidden source objects can shadow the new bake.
for obj in scene.objects:
    if obj.type in {'MESH', 'CURVE'}:
        hidden = obj not in copies and obj.name != 'Hari — studio floor'
        obj.hide_render = hidden
        obj.hide_set(hidden)
bpy.ops.object.select_all(action='DESELECT')
for obj in copies:
    obj.select_set(True)
bpy.context.view_layer.objects.active = copies[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
room = bpy.context.object
room.name = 'Hari — v4 physical studio'

# SourceUV continues to drive the scanned leaves/pot. Only BakeUV is unwrapped.
uv = room.data.uv_layers.new(name='BakeUV')
room.data.uv_layers.active = uv
uv.active_render = True
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.005)
bpy.ops.object.mode_set(mode='OBJECT')
atlas = bpy.data.images.new('Hari studio — v4 daylight', width=4096, height=4096, alpha=False)
atlas.filepath_raw = root + '/assets/studio/office-daylight-v4.png'
atlas.file_format = 'PNG'
for slot in room.material_slots:
    slot.material = slot.material.copy()
    node = slot.material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = atlas
    node.select = True
    slot.material.node_tree.nodes.active = node

bpy.data.lights['Large window'].energy = 1250
bpy.data.lights['Large window'].size = 6.5
bpy.data.lights['Soft fill'].energy = 380
bpy.data.lights['Soft fill'].size = 7
scene.cycles.device = 'GPU'
scene.cycles.samples = 768
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .003
scene.render.bake.margin = 24
scene.render.bake.use_clear = True
scene['studio_v4_prepared'] = True
bpy.ops.wm.save_as_mainfile(filepath=root + '/assets/studio/hari-studio-v4.blend')
bpy.ops.object.bake('INVOKE_DEFAULT', type='DIFFUSE', pass_filter={'COLOR', 'DIRECT', 'INDIRECT'})
