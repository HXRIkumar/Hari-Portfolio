"""Repair the mirrored page's winding before rebaking the retained physical mesh.
The negative-X page needs opposite winding; the rest of the v3 mesh is unchanged.
"""
import bpy
import bmesh
assert not bpy.app.is_job_running('OBJECT_BAKE')
names = ['v3 — curved page -1', 'Hari — field journal studio', 'Hari — v3 physical archive']
# Reload only these owned meshes from the preserved pre-repair v3, making a
# repeated repair deterministic without touching any other scene object.
with bpy.data.libraries.load('/Users/hari/.local/share/portfolio-references/hari-studio-v3-pre-page-repair.blend', link=False) as (source, target):
    target.objects = list(names)
for name, loaded in zip(names, target.objects):
    bpy.data.objects[name].data = loaded.data.copy()
    bpy.data.objects.remove(loaded, do_unlink=True)
counts = {}
for name in names:
    obj = bpy.data.objects[name]
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    faces = []
    for face in mesh.faces:
        center = obj.matrix_world @ face.calc_center_median()
        span_y = max(v.co.y for v in face.verts) - min(v.co.y for v in face.verts)
        if -3.19 < center.x < -2.49 and -1.51 < center.y < -.50 and center.z > -.43 and face.normal.z < -.5 and span_y > .9:
            faces.append(face)
    bmesh.ops.reverse_faces(mesh, faces=faces)
    counts[name] = len(faces)
    mesh.to_mesh(obj.data)
    mesh.free()
    obj.data.update()
assert counts['Hari — v3 physical archive'] == 16, counts
room = bpy.data.objects['Hari — v3 physical archive']
bpy.data.objects['Hari — field journal studio'].hide_render = True
room.hide_render = False
room.hide_set(False)
for obj in bpy.context.scene.objects:
    if obj.name.startswith('Object_'):
        obj.hide_render = True
bpy.ops.object.select_all(action='DESELECT')
room.select_set(True)
bpy.context.view_layer.objects.active = room
bpy.ops.object.bake('INVOKE_DEFAULT', type='DIFFUSE', pass_filter={'COLOR', 'DIRECT', 'INDIRECT'})
