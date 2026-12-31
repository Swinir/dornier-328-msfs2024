"""Mesh of the lining: walls, roof and window belt as one smooth skin with rounded openings for the four panes."""
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

from blender.body import openings, surface
from blender.cockpit import smooth, wall
from blender.cockpit.names import LINING
from blender.cockpit.shapes import Solid

PANES = (("FRONT", -1), ("FRONT", 1), ("SIDE", -1), ("SIDE", 1))
FLOOR = -1.02          # the panels part's layout
STEP = 0.040
SEAL = 0.026           # where the inner glass lies, below the skin: estimate
CLEAR = 0.056          # here the reveal is past the frame that the body has round each pane, 50 mm deep


def flat(place):
    return place[0], place[1] * wall.ROUND_METRES


def outline(name, side, grow=0.0):
    """A pane's edge on the sheet, moved outwards on the skin by `grow`, counter-clockwise in the flat."""
    line = openings.pane(name, side, steps=12, longest=0.026)
    points = [surface.place(*spot) for spot in line]
    moved = []
    for i, here in enumerate(points):
        ahead = (points[(i + 1) % len(points)] - points[i - 1]).normalized()
        out = ahead.cross(surface.facing(*line[i]))
        moved.append((here, out))
    middle = sum(points, Vector()) / len(points)
    sign = 1 if sum(out.dot(here - middle) for here, out in moved) > 0 else -1
    ring = [surface.sheet(here + out * sign * grow) for here, out in moved]
    ring = [(back, side * abs(around)) for back, around in ring]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    return ring if area > 0 else ring[::-1]


def within(spots, ring):
    """Which of the flat places lie inside a flat ring."""
    x, y = spots.T
    ring = np.array(ring)
    inside = np.zeros(len(spots), bool)
    for (ax, ay), (bx, by) in zip(ring, np.roll(ring, -1, 0)):
        cross = (ay > y) != (by > y)
        inside ^= cross & (x < (bx - ax) * (y - ay) / np.where(by == ay, 1e-9, by - ay) + ax)
    return inside


def away(spots, line):
    """How far each flat place is from the nearest corner of a line."""
    return np.linalg.norm(spots[:, None] - np.array(line)[None], axis=2).min(1)


def fill(ring, holes, lines, step):
    """Triangles between a flat outer ring and holes that also run along the given lines."""
    points, edges = [], []
    for loop, closed in [(ring, True)] + [(hole, True) for hole in holes] + [(line, False) for line in lines]:
        start = len(points)
        points += loop
        edges += [(start + i, start + i + 1) for i in range(len(loop) - 1)]
        if closed:
            edges.append((start + len(loop) - 1, start))
    low, high = np.min(ring, 0), np.max(ring, 0)
    rows = [(x + (step / 2 if j % 2 else 0), y) for j, y in enumerate(np.arange(low[1], high[1], step * 0.87))
            for x in np.arange(low[0], high[0], step)]
    free = np.array(rows)
    # none between two points of a line either: such a one makes teeth along it
    near = points + [spot for line in lines for spot in fine_ring(line).tolist()]
    free = free[within(free, ring) & (away(free, near) > step * 0.45)]
    for hole in holes:
        free = free[~within(free, hole)]
    result = delaunay_2d_cdt([Vector(p) for p in points] + [Vector(p) for p in free], edges, [], 0, 1e-6)
    spots, faces = np.array([tuple(p) for p in result[0]]), np.array(result[2])
    middles = spots[faces].mean(1)
    keep = within(middles, ring)
    for hole in holes:
        keep &= ~within(middles, hole)
    return spots, faces[keep]


def border():
    """The edge of the lining on the sheet: down to just below the floor on both sides."""
    backs = np.arange(wall.FRONT, wall.REAR + 0.001, (wall.REAR - wall.FRONT) / 44)
    right = [flat((back, wall.at_height(back, FLOOR - 0.03, 1))) for back in backs]
    left = [(x, -y) for x, y in right]
    ends = [np.linspace(a, b, 60)[1:-1].tolist() for a, b in ((right[-1], left[-1]), (left[0], right[0]))]
    return left + [tuple(p) for p in ends[0][::-1]] + right[::-1] + [tuple(p) for p in ends[1][::-1]]


def lip_rows():
    """Lines along the belt's lip, close together where it turns."""
    backs = np.arange(1.62, 3.10, 0.014)
    rows = []
    for off in (-0.012, 0.0, 0.003, 0.006, 0.0085, 0.0100, 0.0108, 0.0114, 0.0118, 0.0121, 0.0135, 0.020, 0.036, 0.060):
        for side in (-1, 1):
            rows.append([flat((back, side * (wall.lip(back) - off / wall.ROUND_METRES))) for back in backs])
    return rows


def cover_rows():
    """Lines along the top of the front panes, where the lining steps up from the frame to the overhead panel."""
    rows = []
    for side in (-1, 1):
        for grow in (wall.COVER_WIDE + 0.014 * i / 4 for i in range(5)):
            spots = [spot for spot in openings.fine(outline("FRONT", side, grow), 0.03)
                     if spot[0] < 2.4 and wall.recess(*spot) < wall.COVER]
            rows.append([flat(spot) for spot in sorted(spots)])
    return rows


def pane_rows():
    """Lines round every pane where the belt rolls over into the reveal: without them its rounded edge, seen from the
    side, has the straight steps of the big triangles beyond."""
    rows = []
    for name, side in PANES:
        for grow in (0.0265, 0.034, 0.044):
            ring = outline(name, side, grow)
            rows.append([flat(spot) for spot in ring + ring[:1]])
    return rows


def outside(lines, holes, gap=0.012):
    """The pieces of the lines that keep away from the holes, whose edges must stay as they are."""
    pieces = []
    for line in lines:
        spots = np.array(line)
        free = np.ones(len(spots), bool)
        for hole in holes:
            free &= ~within(spots, hole) & (away(spots, fine_ring(hole)) > gap)
        run = []
        for spot, good in zip(line + [None], [*free, False]):
            if good:
                run.append(spot)
            else:
                pieces += [run] if len(run) > 1 else []
                run = []
    return pieces


def fine_ring(ring, parts=4):
    """A closed line with more points on it."""
    a, b = np.array(ring), np.roll(np.array(ring), -1, 0)
    return np.concatenate([a + (b - a) * i / parts for i in range(parts)])


def build(into):
    """The lining as one object, and the reveals round the panes with their seals."""
    holes = [[flat(spot) for spot in outline(name, side, 0.020)] for name, side in PANES]
    spots, faces = fill(border(), holes, outside(lip_rows() + cover_rows(), holes) + outside(pane_rows(), holes, 0.005), STEP)
    points = [wall.point(back, around / wall.ROUND_METRES) for back, around in spots]
    middle = Vector((0, -2.6, -0.1))
    faces = [tuple(face) for face in faces]
    a, b, c = (points[i] for i in faces[len(faces) // 2])
    if (b - a).cross(c - a).dot(middle - a) < 0:
        faces = [face[::-1] for face in faces]
    skin = Solid().add(points, faces, LINING)
    made = skin.thing("COCKPIT_LINING", into, sharp=50)
    smooth.lining(made, spots, holes)
    smooth.unfold(made)
    for name, side in PANES:
        reveal(name, side, into)


def held_in(points, deep, name, side, fixed=False):
    """The points of a ring round a pane at a depth, held within the frame that the body has there. That frame goes
    straight in, while the lining leans towards the pilots' heads. A `fixed` ring lies on that frame all round."""
    limit = -0.0045 + 0.006 * max(0.0, deep - 0.014) / 0.036
    made = []
    for spot, further, point in zip(outline(name, side), outline(name, side, 0.010), points):
        edge, normal = surface.place(*spot), surface.facing(*spot)
        out = surface.place(*further) - edge
        out = (out - normal * out.dot(normal)).normalized()
        over = (point - edge).dot(out) - limit
        made.append(point - out * (over if fixed else max(0.0, over)))
    return made


def reveal(name, side, into):
    """From the frame that the body has round each pane to the lining: a black seal that closes on it, then the
    rounded edge, a few millimetres inside that frame. And the inner glass itself."""
    tag = "%s_%s" % (name, "L" if side < 0 else "R")
    deep = [wall.depth(*spot) for spot in outline(name, side, 0.020)]
    steps = [(-0.001, SEAL - 0.010, "RUBBER"), (-0.010, SEAL - 0.002, "RUBBER"), (-0.010, SEAL + 0.003, "RUBBER"),
             (-0.006, SEAL + 0.006, "RUBBER"), (-0.004, SEAL + 0.002, "RUBBER"), (-0.0035, None, LINING),
             (-0.0015, CLEAR, LINING), (-0.0015, -0.014, LINING), (0.007, -0.0045, LINING),
             (0.013, -0.001, LINING), (0.020, 0.0, LINING)]
    rings = []
    for grow, at, _ in steps:
        at = SEAL if at is None else at
        ring = [wall.point(*spot, full + at if at <= 0 else at)
                for spot, full in zip(outline(name, side, grow), deep)]
        rings.append(held_in(ring, at, name, side, not rings) if at > 0 else ring)
    frame = Solid().loft(rings, LINING, caps=(False, False), slots=[one[2] for one in steps[1:]])
    frame.thing("COCKPIT_FRAME_" + tag, into, sharp=40)
    ring = [flat(spot) for spot in outline(name, side, -0.002)]
    spots, faces = fill(ring, [], [], 0.09)
    points = [wall.point(back, around / wall.ROUND_METRES, SEAL) for back, around in spots]
    glass = Solid().add(points, [tuple(face) for face in faces], "WINDSCREEN")
    made = glass.thing("COCKPIT_GLASS_" + tag, into, sharp=180)
    face = made.data.polygons[0]
    if face.normal.dot(Vector((0, -2.6, 0)) - face.center) < 0:
        made.data.flip_normals()
