"""One-time chair support correction after inspecting the first v5 composition.

Applies only to the already-created v5 source. Then regenerates its physical
bake copy with the completed chair construction. Original v4 is untouched.
"""
import bpy
from mathutils import Vector, Matrix
import math
import runpy

ROOT='/Users/hari/hari-portfolio'
scene=bpy.context.scene
assert not bpy.app.is_job_running('OBJECT_BAKE') and not bpy.app.is_job_running('RENDER')
assert 'v5 — chair gas lift extension' not in bpy.data.objects
col=bpy.data.collections['v5 — editable systems studio']
ink=bpy.data.materials['v5 — charcoal anodized metal']
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.105,depth=.40,location=(1.7608,-2.5063,-2.17))
lift=bpy.context.object;lift.name='v5 — chair gas lift extension'
bpy.ops.mesh.primitive_cube_add(size=1,location=(1.7608,-2.5063,-2.025))
tilt=bpy.context.object;tilt.name='v5 — chair tilt mechanism';tilt.dimensions=(.52,.68,.13)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
for obj,width in [(lift,.018),(tilt,.035)]:
    for c in list(obj.users_collection):c.objects.unlink(obj)
    col.objects.link(obj);obj.data.materials.append(ink)
    bevel=obj.modifiers.new('Manufactured edge','BEVEL');bevel.width=width;bevel.segments=4
    obj.modifiers.new('Face normals','WEIGHTED_NORMAL')
tilt.rotation_euler.z=math.radians(-15)
runpy.run_path(ROOT+'/scripts/studio/v5-detail-props.py')['repair_speaker_apertures'](col)
physical=bpy.data.objects['Hari — v5 physical studio']
physical.name='Hari — v5 pre-support physical archive';physical.hide_render=True;physical.hide_set(True)
atlas=bpy.data.images['Hari studio — v5 daylight']
atlas.filepath_raw=ROOT+'/assets/studio/v5-pre-support-bake.png';atlas.save()
atlas.name='Hari studio — v5 pre-support bake'
scene['studio_v5_baking']=False
exec(compile(open(ROOT+'/scripts/studio/bake-studio-v5.py').read(),'bake-studio-v5.py','exec'))
