"""Rivet rows and seams on the body, and the ground its labels lie on. They follow the exact skin of surface.py, which
the mesh's flat faces never rise above on a round body, so nothing dips under the mesh. In the fillets, which are
hollow, they are lifted by as much as the mesh stands out."""
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from blender import decals, kit
from blender.body import grid, surface

FINE = 0.010     # metres between the places that are looked at
SAG = 0.00025    # how far a strip's straight pieces may run under the round skin
CLEAR = 0.012    # how far a row stays away from an opening
SHORTEST = 0.040
LEVEL = 0.04     # metres from one height of a line along the body to the next that is found on the skin
NOSE, NOSE_STEPS = -3.35, 2  # round the flat panes the skin folds: ahead of here a strip has a point every 20 mm


class Ground:
    """What rows lie on: the faces of some objects, `height` metres outside the skin, and the openings (flat outlines)
    no row may cross."""

    def __init__(self, things, holes=(), height=0.0):
        bpy.context.view_layer.update()
        points, faces = [], []
        for thing in things:
            first = len(points)
            points += [thing.matrix_world @ vertex.co for vertex in thing.data.vertices]
            thing.data.calc_loop_triangles()  # split as they are drawn: twisted faces differ by up to a millimetre
            faces += [[first + i for i in face.vertices] for face in thing.data.loop_triangles]
        self.tree, self.height = BVHTree.FromPolygons(points, faces), height
        self.holes = [(outline, min(x for x, _ in outline) - 0.1, max(x for x, _ in outline) + 0.1)
                      for outline in holes]

    def free(self, place):
        around = place[1] % 2.0
        return not any(low < place[0] < high and (grid.inside((place[0], around), outline)
                                                  or grid.near((place[0], around), outline, CLEAR))
                       for outline, low, high in self.holes)

    def over(self, spot):
        """The decal's point over a point near the skin, and the direction outwards there."""
        near, out = surface.onto(spot)
        near = near + out * self.height
        _, _, _, gone = self.tree.ray_cast(near + out * 0.015, -out, 0.015)
        return near + out * (decals.LIFT + (0.0 if gone is None else 0.015 - gone)), out


def _above(place):
    """A point of the skin raised by a hair, so that a label lies over the rivets it crosses."""
    around = surface.signed(place[1])
    return surface.place(place[0], around) + surface.facing(place[0], around) * 0.0003


def exact(place, reach=0.32, step=0.02):
    """The exact skin round a flat place as a tree of small faces, for a label to lie on."""
    count = round(reach / step)
    turn = step / grid.ROUND_METRES
    points = [_above((place[0] + i * step, place[1] + j * turn)) for i in range(-count, count + 1)
              for j in range(-count, count + 1)]
    size = 2 * count + 1
    faces = [(i * size + j, i * size + j + 1, (i + 1) * size + j + 1, (i + 1) * size + j)
             for i in range(size - 1) for j in range(size - 1)]
    a, b, c = (points[i] for i in faces[0][:3])
    if (b - a).cross(c - a).dot(surface.onto(a)[1]) < 0:
        faces = [face[::-1] for face in faces]
    return BVHTree.FromPolygons(points, faces)


def point(place):
    return surface.place(place[0], surface.signed(place[1]))


def _fine(line):
    """The flat line with places FINE metres apart."""
    made = [line[0]]
    for one, other in zip(line, line[1:]):
        parts = max(1, math.ceil((point(other) - point(one)).length / FINE))
        made += [tuple(a + (b - a) * part / parts for a, b in zip(one, other)) for part in range(1, parts + 1)]
    return made


def _bends(points):
    """The points of a run that it needs so that no straight piece runs deeper than SAG under the skin."""
    made, start = [points[0]], 0
    while start < len(points) - 1:
        end = start + 1
        most = NOSE_STEPS if points[start].y > NOSE else len(points)
        while end + 1 < len(points) and end - start < most and _sag(points, start, end + 1) < SAG:
            end += 1
        made.append(points[end])
        start = end
    return made


def _sag(points, start, end):
    """How far the points between two others lie from the straight line that joins them."""
    along = (points[end] - points[start]).normalized()
    middle = range(start + 1, end, max(1, (end - start) // 6))
    return max((points[i] - points[start]).cross(along).length for i in middle)


def _runs(line, ground):
    """The parts of a flat line that lie clear of the openings, as points just above the ground."""
    runs = [[]]
    for place in _fine(line):
        if ground.free(place):
            runs[-1].append(ground.over(point(place))[0])
        elif runs[-1]:
            runs.append([])
    return [run for run in runs if len(run) * FINE > SHORTEST]


def wobble(line, ground, first, last, half=0.15):
    """How far in metres the strip drawn along a flat line strays sideways from a smooth curve: the worst of its places
    between `first` and `last` metres behind the nose, each against a parabola through `half` metres on both sides.
    What goes straight out from the skin does not count: a strip is lifted there where the mesh stands out."""
    worst = 0.0
    for run in _runs(line, ground):
        spots = np.array(run)
        back = -spots[:, 1]
        for i, at in enumerate(back):
            near = np.abs(back - at) <= half
            if first < at < last and back.min() <= at - half + FINE and back.max() >= at + half - FINE:
                off = Vector([spots[i, k] - np.polyfit(back[near] - at, spots[near, k], 2)[2] for k in range(3)])
                out = surface.onto(spots[i])[1]
                worst = max(worst, (off - out * off.dot(out)).length)
    return worst


def _raise(points, faces, outs, tree, passes=3):
    """Lifts the strips' corners where the ground stands out between them, as in a hollow fillet."""
    shares = [(a / 4, b / 4) for a in range(5) for b in range(5)]
    for _ in range(passes):
        lift = {}
        for number, corners in enumerate(faces):
            one, two, three, four = (points[i] for i in corners)
            out = outs[4 * number]
            low = 1.0
            for along, wide in shares:
                spot = one.lerp(two, wide).lerp(four.lerp(three, wide), along)
                gone = tree.ray_cast(spot + out * 0.01, -out, 0.02)[3]
                low = min(low, gone - 0.01) if gone is not None else low
            if low < decals.LIFT / 2:
                for i in corners:
                    lift[i] = max(lift.get(i, (0.0, out)), (decals.LIFT * 0.6 - low, out), key=lambda one: one[0])
        for i, (far, out) in lift.items():
            points[i] = points[i] + out * far


def row(name, lines, kind, ground, into, parent=None):
    """All strips of one kind (decals.ROWS) along flat lines as one object, cut at the openings."""
    number, width, repeat = decals.ROWS[kind]
    bottom, top = (number + 0.02) / decals.SHEET_ROWS, (number + 0.98) / decals.SHEET_ROWS
    points, faces, uv, outs = [], [], [], []
    for run in (run for line in lines for run in _runs(line, ground)):
        places, far = _bends(run), 0.0
        for i, place in enumerate(places):
            ahead = places[min(i + 1, len(places) - 1)] - places[max(i - 1, 0)]
            side = surface.onto(place)[1].cross(ahead).normalized() * width / 2
            ends = [ground.over(place + side), ground.over(place - side)]
            if i:
                a, now = len(points), far + (place - places[i - 1]).length
                faces.append((a - 2, a - 1, a + 1, a))
                uv += [(far / repeat, top), (far / repeat, bottom), (now / repeat, bottom), (now / repeat, top)]
                outs += [last[0][1], last[1][1], ends[1][1], ends[0][1]]
                far = now
            points += [ends[0][0], ends[1][0]]
            last = ends
    _raise(points, faces, outs, ground.tree)
    foot = parent.matrix_world.translation if parent else Vector()
    made = kit.mesh(name, [spot - foot for spot in points], faces, "DECAL_RIVETS", into, parent, uv=uv, sharp=180)
    made.data.normals_split_custom_set([tuple(out) for out in outs])
    made["detail"] = 1
    return made


def closed(outline):
    return list(outline) + [outline[0]]


def ring(back, first, last):
    """A line round the body between two places of the flat net's second number."""
    return [(back, first), (back, last)]


def level(knots, side):
    """A line along the body through (metres behind the nose, height). It runs so that a lap's step faces down."""
    places = []
    for (one, low), (other, high) in zip(knots, knots[1:]):
        parts = max(1, math.ceil(abs(other - one) / LEVEL))
        places += [(one + (other - one) * i / parts, low + (high - low) * i / parts) for i in range(parts)]
    line = [(back, surface.at_height(back, z, side)[1] % 2.0) for back, z in places + [knots[-1]]]
    return line if side < 0 else line[::-1]


def across(line, side):
    """A line given on the right half, on the wanted side."""
    return line if side > 0 else [(back, 2.0 - v) for back, v in line]
