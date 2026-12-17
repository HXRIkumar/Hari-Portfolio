"""Original, low-poly studio tools for the v5 architectural room.

Load with runpy.run_path(...)["build_details"](target_collection). Nothing is
created on import. Coordinates are the existing studio's Z-up coordinates,
where the top of the desk is z=-0.502. This file deliberately does not alter
the camera, scene settings, existing objects, or the central laptop clearance.

The audio tools are generic object design, not branded products or claims
about the portfolio owner's equipment. Details are authored geometry, not UI.
"""

import math

import bpy
from mathutils import Vector


PREFIX = "v5 detail — "
DESK_TOP = -0.502


def _linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def _material(name, hex_color, roughness, metallic=0.0):
    name = PREFIX + name
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    color = tuple(_linear(int(hex_color[i:i + 2], 16) / 255.0) for i in (0, 2, 4)) + (1.0,)
    material.diffuse_color = color
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return material


def repair_speaker_apertures(collection):
    """Cut real driver wells into new or already-built v5 speaker shells.

    Run before joining/baking: the four named enclosure/baffle objects must be
    present in the active view layer. Only those objects are modified. Each
    32-sided cutter spans y=0.73..0.93, leaving the cabinet rear intact. The
    driver outer rings cover the edges of their exact-radius openings.
    Returns the repaired objects; safe to repeat after a successful run.
    """
    if bpy.context.mode != "OBJECT":
        raise RuntimeError("Speaker aperture repair requires Object mode")

    targets = []
    for side, x in (("left", -1.55), ("right", 1.55)):
        for role in ("speaker enclosure", "speaker baffle"):
            name = PREFIX + side + " " + role
            obj = collection.objects.get(name)
            if obj is None or obj.type != "MESH":
                raise RuntimeError("Missing editable speaker shell: " + name)
            if bpy.context.view_layer.objects.get(obj.name) != obj:
                raise RuntimeError("Make the speaker collection visible in the active view layer first")
            targets.append((obj, x))

    selected_before = tuple(bpy.context.selected_objects)
    active_before = bpy.context.view_layer.objects.active
    repaired = []
    try:
        for selected in selected_before:
            selected.select_set(False)
        for obj, x in targets:
            if obj.get("v5_speaker_apertures", False):
                continue
            hidden_before = obj.hide_get()
            viewport_before = obj.hide_viewport
            obj.hide_viewport = False
            obj.hide_set(False)
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            try:
                # Apply existing manufactured-edge modifiers in their actual
                # stack order before subtraction; Boolean wells must not be
                # re-bevelled by an earlier unapplied enclosure modifier.
                if obj.data.users > 1:
                    obj.data = obj.data.copy()
                for modifier in tuple(obj.modifiers):
                    status = bpy.ops.object.modifier_apply(modifier=modifier.name)
                    if "FINISHED" not in status:
                        raise RuntimeError("Could not apply existing speaker modifier")

                bottom = DESK_TOP + 0.018
                for label, radius, z in (("woofer", 0.133, bottom + 0.205),
                                         ("tweeter", 0.057, bottom + 0.457)):
                    sides = 32
                    vertices = [(x + radius * math.cos(i * math.tau / sides), y,
                                 z + radius * math.sin(i * math.tau / sides))
                                for y in (0.73, 0.93) for i in range(sides)]
                    # Outward winding: first cap faces -Y, second faces +Y.
                    faces = [tuple(range(sides)), tuple(reversed(range(sides, sides * 2)))]
                    faces.extend((i, i + sides, (i + 1) % sides + sides, (i + 1) % sides)
                                 for i in range(sides))
                    cutter_mesh = bpy.data.meshes.new(PREFIX + label + " temporary aperture mesh")
                    cutter_mesh.from_pydata(vertices, [], faces)
                    cutter_mesh.update()
                    cutter = bpy.data.objects.new(PREFIX + label + " temporary aperture", cutter_mesh)
                    collection.objects.link(cutter)
                    boolean = None
                    try:
                        bpy.context.view_layer.update()
                        boolean = obj.modifiers.new("Actual " + label + " aperture", "BOOLEAN")
                        boolean.operation = "DIFFERENCE"
                        boolean.solver = "EXACT"
                        boolean.object = cutter
                        status = bpy.ops.object.modifier_apply(modifier=boolean.name)
                        if "FINISHED" not in status:
                            raise RuntimeError("Could not cut the " + label + " aperture")
                        boolean = None
                    finally:
                        if boolean is not None:
                            obj.modifiers.remove(boolean)
                        # Remove only the two datablocks created immediately
                        # above; no name search or broad scene cleanup.
                        bpy.data.objects.remove(cutter, do_unlink=True)
                        if cutter_mesh.users == 0:
                            bpy.data.meshes.remove(cutter_mesh)
                obj["v5_speaker_apertures"] = True
                repaired.append(obj)
            finally:
                obj.select_set(False)
                obj.hide_set(hidden_before)
                obj.hide_viewport = viewport_before
    finally:
        for selected in selected_before:
            selected.select_set(True)
        bpy.context.view_layer.objects.active = active_before
    return repaired


def build_details(collection):
    """Build the details into collection and return only newly created objects.

    Deliberately refuses duplicate execution. Most objects retain editable
    bevels; speaker shell bevels and real driver apertures are applied.
    Rounded boxes use three bevel segments, circular parts at most 32 sides.
    """
    if any(obj.name.startswith(PREFIX) for obj in collection.objects):
        raise RuntimeError("v5 detail props already exist in the target collection")

    objects = []
    enamel = _material("warm enamel", "D7D7CE", 0.39)
    graphite = _material("graphite shell", "333B40", 0.44, 0.10)
    rubber = _material("soft charcoal", "20272A", 0.87)
    cone = _material("woven paper cone", "B7B9B0", 0.81)
    metal = _material("brushed gray", "8A9193", 0.46, 0.32)
    felt = _material("tray felt", "465453", 0.96)
    ink = _material("ink blue pen", "334A57", 0.42, 0.06)
    port = _material("connector recess", "141C20", 0.73)

    def mesh(name, vertices, faces, material, smooth=False, materials=None, indices=None):
        data = bpy.data.meshes.new(PREFIX + name)
        data.from_pydata(vertices, [], faces)
        data.update()
        obj = bpy.data.objects.new(PREFIX + name, data)
        collection.objects.link(obj)
        for item in materials or [material]:
            data.materials.append(item)
        for index, polygon in enumerate(data.polygons):
            polygon.use_smooth = smooth
            if indices is not None:
                polygon.material_index = indices[index]
        objects.append(obj)
        return obj

    def box(name, center, size, material, radius=0.01, segments=3):
        x, y, z = [dimension * 0.5 for dimension in size]
        vertices = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
                    (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        obj = mesh(name, vertices, faces, material)
        obj.location = center
        if radius:
            bevel = obj.modifiers.new("Small manufactured edge", "BEVEL")
            bevel.width = min(radius, min(size) * 0.45)
            bevel.segments = segments
            bevel.affect = "EDGES"
            bevel.harden_normals = True
            normal = obj.modifiers.new("Stable broad face normals", "WEIGHTED_NORMAL")
            normal.keep_sharp = True
            normal.weight = 30
        return obj

    def cylinder(name, start, end, radius, material, sides=20):
        start, end = Vector(start), Vector(end)
        axis = (end - start).normalized()
        guide = Vector((0.0, 0.0, 1.0))
        if abs(axis.dot(guide)) > 0.95:
            guide = Vector((1.0, 0.0, 0.0))
        u = axis.cross(guide).normalized()
        v = axis.cross(u).normalized()
        vertices = []
        for point in (start, end):
            vertices.extend(tuple(point + radius * (u * math.cos(i * math.tau / sides)
                                                    + v * math.sin(i * math.tau / sides)))
                            for i in range(sides))
        faces = [tuple(reversed(range(sides))), tuple(range(sides, sides * 2))]
        faces.extend((i, (i + 1) % sides, (i + 1) % sides + sides, i + sides)
                     for i in range(sides))
        obj = mesh(name, vertices, faces, material, smooth=True)
        obj.data.polygons[0].use_smooth = False
        obj.data.polygons[1].use_smooth = False
        return obj

    def cable(name, coordinates, radius, material, sides=8):
        # A local tangent frame follows the deliberately gentle cable path.
        points = [Vector(point) for point in coordinates]
        vertices = []
        for index, point in enumerate(points):
            previous = points[max(0, index - 1)]
            following = points[min(len(points) - 1, index + 1)]
            tangent = (following - previous).normalized()
            guide = Vector((0.0, 0.0, 1.0))
            if abs(tangent.dot(guide)) > 0.95:
                guide = Vector((0.0, 1.0, 0.0))
            u = tangent.cross(guide).normalized()
            v = tangent.cross(u).normalized()
            for segment in range(sides):
                angle = segment * math.tau / sides
                vertices.append(tuple(point + radius * (u * math.cos(angle) + v * math.sin(angle))))
        faces = []
        for ring in range(len(points) - 1):
            for side in range(sides):
                a = ring * sides + side
                b = ring * sides + (side + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        faces.extend([tuple(reversed(range(sides))),
                      tuple(range((len(points) - 1) * sides, len(points) * sides))])
        return mesh(name, vertices, faces, material, smooth=True)

    def driver(name, x, z, profile, materials, material_bands, sides=32):
        # Concentric turned surfaces face the seated visitor (-Y). A single
        # final center vertex avoids degenerate triangles at the diaphragm tip.
        vertices = []
        for radius, depth in profile[:-1]:
            vertices.extend((x + radius * math.cos(i * math.tau / sides), depth,
                             z + radius * math.sin(i * math.tau / sides)) for i in range(sides))
        center = len(vertices)
        vertices.append((x, profile[-1][1], z))
        faces, indices = [], []
        for ring in range(len(profile) - 2):
            for side in range(sides):
                following = (side + 1) % sides
                faces.append((ring * sides + side, ring * sides + following,
                              (ring + 1) * sides + following, (ring + 1) * sides + side))
                indices.append(material_bands[ring])
        ring_start = (len(profile) - 2) * sides
        for side in range(sides):
            faces.append((ring_start + side, ring_start + (side + 1) % sides, center))
            indices.append(material_bands[-1])
        return mesh(name, vertices, faces, materials[0], smooth=True,
                    materials=materials, indices=indices)

    # Recessed two-way monitors. Rubber pads and a shadow-revealing front lip
    # give each enclosure credible construction at closer camera distances.
    for side, x in (("left", -1.55), ("right", 1.55)):
        y = 1.00
        bottom = DESK_TOP + 0.018
        box(side + " speaker enclosure", (x, y, bottom + 0.30), (0.37, 0.34, 0.60), enamel, 0.025)
        box(side + " speaker baffle", (x, y - 0.173, bottom + 0.30), (0.33, 0.018, 0.558), graphite, 0.017)
        box(side + " speaker isolation pad", (x, y, DESK_TOP + 0.010), (0.316, 0.286, 0.020), rubber, 0.008, 2)
        front = y - 0.185
        driver(side + " woofer", x, bottom + 0.205,
               [(0.133, front + 0.004), (0.133, front - 0.003),
                (0.122, front - 0.009), (0.109, front - 0.003),
                (0.100, front + 0.009), (0.045, front + 0.031),
                (0.034, front + 0.019), (0.0, front + 0.011)],
               [graphite, rubber, cone], [0, 0, 1, 1, 2, 2, 0])
        driver(side + " soft dome tweeter", x, bottom + 0.457,
               [(0.057, front + 0.002), (0.057, front - 0.004),
                (0.042, front - 0.009), (0.033, front + 0.001),
                (0.022, front - 0.014), (0.0, front - 0.021)],
               [graphite, rubber, metal], [0, 2, 0, 1, 1], sides=24)
        # A restrained rotary level control, not a glowing decorative LED.
        cylinder(side + " level control", (x + 0.105, front, bottom + 0.060),
                 (x + 0.105, front - 0.017, bottom + 0.060), 0.019, metal, 16)
        box(side + " rear connector inset", (x, y + 0.171, bottom + 0.110),
            (0.115, 0.005, 0.070), port, 0.005, 2)

    # Headphones hang naturally from a thin stand. The open headband silhouette
    # reads from the wide room view, while pads/hinges reward a close look.
    hx, hy = -3.45, 0.35
    box("headphone stand base", (hx, hy + 0.015, DESK_TOP + 0.020),
        (0.44, 0.34, 0.040), graphite, 0.018)
    cylinder("headphone stand stem", (hx, hy + 0.070, DESK_TOP + 0.040),
             (hx, hy + 0.070, 0.548), 0.018, metal, 16)
    box("headband support saddle", (hx, hy, 0.540), (0.188, 0.146, 0.044),
        rubber, 0.018)
    vertices, faces = [], []
    segments = 28
    for index in range(segments + 1):
        theta = math.pi * index / segments
        for radial_offset, y_offset in ((0.0, -0.045), (0.0, 0.045),
                                        (-0.026, 0.045), (-0.026, -0.045)):
            vertices.append((hx + (0.278 + radial_offset) * math.cos(theta),
                             hy + y_offset, 0.148 + (0.434 + radial_offset) * math.sin(theta)))
    for index in range(segments):
        for edge in range(4):
            a = index * 4 + edge
            b = index * 4 + (edge + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    faces.extend([(3, 2, 1, 0), tuple(range(segments * 4, segments * 4 + 4))])
    mesh("continuous headphone band", vertices, faces, graphite, smooth=True)

    for side, sign in (("left", -1), ("right", 1)):
        cx = hx + sign * 0.273
        cz = 0.008
        box(side + " earcup shell", (cx, hy + 0.003, cz),
            (0.170, 0.126, 0.312), graphite, 0.058)
        box(side + " earcup inner shadow", (cx, hy - 0.065, cz),
            (0.133, 0.019, 0.254), port, 0.045)
        # An elliptical padded ring, rather than a flat oval sticker.
        pad_vertices, pad_faces = [], []
        rings, sides = 28, 8
        for ring in range(rings):
            theta = ring * math.tau / rings
            for index in range(sides):
                phi = index * math.tau / sides
                pad_vertices.append((cx + (0.062 + 0.019 * math.cos(phi)) * math.cos(theta),
                                     hy - 0.071 - 0.024 * math.sin(phi),
                                     cz + (0.121 + 0.022 * math.cos(phi)) * math.sin(theta)))
        for ring in range(rings):
            for index in range(sides):
                a = ring * sides + index
                b = ring * sides + (index + 1) % sides
                c = ((ring + 1) % rings) * sides + (index + 1) % sides
                d = ((ring + 1) % rings) * sides + index
                pad_faces.append((a, d, c, b))
        mesh(side + " soft oval ear cushion", pad_vertices, pad_faces, rubber, smooth=True)
        box(side + " headband slider", (cx, hy + 0.008, 0.170),
            (0.036, 0.052, 0.120), metal, 0.010, 2)
        cylinder(side + " earcup hinge", (cx - 0.033, hy + 0.006, 0.132),
                 (cx + 0.033, hy + 0.006, 0.132), 0.024, metal, 16)

    # Small connectivity tools sit behind the paper stack, clear of its outline.
    # The cable stays on the desktop and terminates at a visible connector.
    box("USB hub body", (-2.48, 1.005, DESK_TOP + 0.046),
        (0.48, 0.166, 0.086), metal, 0.018)
    box("USB hub lower rubber", (-2.48, 1.005, DESK_TOP + 0.007),
        (0.413, 0.125, 0.014), rubber, 0.006, 2)
    for index in range(3):
        box("hub port %d" % (index + 1), (-2.615 + index * 0.130, 0.920, DESK_TOP + 0.047),
            (0.077, 0.008, 0.024), port, 0.005, 2)
    cable_points = [(-2.24, 1.01, DESK_TOP + 0.045),
                    (-2.12, 1.02, DESK_TOP + 0.031),
                    (-1.99, 1.075, DESK_TOP + 0.018),
                    (-1.83, 1.17, DESK_TOP + 0.014),
                    (-1.67, 1.225, DESK_TOP + 0.014),
                    (-1.49, 1.228, DESK_TOP + 0.014),
                    (-1.30, 1.200, DESK_TOP + 0.014)]
    cable("relaxed hub cable", cable_points, 0.009, rubber)
    box("loose USB-C plug", (-1.258, 1.197, DESK_TOP + 0.019),
        (0.100, 0.038, 0.029), graphite, 0.009, 2)
    box("USB-C metal tip", (-1.196, 1.197, DESK_TOP + 0.019),
        (0.025, 0.030, 0.016), metal, 0.005, 2)

    # Shallow, open felt-lined pen tray occupies the otherwise unused outer left
    # edge. Raised lips create a real inset and grazing-light shadow.
    tx, ty = -3.67, -0.96
    box("pen tray floor", (tx, ty, DESK_TOP + 0.015), (0.285, 0.780, 0.030), graphite, 0.012)
    box("pen tray felt liner", (tx, ty, DESK_TOP + 0.033), (0.232, 0.722, 0.010), felt, 0.004, 2)
    for side, x in (("left", tx - 0.135), ("right", tx + 0.135)):
        box("pen tray " + side + " lip", (x, ty, DESK_TOP + 0.048),
            (0.018, 0.764, 0.070), graphite, 0.008, 2)
    for side, y in (("front", ty - 0.378), ("back", ty + 0.378)):
        box("pen tray " + side + " lip", (tx, y, DESK_TOP + 0.048),
            (0.268, 0.018, 0.070), graphite, 0.008, 2)
    pz = DESK_TOP + 0.057
    cylinder("blue pen barrel", (tx - 0.035, ty - 0.260, pz),
             (tx - 0.035, ty + 0.250, pz), 0.017, ink, 12)
    cylinder("blue pen grip", (tx - 0.035, ty - 0.270, pz),
             (tx - 0.035, ty - 0.145, pz), 0.019, rubber, 12)
    cylinder("pen nib", (tx - 0.035, ty - 0.305, pz),
             (tx - 0.035, ty - 0.269, pz), 0.007, metal, 10)
    box("pen pocket clip", (tx - 0.035, ty + 0.180, pz + 0.021),
        (0.014, 0.143, 0.010), metal, 0.004, 2)
    cylinder("graphite pencil", (tx + 0.046, ty - 0.260, pz),
             (tx + 0.046, ty + 0.270, pz), 0.014, graphite, 6)
    repair_speaker_apertures(collection)
    return objects
