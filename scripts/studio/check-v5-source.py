"""Read-only v5 source verification after final export and shadow restoration."""
import bpy
import json
from pathlib import Path
from mathutils import Vector

scene=bpy.context.scene
checks=[]
def check(name,passed,evidence):
    checks.append({'name':name,'passed':bool(passed),'evidence':evidence})

check('v5 saved file',bpy.data.filepath.endswith('/hari-studio-v5.blend'),bpy.data.filepath)
check('no active bake or render',not bpy.app.is_job_running('OBJECT_BAKE') and not bpy.app.is_job_running('RENDER'),None)
source=bpy.data.collections['v5 — editable systems studio']
required=['v5 — rear plaster plane','v5 — woven studio rug','v5 — oak archive carcass','v5 — study frame','v5 — curved oak chair shell','v5 — chair gas lift extension','v5 — chair tilt mechanism','v5 — small chalk planter','v5 — shelf foliage','v5 detail — continuous headphone band','v5 detail — USB hub body']
check('editable original additions retained',all(n in source.objects for n in required),{'objects':len(source.objects),'required':required})
lift=bpy.data.objects['v5 — chair gas lift extension']
lift_points=[lift.matrix_world@Vector(c) for c in lift.bound_box]
base=bpy.data.objects['chair_base']
base_top=max((base.matrix_world@Vector(c)).z for c in base.bound_box)
seat=bpy.data.objects['v5 — chair tailored seat']
seat_bottom=min((seat.matrix_world@Vector(c)).z for c in seat.bound_box)
check('chair lift bridges support to seat',min(v.z for v in lift_points)<base_top and max(v.z for v in lift_points)>seat_bottom,{'base_top':base_top,'seat_bottom':seat_bottom,'lift_min':min(v.z for v in lift_points),'lift_max':max(v.z for v in lift_points)})
room=bpy.data.objects['Hari — systems studio v5']
check('export is one atlas material',len(room.data.materials)==1,{'materials':len(room.data.materials),'uv_layers':[u.name for u in room.data.uv_layers]})
check('export uses only BakeUV',[u.name for u in room.data.uv_layers]==['BakeUV'],None)
missing=[i.filepath for i in bpy.data.images if i.source=='FILE' and not i.packed_file and not Path(bpy.path.abspath(i.filepath)).exists()]
check('no missing external images',not missing,missing)
check('old terracotta absent from v5 source',not any('potted_plant_02_pot' in o.name for o in source.objects),None)
report={'file':bpy.data.filepath,'checks':checks}
Path('/Users/hari/hari-portfolio/assets/studio/v5-source-inspection.json').write_text(json.dumps(report,indent=2))
result=report
assert all(c['passed'] for c in checks),'Source verification failed'
