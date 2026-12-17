"""Read-only checks of the final saved v6 authoring/export boundary."""
import bpy
import json
from pathlib import Path
from mathutils import Vector

scene=bpy.context.scene
checks=[]
def check(name,passed,evidence):
    checks.append({'name':name,'passed':bool(passed),'evidence':evidence})

check('v6 saved source',bpy.data.filepath.endswith('/hari-studio-v6.blend'),bpy.data.filepath)
check('no active bake or render',not bpy.app.is_job_running('OBJECT_BAKE') and not bpy.app.is_job_running('RENDER'),None)
source=bpy.data.collections['v6 — editable purposeful studio']
required=['v6 — rear plaster plane','v6 — woven studio rug','v6 — console thin top','v6 — console open middle shelf','v6 — console bottom shelf','v6 — open paper tray base','v6 — process board linen inset','v6 — process heading Discover','v6 — process heading Build','v6 — process heading Refine','v6 — curved oak chair shell','v6 — chair gas lift extension','v6 detail — continuous headphone band']
check('editable additions retained',all(n in source.objects for n in required),{'objects':len(source.objects),'required':required})
old=bpy.data.collections.get('v5 — editable systems studio')
check('v5 editable source preserved',old is not None and len(old.objects)==133,{'v5_objects':len(old.objects) if old else None,'v5_file_exists':Path('/Users/hari/hari-portfolio/assets/studio/hari-studio-v5.blend').exists()})
check('sealed cabinet and arbitrary diagram removed only from v6',not any(any(t in o.name for t in ['archive carcass','cabinet door','cabinet pull','system study cell','system study trace']) for o in source.objects),None)
labels=[bpy.data.objects['v6 — process heading '+n].data.body for n in ['Discover','Build','Refine']]
check('process board has actual semantic labels',labels==['Discover','Build','Refine'],{'labels':labels,'provenance':scene.get('studio_v6_provenance')})
legs=[o for o in source.objects if 'console slender oak leg' in o.name]
bounds=[[min((o.matrix_world@Vector(c)).z for c in o.bound_box),max((o.matrix_world@Vector(c)).z for c in o.bound_box)] for o in legs]
check('console has four grounded structural legs',len(legs)==4 and all(a<-3.31 and b>-1.21 for a,b in bounds),bounds)
room=bpy.data.objects['Hari — purposeful studio v6']
check('export is one atlas material',len(room.data.materials)==1,{'materials':len(room.data.materials),'uv_layers':[u.name for u in room.data.uv_layers]})
check('export uses only BakeUV and no unused colors',[u.name for u in room.data.uv_layers]==['BakeUV'] and len(room.data.color_attributes)==0,None)
atlas=bpy.data.images['Hari studio — v6 verified disk bake']
check('fresh packed 4096 atlas',list(atlas.size)==[4096,4096] and bool(atlas.packed_file),{'size':list(atlas.size),'packed':bool(atlas.packed_file)})
missing=[i.filepath for i in bpy.data.images if i.source=='FILE' and not i.packed_file and not Path(bpy.path.abspath(i.filepath)).exists()]
check('no missing external images',not missing,missing)
check('old floor planter not reintroduced',not any('potted_plant_02_pot' in o.name for o in source.objects),None)
report={'file':bpy.data.filepath,'checks':checks}
Path('/Users/hari/hari-portfolio/assets/studio/v6-source-inspection.json').write_text(json.dumps(report,indent=2))
result=report
assert all(c['passed'] for c in checks),'Source verification failed'
