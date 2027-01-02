"""Decals: thin strips and patches lying on another surface, for rivet rows, seams, labels and dirt.

A rivet row is a strip along a path. Its texture repeats along the strip, so a few rows of one small texture serve
every rivet on the aircraft. A label is a patch of its own; the texts are drawn into one sheet at the end
(labels.py), so a label here only says what it reads and how high its letters are.
"""
import json
import math

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from blender import kit

LIFT = 0.0006  # above the skin: the sim's manual allows up to 1 mm
RIVETS = 0.0236  # from one flush rivet of the skin to the next: photo 7751434, four rows agree
# The rows of the DECAL_RIVETS sheet: (number of the row from the bottom, height of the strip, length of one repeat),
# in metres. The sheet has 16 rows of the same height.
ROWS = {
    "flush": (0, 0.016, 8 * RIVETS),      # flush rivets, one row
    "flush double": (1, 0.040, 8 * RIVETS),     # two rows 27 mm apart, staggered
    "dome": (2, 0.016, 0.16),             # domed rivets
    "screws": (3, 0.020, 0.32),           # countersunk cross-head screws 40 mm apart
    "fasteners": (4, 0.030, 0.40),        # quarter-turn fasteners 100 mm apart, as on cowlings
    "seam": (5, 0.010, 0.32),             # a butt joint between two sheets, no rivets
    "seam riveted": (6, 0.050, 8 * RIVETS),     # a butt joint with a flush row on each side
    "lap": (7, 0.050, 8 * RIVETS),        # a lap joint: a step with two rows above it
    "sealant": (8, 0.012, 0.32),          # a bead of sealant round glass and fairings
    "hinge": (9, 0.020, 0.16),            # a piano hinge
    "weld": (10, 0.010, 0.16),
    "bolts": (11, 0.030, 0.32),           # low round heads 160 mm apart, as on the ice plates (005)
}
SHEET_ROWS = 16


def surface(thing):
    """What finds the nearest place on an object's skin, in the aircraft's axes."""
    graph = bpy.context.evaluated_depsgraph_get()
    seen = thing.evaluated_get(graph)
    shape, place = seen.to_mesh(), thing.matrix_world
    points = [place @ vertex.co for vertex in shape.vertices]
    tree = BVHTree.FromPolygons(points, [tuple(face.vertices) for face in shape.polygons])
    seen.to_mesh_clear()
    return tree


def along(path, step):
    """The path with points `step` apart at most, and how far along each one is."""
    points = [Vector(path[0])]
    for one, other in zip(path, path[1:]):
        one, other = Vector(one), Vector(other)
        parts = max(1, math.ceil((other - one).length / step))
        points += [one.lerp(other, part / parts) for part in range(1, parts + 1)]
    run = [0.0]
    for one, other in zip(points, points[1:]):
        run.append(run[-1] + (other - one).length)
    return points, run


def close(tree, points, run):
    """The points on the skin with their normals, and more of them where the skin bends so much that a straight piece
    between two would dip into it."""
    points, run = [tree.find_nearest(point)[:2] for point in points], list(run)
    for _ in range(4):
        i = 0
        while i < len(points) - 1:
            middle = (points[i][0] + points[i + 1][0]) / 2
            place, normal = tree.find_nearest(middle)[:2]
            if (place - middle).dot(normal) > LIFT / 2:
                points.insert(i + 1, (place, normal))
                run.insert(i + 1, (run[i] + run[i + 1]) / 2)
                i += 1
            i += 1
    return [point[0] for point in points], [point[1] for point in points], run


def strip(name, path, row, onto, into, step=0.08, parent=None):
    """A row of rivets or a seam along a path (places near the skin) on `onto`, an object or a tree of surface().
    Give a moving part's strips that part as `parent`."""
    tree = onto if isinstance(onto, BVHTree) else surface(onto)
    number, width, repeat = ROWS[row]
    places, facing, run = close(tree, *along(path, step))
    corners, faces, uv = [], [], []
    bottom, top = (number + 0.02) / SHEET_ROWS, (number + 0.98) / SHEET_ROWS
    for i, (place, up) in enumerate(zip(places, facing)):
        ahead = places[min(i + 1, len(places) - 1)] - places[max(i - 1, 0)]
        side = up.cross(ahead).normalized() * width / 2
        pair = [tree.find_nearest(edge)[:2] for edge in (place + side, place - side)]
        dip = (place - (pair[0][0] + pair[1][0]) / 2).dot(up)  # how far the skin bulges between the two edges
        corners += [near + normal * (LIFT + min(max(dip, 0.0), 0.0004)) for near, normal in pair]
    back = 2.0  # whole repeats taken off, so that u stays between -2 and 2: the sim stores it as a 16-bit number
    for i in range(len(places) - 1):
        faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        start, end = run[i] / repeat, run[i + 1] / repeat
        if end - back > 2:
            back = math.floor(start) + 2
        uv += [(start - back, top), (start - back, bottom), (end - back, bottom), (end - back, top)]
    return _placed(name, corners, faces, uv, "DECAL_RIVETS", into, parent)


def label(name, text, height, place, facing, up, onto, into, material="DECAL_LABELS", colour=(0.03, 0.03, 0.03),
          style="plain", parent=None, width=None):
    """Lettering `height` metres high (one line's capitals), centred at a place. `facing` points out of the surface
    and `up` to the top of the letters. `text` may have several lines. `style` is plain, boxed, red box, placard
    (light letters on a dark plate) or lit (shines at night). `onto` is an object, a tree or None for a flat patch."""
    lines = text.split("\n")
    high = height * (1.45 * len(lines) + 0.35)
    wide = width or height * (0.78 * max(map(len, lines)) + 0.7)
    made = patch(name, wide, high, place, facing, up, onto, into, material, parent)
    made["label"] = json.dumps({"text": text, "height": height, "size": (wide, high), "colour": colour, "style": style})
    return made


def patch(name, wide, high, place, facing, up, onto, into, material, parent=None):
    """A piece `wide` by `high` metres that lies on a surface, its texture coordinates from 0 to 1. For the rest see
    label()."""
    out, top = Vector(facing).normalized(), Vector(up)
    top = (top - out * top.dot(out)).normalized()
    side = top.cross(out)
    tree = onto if onto is None or isinstance(onto, BVHTree) else surface(onto)
    across, down = (max(1, min(12, round(size / 0.05))) if tree else 1 for size in (wide, high))
    corners, faces, uv = [], [], []
    for j in range(down + 1):
        for i in range(across + 1):
            spot = Vector(place) + side * wide * (i / across - 0.5) + top * high * (j / down - 0.5)
            if tree:
                near, normal, _, _ = tree.find_nearest(spot)
                aside = near - spot
                if (aside - normal * aside.dot(normal)).length > 0.01:
                    raise ValueError("%s reaches over the end of what it lies on" % name)
                spot = near + normal * LIFT
            else:
                spot += out * LIFT
            corners.append(spot)
    for j in range(down):
        for i in range(across):
            a = j * (across + 1) + i
            faces.append((a, a + 1, a + across + 2, a + across + 1))
            uv += [((i + x) / across, (j + y) / down) for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))]
    return _placed(name, corners, faces, uv, material, into, parent)


def _placed(name, corners, faces, uv, material, into, parent):
    """The decal's object, with its corners given in the aircraft's axes."""
    if parent:
        bpy.context.view_layer.update()
        back = parent.matrix_world.inverted()
        corners = [back @ Vector(corner) for corner in corners]
    return kit.mesh(name, corners, faces, material, into, parent, uv=uv, sharp=180)
