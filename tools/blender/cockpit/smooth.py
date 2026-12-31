"""What keeps a big smooth surface smooth from close by: normals taken from the shape itself instead of from its
triangles, and texture coordinates that are the same size everywhere."""
import math

import bpy
import numpy as np
from mathutils import Vector

from blender.cockpit import wall

STEP = 0.003      # metres to both sides of a place, to see how the lining leans there
CREASE = 0.016    # metres round the belt's lower lip, where the lining turns within millimetres
FOLD = 0.0004     # so near to the lip a place is on it
EASY = 0.045      # metres round a place far from every edge, over which the lean is evened out


def leaning(back, far, step=STEP):
    """The way into the room at a flat place of the lining, across its real surface."""
    ahead = _point(back + step, far) - _point(back - step, far)
    along = _point(back, far + step) - _point(back, far - step)
    out = ahead.cross(along).normalized()
    return out if out.dot(wall.inward(back, far / wall.ROUND_METRES)) > 0 else -out


def eased(back, far, room):
    """The same, evened out over the places round it, up to `room` metres away: the body's skin has a fold from every
    corner of a pane down to its belly, where its flats end. A moulded panel has none."""
    size = min(EASY, room)
    if size < STEP:
        return leaning(back, far)
    whole = leaning(back, far)
    for share, count in ((0.5, 6), (1.0, 12)):
        for i in range(count):
            turn = 2 * math.pi * (i + share) / count
            whole += leaning(back + size * share * math.cos(turn), far + size * share * math.sin(turn)) * (1.3 - share)
    return whole.normalized()


def _point(back, far):
    return wall.point(back, far / wall.ROUND_METRES)


def _past_lip(spot):
    """Metres on the sheet from the belt's lower lip, where the lining folds sharply; above it more than 0."""
    return (wall.lip(spot[0]) - abs(spot[1]) / wall.ROUND_METRES) * wall.ROUND_METRES


def lining(made, spots, holes):
    """Gives the lining, whose points lie at the flat places `spots`, the normals of its shape. A point on the fold
    along the lip has two: one for the wall below it, one for the belt above. At the `holes` for the panes they are
    those of the reveals that begin there."""
    rings = np.concatenate([np.array(hole) for hole in holes])
    data, plain, chosen = made.data, {}, [None] * len(made.data.loops)
    for face in data.polygons:
        above = _past_lip(np.mean([spots[i] for i in face.vertices], axis=0)) > 0
        for loop, i in zip(face.loop_indices, face.vertices):
            off = _past_lip(spots[i])
            key = (i, above) if abs(off) < FOLD else (i, None)
            if key not in plain:
                back, far = spots[i]
                if key[1] is not None:
                    far -= math.copysign(FOLD if above else -FOLD, far)
                if abs(off) < CREASE:
                    plain[key] = leaning(back, far, FOLD / 2)
                else:
                    edge = np.linalg.norm(rings - spots[i], axis=1).min()
                    plain[key] = eased(back, far, 0.8 * min(edge, abs(off) - CREASE))
            chosen[loop] = plain[key]
    data.set_sharp_from_angle(angle=math.pi)
    data.normals_split_custom_set([tuple(one) for one in chosen])


def unfold(made, patches=None):
    """Texture coordinates in metres, unrolled with as little stretching as can be, so that the grain is even. The
    object is one sheet; or its first faces have a number in `patches` each, are cut where two numbers meet, and the
    faces after them stay as they are."""
    scene, data = bpy.context.scene, made.data
    for thing in bpy.context.selected_objects:
        thing.select_set(False)
    if made.name not in scene.objects:
        raise ValueError(made.name + " is not in the scene")
    bpy.context.view_layer.objects.active = made
    made.select_set(True)
    data.uv_layers.active = data.uv_layers["UV1"]
    before = np.empty(len(data.loops) * 2, np.float32)
    data.uv_layers["UV1"].data.foreach_get("uv", before)
    count = len(data.polygons) if patches is None else len(patches)
    if patches is not None:
        cut_between(data, patches)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    data.polygons.foreach_set("select", np.arange(len(data.polygons)) < count)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.uv.unwrap(method="MINIMUM_STRETCH", iterations=40, margin=0.001)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    made.select_set(False)
    layer = data.uv_layers["UV1"].data
    places = np.empty(len(layer) * 2, np.float32)
    layer.foreach_get("uv", places)
    places, before = places.reshape(-1, 2), before.reshape(-1, 2)
    data.calc_loop_triangles()
    mine = [one for one in data.loop_triangles if one.polygon_index < count]
    loops = np.array([one.loops for one in mine])
    a, b, c = (places[loops[:, i]] for i in range(3))
    flat = np.abs((b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]).sum() / 2
    true, own = sum(one.area for one in mine), sum(data.polygons[i].loop_total for i in range(count))
    places *= math.sqrt(true / max(flat, 1e-12))
    places[own:] = before[own:]
    layer.foreach_set("uv", places.ravel())


def cut_between(data, patches):
    """Marks the edges between faces of different patches as seams."""
    sides = {}
    for face, patch in zip(data.polygons, patches):
        for key in face.edge_keys:
            sides.setdefault(key, set()).add(patch)
    for edge in data.edges:
        edge.use_seam = len(sides.get(edge.key, ())) > 1


def moulded(made, normals):
    """Gives points of an object, by their numbers, the normals of the shape they were moulded from. All others keep
    those of their faces."""
    data = made.data
    mine = np.empty(len(data.loops) * 3, np.float32)
    data.corner_normals.foreach_get("vector", mine)
    owner = np.empty(len(data.loops), np.int32)
    data.loops.foreach_get("vertex_index", owner)
    table = np.full((len(data.vertices), 3), np.nan, np.float32)
    table[list(normals)] = [tuple(one) for one in normals.values()]
    known = ~np.isnan(table[owner, 0])
    mine = np.where(known[:, None], table[owner], mine.reshape(-1, 3))
    data.set_sharp_from_angle(angle=math.pi)
    data.normals_split_custom_set(mine.tolist())
