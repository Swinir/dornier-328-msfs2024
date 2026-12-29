"""Cuts openings into the grid of cowl.py: scoops, vents, latch pockets.

An opening is an outline on the skin with a floor under it. The floor's depth runs evenly from front to rear, so one
kind of opening serves for a flush pocket, for a scoop (deep at the rear) and for an outlet (deep at the front).
"""
import math
from dataclasses import dataclass

import numpy as np
from mathutils.geometry import delaunay_2d_cdt

from blender.nacelle import cowl, shape

FLAT = 0.5   # metres per radian of direction: makes the plan of the grid about true to scale


@dataclass
class Opening:
    """`outline` is a list of (aft, up) in metres from the middle at (`aft`, `z`). `z` is None on the belly, where `up`
    runs to the right wing. `front` and `rear` are the floor's depths."""
    aft: float
    z: float
    outline: list
    front: float
    rear: float
    floor: int = cowl.PAINT
    end: int = cowl.DARK     # the wall at the deep end
    fine: float = 0.012      # how close the grid's own corners may come


def rounded(length, high, corner, steps=3):
    """A rectangle with round corners; a circle or a slot with round ends when `corner` is half the size."""
    found = []
    for a, b, start in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for i in range(steps + 1):
            turn = math.pi / 2 * (start + i / steps)
            found.append((a * (length / 2 - corner) + corner * math.cos(turn),
                          b * (high / 2 - corner) + corner * math.sin(turn)))
    return [one for i, one in enumerate(found) if math.dist(one, found[i - 1]) > 1e-5]


def triangle(length, high):
    """A flush scoop: the point leads, the wide end is at the rear."""
    return [(-length / 2, 0.0), (length / 2 - 0.004, -high / 2), (length / 2, -high / 2 + 0.004),
            (length / 2, high / 2 - 0.004), (length / 2 - 0.004, high / 2)]


def on_skin(opening, side):
    """The outline as (aft, direction), so that it runs the same way round as the grid's faces."""
    aft = np.array([opening.aft + back for back, _ in opening.outline])
    up = np.array([up for _, up in opening.outline])
    if opening.z is None:
        middle, way = np.full(aft.shape, math.pi), -1
    else:
        middle, way = shape.turn_at(aft, np.full(aft.shape, opening.z), side), -side
    around = shape.skin(opening.aft, middle.mean() + 0.01) - shape.skin(opening.aft, middle.mean() - 0.01)
    turn = (middle + way * up / (np.linalg.norm(around) / 0.02)) % math.tau
    ring = list(zip(aft, turn))
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    return ring if area > 0 else ring[::-1]


def within(ring, spot):
    """Whether a place lies inside a closed outline."""
    hit = False
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        if (b > spot[1]) != (d > spot[1]) and spot[0] < a + (spot[1] - b) / (d - b) * (c - a):
            hit = not hit
    return hit


def near(ring, spot):
    """The distance of a place from an outline, in metres."""
    best = 9.0
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        one, way = np.array((a, b * FLAT)), np.array((c - a, (d - b) * FLAT))
        off = np.array((spot[0], spot[1] * FLAT)) - one
        share = np.clip(off @ way / (way @ way), 0, 1)
        best = min(best, float(np.linalg.norm(off - way * share)))
    return best


def block(skin, ring):
    """The rows and columns of faces an outline lies on: first row, last row, first column, last column."""
    margin = 0.004
    low, high = np.min(ring, 0) - margin, np.max(ring, 0) + margin
    cells = []
    for row, column in skin.cells:
        places = [skin.corners[skin.knot(row + r, column + c, 1 - 2 * r, 1 - 2 * c)] for r in (0, 1) for c in (0, 1)]
        afts, turns = [place[0] for place in places], [place[1] for place in places]
        if column == cowl.AROUND - 1:
            turns = [turn or math.tau for turn in turns]
        if max(afts) > low[0] and min(afts) < high[0] and max(turns) > low[1] and min(turns) < high[1]:
            cells.append((row, column))
    rows, columns = zip(*cells)
    return min(rows), max(rows) + 1, min(columns), max(columns) + 1


def cut(skin, openings, side):
    """Cuts all openings. Those that share a block of the grid are cut together."""
    groups = []
    for opening in openings:
        ring = on_skin(opening, side)
        box, members = block(skin, ring), [(opening, ring)]
        for other in list(groups):
            r0, r1, c0, c1 = other[0]
            if box[0] < r1 and box[1] > r0 and box[2] < c1 and box[3] > c0:
                box = min(box[0], r0), max(box[1], r1), min(box[2], c0), max(box[3], c1)
                members += other[1]
                groups.remove(other)
        groups.append((box, members))
    for box, members in groups:
        refill(skin, box, members)


def refill(skin, box, members):
    """Takes a block of faces away and fills it with triangles round the outlines."""
    r0, r1, c0, c1 = box
    lines = [line for line in cowl.UPPER_LINE + cowl.SPLIT_LINE if c0 < line < c1]
    if any(r0 < joint < r1 for joint in cowl.JOINTS) or any(skin.line(line, row) for line in lines
                                                             for row in range(r0, r1)):
        raise ValueError("an opening at %.2f lies across a gap" % members[0][0].aft)
    skin.cells -= {(row, column) for row in range(r0, r1) for column in range(c0, c1)}
    edge = ([(row, c0) for row in range(r0, r1)] + [(r1, column) for column in range(c0, c1)]
            + [(row, c1) for row in range(r1, r0, -1)] + [(r0, column) for column in range(c1, c0, -1)])

    def knot(row, column):
        return skin.knot(row, column, 1 if row < r1 else -1, 1 if column < c1 else -1)
    border = [knot(*spot) for spot in edge]
    rings = [[skin.corner(*spot) for spot in ring] for _, ring in members]
    points = border + sum(rings, [])
    for row in range(r0 + 1, r1):
        for column in range(c0 + 1, c1):
            spot = skin.corners[knot(row, column)][:2]
            if all(near(ring, spot) > opening.fine and not within(ring, spot) for opening, ring in members):
                points.append(knot(row, column))
    number = {corner: i for i, corner in enumerate(points)}
    edges = [(number[a], number[b]) for loop in [border] + rings for a, b in zip(loop, loop[1:] + loop[:1])]
    flat = [(skin.corners[corner][0], skin.corners[corner][1] * FLAT) for corner in points]
    _, _, faces, origins, _, _ = delaunay_2d_cdt(flat, edges, [], 0, 1e-7)
    outline = [(skin.corners[corner][0], skin.corners[corner][1]) for corner in border]
    for face in faces:
        corners = [points[origins[corner][0]] for corner in face]
        middle = np.mean([skin.corners[corner][:2] for corner in corners], 0)
        a, b, c = (np.array(flat[number[corner]]) for corner in corners)
        size = abs((b - a)[0] * (c - a)[1] - (b - a)[1] * (c - a)[0])
        if size > 2e-6 and within(outline, middle) and not any(within(ring, middle) for _, ring in members):
            skin.face(corners, outer=True)
    for (opening, _), ring in zip(members, rings):
        sink(skin, opening, ring)


def sink(skin, opening, ring):
    """The walls and the floor of one opening."""
    backs = [skin.corners[corner][0] for corner in ring]
    low, high = min(backs), max(backs)
    depths = [opening.front + (opening.rear - opening.front) * (back - low) / (high - low) for back in backs]
    floor = [skin.corner(*skin.corners[corner][:2], deep) if deep > 1e-4 else corner
             for corner, deep in zip(ring, depths)]
    deep_end = max(depths) - 0.1 * (max(depths) - min(depths))
    for i, corner in enumerate(ring):
        after = (i + 1) % len(ring)
        at_end = min(depths[i], depths[after]) >= deep_end
        skin.face((corner, ring[after], floor[after], floor[i]), opening.end if at_end else opening.floor)
    skin.face(floor, opening.floor)
