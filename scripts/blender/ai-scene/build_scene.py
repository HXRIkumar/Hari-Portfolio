"""
Build the "inference floor" hero scene procedurally.

  compute (GPU racks) -> model (transformer stack, with retrieval + agent tools)
  -> production (gateway pods serving traffic)

Idempotent: deletes and rebuilds everything inside the `AI Scene` collection.
Run it either inside a live Blender (MCP / Text Editor):
    exec(open("<repo>/scripts/blender/ai-scene/build_scene.py").read())
or headless:
    Blender -b --factory-startup -P scripts/blender/ai-scene/build_scene.py -- --save assets/ai-scene/ai-scene.blend

Conventions (read by export_scene.py and the R3F runtime):
  * Every object carries a custom property `role`:
      static  - baked into the lightmap, exported as one merged mesh
      glow    - emissive LEDs/rings, merged; colour attribute `Tag` = (group, a, b, 1)
      cells   - transformer layer cells; `Tag` = (layer, row, col, kind)
      stream  - data-stream tubes; UV.x runs 0..1 along the stream; `Tag` = (id, length, 0, 1)
      glass   - transformer layer slabs (runtime fresnel material)
      tool    - agent tool nodes that orbit at runtime
  * Blender is Z-up; glTF/three is Y-up: three = (x, z, -y).
"""
import json
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

COLL = "AI Scene"

# ----------------------------------------------------------------------------
# Palette (linear RGB) — deep navy/graphite, one blue accent family, one mint.
# ----------------------------------------------------------------------------
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


PAL = {
    "plinth": srgb("#080d18"),
    "body": srgb("#141c2b"),
    "plate": srgb("#1a2436"),
    "grille": srgb("#05080e"),
    "steel": srgb("#7d8aa3"),
    "blue": srgb("#3f8cff"),
    "ice": srgb("#a8d1ff"),
    "mint": srgb("#4ff0b8"),
    "world": srgb("#04060c"),
    "deep": srgb("#0a1630"),
}

# Rack A sleds that hold a project (top to bottom = case-study order). They are
# separate objects so the runtime can slide them out of the rack.
PROJECT_SLEDS = [6, 5, 4, 3, 2]
SLED_SLIDE = 0.78  # metres the sled travels out (used for the second bake pass)

# Stream ids (also used at runtime for colour/speed).
STREAM_IDS = {"compute": 1, "retrieval": 2, "output": 3, "traffic": 4, "prompt": 5}
# Stored in the Tag colour (0..1 normalised): runtime group = round(R * 8).
GLOW_GROUPS = {k: v / 8 for k, v in {"gpu": 1, "status": 2, "edge": 3, "ring": 4, "mint": 5}.items()}


# ----------------------------------------------------------------------------
# Scene / collection helpers
# ----------------------------------------------------------------------------
def reset_collection():
    coll = bpy.data.collections.get(COLL)
    if coll:
        for child in list(coll.children):
            for obj in list(child.objects):
                bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.collections.remove(child)
        for obj in list(coll.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
    else:
        coll = bpy.data.collections.new(COLL)
        bpy.context.scene.collection.children.link(coll)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(block):
            if item.users == 0:
                block.remove(item)
    return coll


def sub(parent, name):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c


def material(name, color, metallic=0.0, roughness=0.5, emission=None, strength=0.0, glass=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = strength
    if glass:
        bsdf.inputs["Transmission Weight"].default_value = 1.0
        bsdf.inputs["IOR"].default_value = 1.45
        bsdf.inputs["Alpha"].default_value = 0.35
        m.surface_render_method = "BLENDED"
    m.diffuse_color = color  # solid-viewport colour
    return m


def finish(bm, name, coll, mat, role, loc=(0, 0, 0), smooth_angle=35, rot=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth_angle))
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    if rot:
        obj.rotation_euler = rot
    coll.objects.link(obj)
    if mat:
        me.materials.append(mat)
    obj["role"] = role
    return obj


def tag_layer(bm):
    return bm.verts.layers.float_color.get("Tag") or bm.verts.layers.float_color.new("Tag")


def add_box(bm, size, center=(0, 0, 0), bevel=0.0, segs=2, tag=None):
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1.0)
    for v in tmp.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel > 0:
        bmesh.ops.bevel(tmp, geom=list(tmp.edges), offset=bevel, offset_type="OFFSET",
                        segments=segs, profile=0.5, affect="EDGES", clamp_overlap=True)
    _merge(bm, tmp, Matrix.Translation(Vector(center)), tag)


def add_cylinder(bm, r, h, center=(0, 0, 0), segs=40, bevel=0.0, tag=None):
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, cap_tris=False, segments=segs,
                          radius1=r, radius2=r, depth=h)
    if bevel > 0:
        tmp.normal_update()
        rim = [e for e in tmp.edges if len(e.link_faces) == 2 and
               sum(abs(f.normal.z) > 0.9 for f in e.link_faces) == 1]
        bmesh.ops.bevel(tmp, geom=rim, offset=bevel, offset_type="OFFSET", segments=2,
                        profile=0.5, affect="EDGES", clamp_overlap=True)
    _merge(bm, tmp, Matrix.Translation(Vector(center)), tag)


def add_octahedron(bm, r, center=(0, 0, 0), tag=None):
    tmp = bmesh.new()
    pts = [(r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r), (0, 0, -r)]
    vs = [tmp.verts.new(p) for p in pts]
    for a, b, c in [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]:
        tmp.faces.new((vs[a], vs[b], vs[c]))
    _merge(bm, tmp, Matrix.Translation(Vector(center)), tag)


def _merge(bm, tmp, matrix, tag):
    """Copy geometry from tmp into bm (transformed), stamping a Tag colour."""
    bmesh.ops.transform(tmp, matrix=matrix, verts=tmp.verts)
    layer = tag_layer(bm) if tag is not None else None
    vmap = {}
    for v in tmp.verts:
        nv = bm.verts.new(v.co)
        if layer is not None:
            nv[layer] = Vector(tag)
        vmap[v] = nv
    for f in tmp.faces:
        try:
            bm.faces.new([vmap[v] for v in f.verts])
        except ValueError:
            pass
    tmp.free()


# ----------------------------------------------------------------------------
# Curves -> tubes
# ----------------------------------------------------------------------------
def catmull(points, samples_per_seg=16, closed=False):
    P = [Vector(p) for p in points]
    out = []
    n = len(P)
    segs = n if closed else n - 1
    for i in range(segs):
        p0 = P[(i - 1) % n] if closed else P[max(i - 1, 0)]
        p1 = P[i % n]
        p2 = P[(i + 1) % n]
        p3 = P[(i + 2) % n] if closed else P[min(i + 2, n - 1)]
        for s in range(samples_per_seg):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
                              (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    if not closed:
        out.append(P[-1])
    return out


def rounded_rect(w, d, r, z, segs=6):
    pts = []
    for cx, cy, a0 in [(w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90),
                       (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)]:
        for s in range(segs + 1):
            a = math.radians(a0 + 90 * s / segs)
            pts.append(Vector((cx + r * math.cos(a), cy + r * math.sin(a), z)))
    return pts


def circle(cx, cy, cz, r, n=96, tilt=0.0):
    rot = Matrix.Rotation(tilt, 3, "X")
    return [Vector((cx, cy, cz)) + rot @ Vector((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0))
            for i in range(n)]


def add_tube(bm, pts, radius, sides=8, closed=False, tag=None, uv_layer=None, caps=True):
    pts = [Vector(p) for p in pts]
    n = len(pts)
    T = []
    for i in range(n):
        if closed:
            a, b = pts[(i - 1) % n], pts[(i + 1) % n]
        else:
            a, b = pts[max(i - 1, 0)], pts[min(i + 1, n - 1)]
        T.append((b - a).normalized())
    up = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
    N = [(up - T[0] * up.dot(T[0])).normalized()]
    for i in range(1, n):
        v = N[-1] - T[i] * N[-1].dot(T[i])
        N.append(v.normalized() if v.length > 1e-6 else N[-1])
    B = [T[i].cross(N[i]) for i in range(n)]
    L = [0.0]
    for i in range(1, n):
        L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    total = L[-1] + ((pts[0] - pts[-1]).length if closed else 0.0)
    layer = tag_layer(bm) if tag is not None else None
    rings = []
    for i in range(n):
        ring = []
        for s in range(sides):
            ang = 2 * math.pi * s / sides
            v = bm.verts.new(pts[i] + (N[i] * math.cos(ang) + B[i] * math.sin(ang)) * radius)
            if layer is not None:
                t = list(tag)
                v[layer] = Vector(t)
            ring.append(v)
        rings.append(ring)
    uvl = bm.loops.layers.uv.get(uv_layer) or bm.loops.layers.uv.new(uv_layer) if uv_layer else None
    count = n if closed else n - 1
    for i in range(count):
        a, b = rings[i], rings[(i + 1) % n]
        ua, ub = L[i] / total, (L[i + 1] / total if i + 1 < n else 1.0)
        for s in range(sides):
            f = bm.faces.new((a[s], a[(s + 1) % sides], b[(s + 1) % sides], b[s]))
            if uvl:
                for loop, u in zip(f.loops, (ua, ua, ub, ub)):
                    loop[uvl].uv = (u, 0.5)
    if caps and not closed:
        for ring, u in ((rings[0], 0.0), (rings[-1], 1.0)):
            f = bm.faces.new(ring if ring is rings[-1] else list(reversed(ring)))
            if uvl:
                for loop in f.loops:
                    loop[uvl].uv = (u, 0.5)
    return total


def cells_material():
    """Preview/bake look of the transformer cells: mostly dim, a few hot cells.
    The runtime replaces this with an animated shader driven by the same Tag."""
    m = bpy.data.materials.get("AI Cells") or bpy.data.materials.new("AI Cells")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL"):
            nt.nodes.remove(n)
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = PAL["deep"]
    bsdf.inputs["Roughness"].default_value = 0.35
    bsdf.inputs["Emission Color"].default_value = PAL["blue"]
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Tag"
    noise = nt.nodes.new("ShaderNodeTexWhiteNoise")
    noise.noise_dimensions = "3D"
    nt.links.new(attr.outputs["Vector"], noise.inputs["Vector"])
    power = nt.nodes.new("ShaderNodeMath")
    power.operation = "POWER"
    power.inputs[1].default_value = 5.0
    nt.links.new(noise.outputs["Value"], power.inputs[0])
    scale = nt.nodes.new("ShaderNodeMath")
    scale.operation = "MULTIPLY_ADD"
    scale.inputs[1].default_value = 5.0
    scale.inputs[2].default_value = 0.12
    nt.links.new(power.outputs[0], scale.inputs[0])
    nt.links.new(scale.outputs[0], bsdf.inputs["Emission Strength"])
    m.diffuse_color = PAL["blue"]
    return m


# ----------------------------------------------------------------------------
# Build
# ----------------------------------------------------------------------------
def build():
    root = reset_collection()
    c_static = sub(root, "AI Static (baked)")
    c_glow = sub(root, "AI Glow")
    c_cells = sub(root, "AI Cells")
    c_stream = sub(root, "AI Streams")
    c_glass = sub(root, "AI Glass")
    c_tool = sub(root, "AI Tools")
    c_rig = sub(root, "AI Lights + Camera")
    c_sled = sub(root, "AI Project sleds")

    M = {
        "plinth": material("AI Plinth", PAL["plinth"], 0.1, 0.62),
        "body": material("AI Body", PAL["body"], 0.45, 0.34),
        "plate": material("AI Plate", PAL["plate"], 0.45, 0.4),
        "grille": material("AI Grille", PAL["grille"], 0.0, 0.85),
        "steel": material("AI Steel", PAL["steel"], 0.5, 0.26),
        "glow": material("AI Glow", PAL["deep"], 0, 0.4, emission=PAL["blue"], strength=4.0),
        "cells": cells_material(),
        "stream": material("AI Stream", PAL["deep"], 0, 0.4, emission=PAL["blue"], strength=2.2),
        "glass": material("AI Glass", srgb("#9cc2ff"), 0, 0.06, glass=True),
        "tool": material("AI Tool", PAL["steel"], 0.5, 0.22),
    }
    M["mint"] = material("AI Glow Mint", PAL["deep"], 0, 0.4, emission=PAL["mint"], strength=3.0)
    M["edge"] = material("AI Edge", PAL["deep"], 0, 0.4, emission=PAL["blue"], strength=1.2)
    M["board"] = material("AI Board", srgb("#0b1a26"), 0.2, 0.55)

    paths = {}

    # ---- Plinth ------------------------------------------------------------
    bm = bmesh.new()
    add_box(bm, (11.9, 6.0, 0.34), (0.25, 1.05, -0.17), bevel=0.14, segs=4)
    finish(bm, "Plinth", c_static, M["plinth"], "static")
    # Raised-floor tiles: 600 mm panel seams across the plinth top (data-centre floor).
    bm = bmesh.new()
    x0, x1, y0, y1, tile = 0.25 - 5.55, 0.25 + 5.55, 1.05 - 2.6, 1.05 + 2.6, 0.6
    x = x0 + tile
    while x < x1 - 0.05:
        add_box(bm, (0.014, y1 - y0, 0.004), (x, (y0 + y1) / 2, 0.002))
        x += tile
    y = y0 + tile
    while y < y1 - 0.05:
        add_box(bm, (x1 - x0, 0.014, 0.004), ((x0 + x1) / 2, y, 0.002))
        y += tile
    finish(bm, "Floor seams", c_static, M["grille"], "static")
    # inset edge light (thin, continuous)
    bm = bmesh.new()
    add_tube(bm, rounded_rect(11.5, 5.6, 0.4, 0.002), 0.008, sides=6, closed=True,
             tag=(GLOW_GROUPS["edge"], 0, 0, 1))
    finish(bm, "Plinth edge light", c_glow, M["edge"], "glow", loc=(0.25, 1.05, 0))

    # ---- GPU racks ----------------------------------------------------------
    def rack(name, cx, cy, height, sleds, rack_index):
        w, d = 1.2, 1.1
        front = cy - d / 2
        bm = bmesh.new()
        add_box(bm, (w + 0.06, d + 0.04, 0.08), (cx, cy, 0.04), bevel=0.02)            # footing
        add_box(bm, (w, d, height - 0.14), (cx, cy, 0.08 + (height - 0.14) / 2), bevel=0.035, segs=3)
        add_box(bm, (w + 0.05, d + 0.05, 0.07), (cx, cy, height - 0.03), bevel=0.025, segs=3)  # cap
        finish(bm, f"{name} body", c_static, M["body"], "static")

        sled_h, gap, z0 = 0.27, 0.028, 0.2
        bp, bg, bs = bmesh.new(), bmesh.new(), bmesh.new()
        glow = bmesh.new()
        for i in range(sleds):
            zc = z0 + i * (sled_h + gap) + sled_h / 2
            project = rack_index == 0 and i in PROJECT_SLEDS
            # project sleds become their own objects (front plate + full-depth GPU node)
            sp, sg, ss = (bmesh.new(), bmesh.new(), bmesh.new()) if project else (bp, bg, bs)
            add_box(sp, (w - 0.1, 0.05, sled_h), (cx, front - 0.012, zc), bevel=0.008, segs=2)
            # vent slots
            for k in range(3):
                add_box(sg, (0.5, 0.012, 0.026), (cx + 0.16, front - 0.04, zc - 0.07 + k * 0.07))
            # handles
            for sx in (-1, 1):
                add_box(ss, (0.03, 0.05, 0.19), (cx + sx * (w / 2 - 0.09), front - 0.055, zc), bevel=0.008)
            if project:
                # the node behind the faceplate: chassis, board, two heatsinks, glowing GPU strip
                add_box(sp, (w - 0.16, 0.92, sled_h - 0.04), (cx, front + 0.47, zc), bevel=0.01, segs=2)
                sb = bmesh.new()
                add_box(sb, (w - 0.26, 0.8, 0.012), (cx, front + 0.5, zc + (sled_h - 0.04) / 2 + 0.006))
                for hx in (-0.22, 0.22):
                    add_box(ss, (0.34, 0.36, 0.07), (cx + hx, front + 0.56, zc + (sled_h - 0.04) / 2 + 0.047), bevel=0.012)
                    for f in range(7):  # fins
                        add_box(ss, (0.012, 0.36, 0.035), (cx + hx - 0.15 + f * 0.05, front + 0.56, zc + (sled_h - 0.04) / 2 + 0.1))
                add_box(glow, (0.62, 0.022, 0.006), (cx, front + 0.22, zc + (sled_h - 0.04) / 2 + 0.016),
                        tag=(GLOW_GROUPS["gpu"], i / max(sleds - 1, 1), rack_index, 1))
                for hx in (-0.22, 0.22):
                    add_box(glow, (0.05, 0.05, 0.006), (cx + hx, front + 0.8, zc + (sled_h - 0.04) / 2 + 0.016),
                            tag=(GLOW_GROUPS["gpu"], i / max(sleds - 1, 1), rack_index, 1))
                for part, bm_part, mat in (("plate", sp, M["plate"]), ("vents", sg, M["grille"]),
                                           ("handles", ss, M["steel"]), ("board", sb, M["board"])):
                    o = finish(bm_part, f"{name} sled {i} {part}", c_sled, mat, "sled")
                    o["sled_index"] = i
            # GPU light bar + status dots
            add_box(glow, (0.32, 0.016, 0.018), (cx - 0.24, front - 0.042, zc + 0.065),
                    tag=(GLOW_GROUPS["gpu"], i / max(sleds - 1, 1), rack_index, 1))
            for k in range(3):
                add_box(glow, (0.022, 0.014, 0.022), (cx - 0.38 + k * 0.05, front - 0.042, zc - 0.06),
                        tag=(GLOW_GROUPS["status"], (i * 3 + k) / (sleds * 3), rack_index, 1))
        finish(bp, f"{name} sleds", c_static, M["plate"], "static")
        finish(bg, f"{name} vents", c_static, M["grille"], "static")
        finish(bs, f"{name} handles", c_static, M["steel"], "static")
        # front vertical edge accents
        for sx in (-1, 1):
            add_box(glow, (0.012, 0.012, height - 0.36), (cx + sx * (w / 2 - 0.012), front - 0.006, height / 2),
                    tag=(GLOW_GROUPS["edge"], 0.5, rack_index, 1))
        finish(glow, f"{name} lights", c_glow, M["glow"], "glow")
        return front

    front_a = rack("Rack A", -3.75, 0.95, 2.78, 8, 0.0)
    rack("Rack B", -5.0, 1.95, 2.2, 6, 1.0)

    # ---- Transformer stack -----------------------------------------------------
    SX, SY = 0.75, 0.75
    layers, gap, z_first = 6, 0.4, 0.8
    bm = bmesh.new()
    add_box(bm, (2.6, 2.6, 0.38), (SX, SY, 0.19), bevel=0.11, segs=4)                   # pedestal
    add_box(bm, (2.25, 2.25, 0.06), (SX, SY, 0.4), bevel=0.03, segs=2)                   # pedestal top step
    finish(bm, "Model pedestal", c_static, M["body"], "static")

    top_z = z_first + (layers - 1) * gap + 0.42
    # No cage: the stack floats on its pedestal. A thin column of light runs through
    # the centre of every layer (the residual stream the tokens climb).
    bm = bmesh.new()
    add_tube(bm, [Vector((SX, SY, 0.44)), Vector((SX, SY, z_first + (layers - 1) * gap + 0.12))], 0.018,
             sides=10, tag=(GLOW_GROUPS["ring"], 0.95, 0, 1))
    finish(bm, "Model core", c_glow, M["glow"], "glow")

    bm = bmesh.new()
    add_tube(bm, rounded_rect(2.05, 2.05, 0.22, 0.437), 0.011, sides=6, closed=True,
             tag=(GLOW_GROUPS["ring"], 0.0, 0, 1))
    finish(bm, "Model base ring", c_glow, M["glow"], "glow", loc=(SX, SY, 0))

    bm_glass = bmesh.new()
    bm_cells = bmesh.new()
    for li in range(layers):
        z = z_first + li * gap
        add_box(bm_glass, (2.1, 2.1, 0.06), (SX, SY, z), bevel=0.028, segs=3)
        attention = li % 2 == 0
        n = 8 if attention else 12
        pitch = 0.215 if attention else 0.142
        cell = 0.165 if attention else 0.088
        height = 0.016 if attention else 0.03
        span = (n - 1) * pitch
        for r in range(n):
            for c in range(n):
                x = SX - span / 2 + c * pitch
                y = SY - span / 2 + r * pitch
                add_box(bm_cells, (cell, cell, height), (x, y, z + 0.03 + height / 2),
                        tag=((li + 0.5) / 8, r / (n - 1), c / (n - 1), 0.0 if attention else 1.0))
    finish(bm_glass, "Model layers (glass)", c_glass, M["glass"], "glass")
    finish(bm_cells, "Model cells", c_cells, M["cells"], "cells")

    # agent tools circle the model low, around its pedestal (no visible orbit ring)
    orbit_z, orbit_r, orbit_tilt = 0.98, 1.74, 0.0

    # tool nodes (separate, animated at runtime)
    tools = [("Tool search", "octa"), ("Tool database", "cube"), ("Tool api", "cyl")]
    for i, (name, kind) in enumerate(tools):
        a = 2 * math.pi * i / 3 + 0.6
        p = Vector((SX, SY, orbit_z)) + Matrix.Rotation(orbit_tilt, 3, "X") @ Vector((orbit_r * math.cos(a), orbit_r * math.sin(a), 0))
        bm = bmesh.new()
        if kind == "octa":
            add_octahedron(bm, 0.15)
        elif kind == "cube":
            add_box(bm, (0.2, 0.2, 0.2), bevel=0.03, segs=2)
        else:
            add_cylinder(bm, 0.1, 0.2, segs=24, bevel=0.02)
        obj = finish(bm, name, c_tool, M["tool"], "tool", loc=p, smooth_angle=30)
        obj["orbit_phase"] = a

    # ---- Retrieval store (vector DB) --------------------------------------------
    DX, DY = -1.55, 2.75
    bm = bmesh.new()
    glow = bmesh.new()
    for k in range(4):
        zc = 0.1 + k * 0.2
        add_cylinder(bm, 0.5, 0.15, (DX, DY, zc), segs=48, bevel=0.02)
        if k < 3:
            add_tube(glow, circle(DX, DY, zc + 0.1, 0.47, 64), 0.008, sides=6, closed=True,
                     tag=(GLOW_GROUPS["ring"], 0.3 + k * 0.1, 0, 1))
    add_tube(glow, circle(DX, DY, 0.1 + 3 * 0.2 + 0.078, 0.36, 64), 0.008, sides=6, closed=True,
             tag=(GLOW_GROUPS["ring"], 0.6, 0, 1))
    finish(bm, "Retrieval store", c_static, M["body"], "static")
    finish(glow, "Retrieval store lights", c_glow, M["glow"], "glow")

    # ---- Production gateway --------------------------------------------------
    GX, GY = 4.15, 0.55
    bm = bmesh.new()
    add_box(bm, (2.1, 1.5, 0.12), (GX, GY, 0.06), bevel=0.04, segs=3)
    for k in range(3):
        add_box(bm, (0.48, 0.48, 0.7), (GX - 0.62 + k * 0.62, GY + 0.22, 0.12 + 0.35), bevel=0.05, segs=3)
    add_box(bm, (1.8, 0.16, 0.34), (GX, GY - 0.42, 0.12 + 0.17), bevel=0.04, segs=3)    # gateway front unit
    finish(bm, "Production gateway", c_static, M["body"], "static")
    # Detail for the close-up: vent slats on each pod, top plates, ports on the gateway unit.
    bv, bt = bmesh.new(), bmesh.new()
    for k in range(3):
        px = GX - 0.62 + k * 0.62
        for v in range(7):
            add_box(bv, (0.3, 0.012, 0.018), (px + 0.03, GY + 0.22 - 0.243, 0.26 + v * 0.06))
        add_box(bt, (0.36, 0.36, 0.012), (px, GY + 0.22, 0.12 + 0.7 + 0.004), bevel=0.004)
    for q in range(8):
        add_box(bv, (0.07, 0.012, 0.05), (GX - 0.75 + q * 0.09, GY - 0.502, 0.36))
    finish(bv, "Production vents", c_static, M["grille"], "static")
    finish(bt, "Production plates", c_static, M["plate"], "static")
    glow = bmesh.new()
    for k in range(3):
        add_box(glow, (0.012, 0.012, 0.42), (GX - 0.62 + k * 0.62, GY + 0.22 - 0.243, 0.47),
                tag=(GLOW_GROUPS["mint"], k / 2, 0, 1))
    add_box(glow, (1.2, 0.012, 0.014), (GX, GY - 0.502, 0.3), tag=(GLOW_GROUPS["ring"], 0.9, 0, 1))
    finish(glow, "Production lights", c_glow, M["mint"], "glow")

    # ---- Prompt console (where a request enters) -----------------------------------
    bm = bmesh.new()
    add_box(bm, (1.05, 0.4, 0.06), (0.35, -1.55, 0.03), bevel=0.025, segs=3)
    finish(bm, "Prompt console", c_static, M["plate"], "static")
    bm = bmesh.new()
    add_box(bm, (0.62, 0.018, 0.006), (0.27, -1.6, 0.063), tag=(GLOW_GROUPS["ring"], 0.2, 0, 1))
    add_box(bm, (0.018, 0.05, 0.006), (0.62, -1.6, 0.063), tag=(GLOW_GROUPS["status"], 0.9, 0, 1))
    finish(bm, "Prompt console lights", c_glow, M["glow"], "glow")

    # ---- Data streams -----------------------------------------------------------
    bm = bmesh.new()
    uvname = "Flow"

    def stream(key, ctrl, radius=0.016, sps=14, offset=(0, 0, 0)):
        pts = catmull([Vector(p) + Vector(offset) for p in ctrl], sps)
        length = add_tube(bm, pts, radius, sides=6, tag=(STREAM_IDS[key] / 16, 0, 0, 1), uv_layer=uvname)
        paths.setdefault(key, []).append({
            "length": round(length, 4),
            "points": [[round(p.x, 4), round(p.z, 4), round(-p.y, 4)] for p in pts],  # three.js coords
        })
        return length

    # compute: rack A -> pedestal (three cables on the floor)
    for k, o in enumerate((-0.16, 0.0, 0.16)):
        stream("compute", [(-3.13, 0.55 + o, 0.05), (-2.6, 0.42 + o, 0.03), (-1.4, 0.32 + o * 1.4, 0.03),
                           (-0.75, 0.62 + o, 0.04), (-0.52, 0.66 + o, 0.12)], radius=0.011)
    # retrieval: vector store -> mid layers
    stream("retrieval", [(-1.2, 2.45, 0.72), (-0.9, 2.15, 1.25), (-0.55, 1.75, 1.55), (-0.35, 1.5, 1.62)], radius=0.009)
    # prompt: front edge -> pedestal front
    stream("prompt", [(0.45, -1.34, 0.03), (0.55, -1.6, 0.03), (0.72, -0.85, 0.05), (0.75, -0.56, 0.14)], radius=0.011)
    # output: top of the stack -> eval gate -> gateway
    out_ctrl = [(SX, SY, top_z + 0.05), (1.4, 0.75, top_z + 0.55), (2.7, 0.62, top_z + 0.35),
                (3.7, 0.62, 1.9), (GX, GY + 0.22, 0.84)]
    stream("output", out_ctrl, radius=0.009)
    # eval gate: rings perpendicular to the output stream (output is checked before it ships)
    op = catmull([Vector(p) for p in out_ctrl], 14)
    gi = int(len(op) * 0.6)
    gp, gt = op[gi], (op[gi + 1] - op[gi - 1]).normalized()
    gn = gt.orthogonal().normalized()
    gb = gt.cross(gn)
    gate = bmesh.new()
    for radius, r_tube, val in ((0.2, 0.011, 1.0), (0.29, 0.005, 0.5)):
        ring = [gp + (gn * math.cos(2 * math.pi * i / 64) + gb * math.sin(2 * math.pi * i / 64)) * radius for i in range(64)]
        add_tube(gate, ring, r_tube, sides=6, closed=True, tag=(GLOW_GROUPS["mint"], val, 1, 1))
    finish(gate, "Eval gate", c_glow, M["mint"], "glow")
    eval_gate = {"position": [round(gp.x, 4), round(gp.z, 4), round(-gp.y, 4)], "t": round(gi / (len(op) - 1), 4)}
    # traffic: gateway -> users (fan towards the right edge)
    for o in (-0.45, 0.0, 0.45):
        stream("traffic", [(GX + 0.95, GY - 0.2 + o * 0.2, 0.06), (GX + 1.25, GY - 0.25 + o * 0.6, 0.03),
                           (GX + 1.65, GY - 0.3 + o * 1.3, 0.03)], radius=0.01, sps=10)
    finish(bm, "Data streams", c_stream, M["stream"], "stream")

    # Token path through the model (vertical, centred)
    core = [Vector((SX, SY, 0.45 + t * (top_z - 0.4) / 24)) for t in range(25)]
    paths["core"] = [{"length": round(top_z - 0.4, 4),
                      "points": [[round(p.x, 4), round(p.z, 4), round(-p.y, 4)] for p in core]}]

    meta = bpy.data.objects.new("Scene meta", None)
    c_rig.objects.link(meta)
    meta["role"] = "meta"
    meta["paths"] = json.dumps(paths)
    meta["orbit"] = json.dumps({"center": [SX, orbit_z, -SY], "radius": orbit_r, "tilt": orbit_tilt})
    meta["streams"] = json.dumps(STREAM_IDS)
    meta["eval_gate"] = json.dumps(eval_gate)
    meta["sleds"] = json.dumps({"project_sleds": PROJECT_SLEDS, "slide": SLED_SLIDE,
                                 "rack_sleds": 8, "direction": [0, 0, 1]})

    # ---- Lights (used by the bake and the Blender previews) ------------------------
    def area(name, loc, target, size, energy, color):
        light = bpy.data.lights.new(name, "AREA")
        light.shape = "RECTANGLE"
        light.size, light.size_y = size
        light.energy = energy
        light.color = color[:3]
        obj = bpy.data.objects.new(name, light)
        obj.location = loc
        direction = Vector(target) - Vector(loc)
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        c_rig.objects.link(obj)
        obj["role"] = "light"
        return obj

    area("Key", (-4.0, -5.0, 8.5), (0.2, 0.8, 0.5), (8, 5), 1700, (0.84, 0.9, 1.0))
    area("Rim", (3.0, 8.0, 5.0), (0.2, 0.8, 1.2), (12, 2.5), 2200, (0.3, 0.48, 1.0))
    area("Fill", (9.0, -4.5, 3.0), (0.5, 0.8, 1.0), (4, 4), 500, (0.55, 0.7, 1.0))
    area("Top", (0.5, 1.0, 9.0), (0.5, 1.0, 0.0), (6, 6), 900, (0.75, 0.82, 1.0))

    # ---- Camera (hero framing reference; runtime uses the same numbers) --------------
    cam_data = bpy.data.cameras.new("Hero camera")
    cam_data.lens = 65  # long lens: a calm product shot without wide-angle distortion
    cam_data.sensor_width = 36
    cam = bpy.data.objects.new("Hero camera", cam_data)
    cam.location = (-9.95, -21.14, 9.33)
    target = Vector((0.3, 1.0, 0.95))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    c_rig.objects.link(cam)
    cam["role"] = "camera"
    bpy.context.scene.camera = cam

    # ---- World + render defaults ----------------------------------------------
    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = PAL["world"]
    bg.inputs["Strength"].default_value = 1.0
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900  # 16:9 hero stage

    # Hide stray factory objects if present (never delete user data outside our collection).
    for name in ("Cube", "Light", "Camera", "MCP_Test_Sphere"):
        obj = bpy.data.objects.get(name)
        if obj and COLL not in [c.name for c in obj.users_collection]:
            obj.hide_set(True) if bpy.context.view_layer.objects.get(name) else None
            obj.hide_render = True

    stats = {"objects": 0, "tris": 0}
    for obj in bpy.data.collections[COLL].all_objects:
        if obj.type == "MESH":
            stats["objects"] += 1
            stats["tris"] += sum(len(p.vertices) - 2 for p in obj.data.polygons)
    return stats


result = build()
print("AI SCENE BUILT", result)

if "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    if "--save" in args:
        path = args[args.index("--save") + 1]
        bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(path))
        print("SAVED", path)
