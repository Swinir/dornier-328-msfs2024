"""Things that follow the lining: panels laid on it, sheets that run up to it, places on it."""
import math

from mathutils import Vector

from blender.cockpit import smooth, wall
from blender.cockpit.lining import fill, flat
from blender.cockpit.rings import inset
from blender.cockpit.shapes import frame


def wall_x(y, z, side):
    """How far out the lining is at a distance behind the nose and a height; signed."""
    return wall.point(-y, wall.at_height(-y, z, side)).x


def on_wall(y, z, side, lift=0.0):
    """A matrix on the lining: its z axis points into the room, its y axis up."""
    here, out = wall.near((wall_x(y, z, side), y, z))
    return frame(here + out * lift, out)


def on_roof(x, y, lift=0.0):
    """The same on the roof, with the y axis forward."""
    here = wall.near((x, y, 0.95))
    here, out = wall.near((x + (x - here[0].x) * 0.5, y, 0.95))
    return frame(here + out * lift, out, (0, 1, 0))


def rounded(corners, radius, steps=5):
    """A flat outline with round corners; `radius` is a number or one per corner."""
    made = []
    for i, corner in enumerate(corners):
        size = radius[i] if isinstance(radius, (list, tuple)) else radius
        here = Vector(corner)
        one = (Vector(corners[i - 1]) - here).normalized()
        other = (Vector(corners[(i + 1) % len(corners)]) - here).normalized()
        half = math.acos(max(-1.0, min(1.0, one.dot(other)))) / 2
        reach = size / math.tan(half)
        if reach < 0.0008:              # hardly a corner: a point of a round line
            made.append(tuple(here))
            continue
        middle = here + (one + other).normalized() * size / math.sin(half)
        start, end = here + one * reach - middle, here + other * reach - middle
        parts = max(steps, min(24, round(size * (math.pi - 2 * half) / 0.010)))     # long arcs in short pieces
        for step in range(parts + 1):
            made.append(tuple(middle + start.slerp(end, step / parts, start).normalized() * size))
    return made


def fine(ring, longest):
    """An outline with more points on its long edges."""
    made = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        parts = max(1, math.ceil(math.dist(a, b) / longest))
        made += [tuple(p + (q - p) * i / parts for p, q in zip(a, b)) for i in range(parts)]
    return made


def laid(solid, places, material, lift=0.004, radius=0.02, step=0.05, edge=None):
    """A thin panel with round corners lying on the lining; `places` are corners in the room near it, in order."""
    ring = [flat(wall.under(place)) for place in places]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    if area < 0:
        ring, radius = ring[::-1], radius[::-1] if isinstance(radius, (list, tuple)) else radius
    ring = fine(rounded(ring, radius), min(step, 0.020))
    small = [tuple(spot) for spot in inset(ring, 0.0022)]
    spots, faces = fill(small, [], [], step)

    def lifted(spot, by):
        back, around = spot[0], spot[1] / wall.ROUND_METRES
        return wall.point(back, around, wall.depth(back, around) + by)
    top = [lifted(spot, lift) for spot in spots]
    faces = [tuple(face) for face in faces]
    a, b, c = (top[i] for i in faces[0])
    turned = (b - a).cross(c - a).dot(wall.inward(spots[0][0], spots[0][1] / wall.ROUND_METRES)) < 0
    faces = [face[::-1] for face in faces] if turned else faces
    solid.add(top, faces, material, uv=[tuple(spots[i]) for face in faces for i in face],
              normals=[smooth.leaning(*spot) for spot in spots])
    names = [edge or material, material, material, material]
    rows = [[lifted(spot, by) for spot in line] for line, by in (
        (ring, -0.004), (ring, lift - 0.0022), (inset(ring, 0.0003), lift - 0.0011),
        (inset(ring, 0.0011), lift - 0.0003), (small, lift))]        # a rounded edge that catches the light
    solid.loft(rows[::-1] if turned else rows, material, caps=(False, False),
               slots=[*names[::-1], material] if turned else [*names, material])
    return ring


def sheet_to_wall(solid, rows, side, material, at=None, parts=4):
    """A sheet from an inner edge out to the lining. `rows` is a list of (x, y, z) of the inner edge; every row runs
    outwards at its own height. The sheet shows its good face upwards and towards the seats."""
    points, faces = [], []
    for x, y, z in rows:
        far = abs(wall_x(y, z, side)) + 0.012
        points += [Vector((side * (x + (far - x) * i / parts), y, z)) for i in range(parts + 1)]
    for j in range(len(rows) - 1):
        for i in range(parts):
            a = j * (parts + 1) + i
            face = (a, a + 1, a + parts + 2, a + parts + 1)
            out = (points[a + 1] - points[a]).cross(points[a + parts + 1] - points[a])
            faces.append(face if out.z - 0.3 * out.y > 0 else face[::-1])
    solid.add(points, faces, material, at)
